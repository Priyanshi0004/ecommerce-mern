import mongoose from 'mongoose';
import Cart from '../models/Cart.js';
import Product from '../models/Product.js';
import Order, { calcShippingCents } from '../models/Order.js';
import { ApiError } from '../utils/ApiError.js';

const POPULATE = { path: 'items.product', select: 'name priceCents image countInStock' };

/**
 * Reserve one item's stock atomically.
 *
 * The `countInStock: { $gte: qty }` filter is the whole point: reading stock,
 * checking it in JS, then writing is a time-of-check/time-of-use race that two
 * concurrent checkouts both pass, overselling the item. Making the check and the
 * decrement a single conditional update closes that window.
 */
async function reserveStock(productId, qty, name, session) {
  const result = await Product.updateOne(
    { _id: productId, countInStock: { $gte: qty } },
    { $inc: { countInStock: -qty } },
    session ? { session } : {}
  );
  if (result.modifiedCount !== 1) {
    const current = await Product.findById(productId).select('countInStock').lean();
    const left = current?.countInStock ?? 0;
    throw new ApiError(409, `Only ${left} left of "${name}" — please update your cart`);
  }
}

function buildOrderDoc(userId, cartItems, shippingAddress) {
  // Prices are read from the loaded Product documents, never from the client.
  const items = cartItems.map(({ product, qty }) => ({
    product: product._id,
    // Snapshot: this is what the customer actually paid, frozen forever.
    name: product.name,
    priceCents: product.priceCents,
    image: product.image,
    qty,
    lineTotalCents: product.priceCents * qty,
  }));

  const subtotalCents = items.reduce((sum, i) => sum + i.lineTotalCents, 0);
  const shippingCents = calcShippingCents(subtotalCents);

  return {
    user: userId,
    items,
    subtotalCents,
    shippingCents,
    totalCents: subtotalCents + shippingCents,
    shippingAddress,
  };
}

async function checkout(userId, shippingAddress, session) {
  const query = Cart.findOne({ user: userId }).populate(POPULATE);
  if (session) query.session(session);
  const cart = await query;

  const items = (cart?.items ?? []).filter((i) => i.product); // drop deleted products
  if (items.length === 0) throw new ApiError(400, 'Your cart is empty');

  for (const item of items) {
    await reserveStock(item.product._id, item.qty, item.product.name, session);
  }

  const doc = buildOrderDoc(userId, items, shippingAddress);
  const [order] = await Order.create([doc], session ? { session } : {});

  await Cart.updateOne({ user: userId }, { $set: { items: [] } }, session ? { session } : {});

  return order;
}

/** A standalone mongod has no replica set, so transactions are unavailable there. */
const isNoTransactionSupport = (err) =>
  err?.code === 20 || /Transaction numbers are only allowed on a replica set/i.test(err?.message ?? '');

export async function createOrder(req, res) {
  const { shippingAddress } = req.body;
  const userId = req.user._id;

  const session = await mongoose.startSession();
  try {
    let order;
    // The transaction is what makes the whole set atomic. Without it, failing on
    // item 3 of 4 leaves items 1-2 decremented with no order to account for them.
    await session.withTransaction(async () => {
      order = await checkout(userId, shippingAddress, session);
    });
    return res.status(201).json({ order });
  } catch (err) {
    if (!isNoTransactionSupport(err)) throw err;
  } finally {
    await session.endSession();
  }

  // Fallback for a standalone mongod (Atlas is a replica set, so this is only hit
  // in local-only setups). Each decrement is still individually atomic, but the
  // set is not — a mid-flight failure is compensated rather than rolled back.
  console.warn('Transactions unavailable (standalone mongod) — using compensating checkout.');
  const reserved = [];
  try {
    const cart = await Cart.findOne({ user: userId }).populate(POPULATE);
    const items = (cart?.items ?? []).filter((i) => i.product);
    if (items.length === 0) throw new ApiError(400, 'Your cart is empty');

    for (const item of items) {
      await reserveStock(item.product._id, item.qty, item.product.name);
      reserved.push({ id: item.product._id, qty: item.qty });
    }

    const [order] = await Order.create([buildOrderDoc(userId, items, shippingAddress)]);
    await Cart.updateOne({ user: userId }, { $set: { items: [] } });
    res.status(201).json({ order });
  } catch (err) {
    for (const r of reserved) {
      await Product.updateOne({ _id: r.id }, { $inc: { countInStock: r.qty } });
    }
    throw err;
  }
}

export async function listMyOrders(req, res) {
  // Scoped to req.user._id at the data layer — not by hiding UI.
  const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 }).lean();
  res.json({ orders });
}

export async function getOrderById(req, res) {
  // Scoping the query by user means someone else's order id yields 404, not 403.
  // A 403 would confirm the order exists, which is an information leak.
  const order = await Order.findOne({ _id: req.params.id, user: req.user._id }).lean();
  if (!order) throw new ApiError(404, 'Order not found');
  res.json({ order });
}
