import mongoose from 'mongoose';
import Cart from '../models/Cart.js';
import Product from '../models/Product.js';
import { ApiError } from '../utils/ApiError.js';
import { buildCartView } from '../utils/cartView.js';

const POPULATE = { path: 'items.product', select: 'name priceCents image countInStock category' };

async function loadCart(userId) {
  let cart = await Cart.findOne({ user: userId }).populate(POPULATE);
  if (!cart) cart = await Cart.create({ user: userId, items: [] });
  return cart;
}

/** Drop items whose product no longer exists, and persist the pruning. */
async function pruneDeleted(cart) {
  const before = cart.items.length;
  cart.items = cart.items.filter((i) => i.product);
  if (cart.items.length !== before) await cart.save();
  return cart;
}

const send = (res, cart) => res.json({ cart: buildCartView(cart) });

export async function getCart(req, res) {
  const cart = await pruneDeleted(await loadCart(req.user._id));
  send(res, cart);
}

export async function addItem(req, res) {
  const { productId, qty } = req.body;

  if (!mongoose.isValidObjectId(productId)) throw new ApiError(400, 'Invalid product id');

  // Price and stock always come from the database, never the request body.
  const product = await Product.findById(productId);
  if (!product) throw new ApiError(404, 'Product not found');

  const cart = await pruneDeleted(await loadCart(req.user._id));
  const existing = cart.items.find((i) => String(i.product._id ?? i.product) === String(productId));
  const nextQty = (existing?.qty ?? 0) + qty;

  if (product.countInStock === 0) throw new ApiError(409, `"${product.name}" is out of stock`);
  if (nextQty > product.countInStock) {
    throw new ApiError(409, `Only ${product.countInStock} left of "${product.name}"`);
  }
  if (nextQty > 99) throw new ApiError(409, 'Maximum quantity per item is 99');

  if (existing) existing.qty = nextQty;
  else cart.items.push({ product: productId, qty });

  await cart.save();
  await cart.populate(POPULATE);
  send(res, cart);
}

export async function updateQty(req, res) {
  const { productId } = req.params;
  const { qty } = req.body;

  if (!mongoose.isValidObjectId(productId)) throw new ApiError(400, 'Invalid product id');

  const cart = await pruneDeleted(await loadCart(req.user._id));
  const item = cart.items.find((i) => String(i.product._id ?? i.product) === String(productId));
  if (!item) throw new ApiError(404, 'Item not in cart');

  const product = await Product.findById(productId);
  if (!product) throw new ApiError(404, 'Product not found');
  if (qty > product.countInStock) {
    throw new ApiError(409, `Only ${product.countInStock} left of "${product.name}"`);
  }

  item.qty = qty;
  await cart.save();
  await cart.populate(POPULATE);
  send(res, cart);
}

export async function removeItem(req, res) {
  const { productId } = req.params;
  if (!mongoose.isValidObjectId(productId)) throw new ApiError(400, 'Invalid product id');

  const cart = await loadCart(req.user._id);
  cart.items = cart.items.filter((i) => String(i.product?._id ?? i.product) !== String(productId));
  await cart.save();
  await cart.populate(POPULATE);
  send(res, cart);
}

export async function clearCart(req, res) {
  const cart = await loadCart(req.user._id);
  cart.items = [];
  await cart.save();
  send(res, cart);
}
