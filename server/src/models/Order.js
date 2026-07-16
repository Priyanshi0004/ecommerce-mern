import mongoose from 'mongoose';

export const SHIPPING_FLAT_CENTS = 499;
export const FREE_SHIPPING_THRESHOLD_CENTS = 5000;
export const ORDER_STATUSES = ['placed', 'shipped', 'delivered', 'cancelled'];

// Everything here is SNAPSHOTTED at purchase time. `product` is kept only as a
// link ("view this product"), never as the source of price truth — if the order
// populated its price live, raising a price from $99 to $129 would retroactively
// rewrite what the customer paid, and deleting a product would blank the order.
// An order is an immutable historical record.
const orderItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    name: { type: String, required: true },
    priceCents: { type: Number, required: true },
    image: { type: String, required: true },
    qty: { type: Number, required: true, min: 1 },
    lineTotalCents: { type: Number, required: true },
  },
  { _id: false }
);

const shippingAddressSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true },
    line1: { type: String, required: true, trim: true },
    line2: { type: String, trim: true, default: '' },
    city: { type: String, required: true, trim: true },
    state: { type: String, required: true, trim: true },
    postalCode: { type: String, required: true, trim: true },
    country: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    items: { type: [orderItemSchema], required: true },
    subtotalCents: { type: Number, required: true },
    shippingCents: { type: Number, required: true },
    totalCents: { type: Number, required: true },
    shippingAddress: { type: shippingAddressSchema, required: true },
    status: { type: String, enum: ORDER_STATUSES, default: 'placed' },
  },
  { timestamps: true }
);

orderSchema.index({ user: 1, createdAt: -1 }); // order history, newest first

export function calcShippingCents(subtotalCents) {
  return subtotalCents >= FREE_SHIPPING_THRESHOLD_CENTS ? 0 : SHIPPING_FLAT_CENTS;
}

export default mongoose.model('Order', orderSchema);
