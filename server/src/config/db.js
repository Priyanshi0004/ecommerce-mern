import mongoose from 'mongoose';
import { config } from './env.js';

export async function connectDB() {
  mongoose.connection.on('connected', () => {
    console.log(`MongoDB connected: ${mongoose.connection.host}/${mongoose.connection.name}`);
  });
  mongoose.connection.on('error', (err) => console.error('MongoDB error:', err.message));
  mongoose.connection.on('disconnected', () => console.warn('MongoDB disconnected'));

  try {
    // Fail in 10s rather than the 30s default — a hang here is almost always the
    // Atlas IP allowlist, and a faster failure makes that obvious.
    await mongoose.connect(config.MONGO_URI, { serverSelectionTimeoutMS: 10000 });
  } catch (err) {
    console.error('\nCould not connect to MongoDB:', err.message);
    console.error(
      '\nMost common causes:\n' +
        '  1. Your IP is not in the Atlas allowlist (Atlas > Network Access).\n' +
        '  2. The password in MONGO_URI has unescaped special characters (@ : / ? # []).\n' +
        '  3. Your network blocks outbound port 27017 (common on campus/corporate wifi/VPN).\n'
    );
    process.exit(1);
  }
}

export async function disconnectDB() {
  await mongoose.connection.close();
}

export function dbState() {
  return ['disconnected', 'connected', 'connecting', 'disconnecting'][mongoose.connection.readyState] ?? 'unknown';
}
