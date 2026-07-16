import mongoose from 'mongoose';
import { config } from '../config/env.js';
import { connectDB, disconnectDB } from '../config/db.js';
import Product from '../models/Product.js';
import User from '../models/User.js';
import { products } from './products.js';

const DEMO = { name: 'Demo User', email: 'demo@example.com', password: 'Password123!' };

async function seed() {
  if (config.NODE_ENV === 'production') {
    console.error('Refusing to seed in production.');
    process.exit(1);
  }

  await connectDB();

  // Products have no hooks, so insertMany is fine here.
  await Product.deleteMany({});
  const inserted = await Product.insertMany(products);
  console.log(`Seeded ${inserted.length} products.`);

  // Users/Carts/Orders are deliberately NOT wiped — re-seeding products should
  // not delete the test accounts you have been logging in with.
  const existing = await User.findOne({ email: DEMO.email });
  if (existing) {
    console.log(`Demo user already exists: ${DEMO.email}`);
  } else {
    // User.create(), NOT insertMany — insertMany bypasses save middleware, so the
    // pre-save hook would never fire and this would write a PLAINTEXT password
    // into Atlas, which is exactly what this project claims it does not do.
    const user = await User.create(DEMO);
    const stored = await User.findById(user._id).select('+password');
    console.log(`Created demo user: ${DEMO.email} / ${DEMO.password}`);
    console.log(`Stored password is a bcrypt hash: ${stored.password.slice(0, 29)}...`);
  }

  await disconnectDB();
  console.log('Done.');
  process.exit(0);
}

seed().catch(async (err) => {
  console.error('Seed failed:', err);
  await mongoose.connection.close().catch(() => {});
  process.exit(1);
});
