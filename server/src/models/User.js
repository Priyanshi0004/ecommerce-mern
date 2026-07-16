import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

// 2^12 = 4096 key-expansion rounds. The point is to make offline cracking of a
// leaked dump expensive; 10 is the library default and is dated.
const BCRYPT_COST = 12;

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 60 },
    email: {
      type: String,
      required: true,
      unique: true, // enforced by the DB, so it's race-safe
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Invalid email address'],
    },
    password: {
      type: String,
      required: true,
      select: false, // excluded from every query by default, so /me cannot leak it
    },
  },
  { timestamps: true }
);

// Length/complexity rules live in the zod request schema, where the value is
// unambiguously plaintext. Here it may already be a 60-char hash.
userSchema.pre('save', async function hashPassword(next) {
  // Without this guard, every profile save re-hashes an existing hash and logins
  // break in a way that looks like nothing changed.
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(BCRYPT_COST);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.matchPassword = function matchPassword(plain) {
  return bcrypt.compare(plain, this.password);
};

userSchema.set('toJSON', {
  transform(doc, ret) {
    delete ret.password;
    return ret;
  },
});

// NOTE: findByIdAndUpdate/updateOne do NOT fire this hook. A password change
// must load the doc, assign, and .save(). Same for User.insertMany().
export default mongoose.model('User', userSchema);
