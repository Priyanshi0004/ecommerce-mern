import mongoose from 'mongoose';

export const CATEGORIES = ['Audio', 'Wearables', 'Peripherals', 'Home Office'];

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    category: { type: String, required: true, enum: CATEGORIES },
    // Integer cents, never a float. Money is a discrete count of the smallest
    // currency unit, and IEEE-754 cannot represent 0.1 exactly.
    priceCents: {
      type: Number,
      required: true,
      min: 0,
      validate: { validator: Number.isInteger, message: 'priceCents must be an integer' },
    },
    image: { type: String, required: true },
    countInStock: { type: Number, required: true, min: 0, default: 0 },
  },
  { timestamps: true }
);

productSchema.index({ category: 1, createdAt: -1 }); // category filter + default sort
productSchema.index({ priceCents: 1 }); // price sorts

export default mongoose.model('Product', productSchema);
