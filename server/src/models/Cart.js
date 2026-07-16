import mongoose from 'mongoose';

// The cart deliberately stores NO prices — only what you picked and how many.
// Price is read live from Product on every read, so a price change is reflected
// in every open cart immediately. Order does the opposite: see Order.js.
const cartItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    qty: { type: Number, required: true, min: 1, max: 99 },
  },
  { _id: false }
);

const cartSchema = new mongoose.Schema(
  {
    // unique: one cart per user, enforced by the DB
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    items: { type: [cartItemSchema], default: [] },
  },
  { timestamps: true }
);

export default mongoose.model('Cart', cartSchema);
