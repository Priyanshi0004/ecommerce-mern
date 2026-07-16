import { z } from 'zod';
import { CATEGORIES } from '../models/Product.js';

export const SORT_OPTIONS = {
  newest: { createdAt: -1 },
  price_asc: { priceCents: 1 },
  price_desc: { priceCents: -1 },
  name_asc: { name: 1 },
};

export const productQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  // An unknown category is a 400, not a silent ignore — silently ignoring makes a
  // typo'd filter return everything, which reads as a bug.
  category: z.enum(CATEGORIES).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(48).default(12),
  // Whitelist only. A raw client string passed to .sort() is injection of
  // arbitrary sort keys.
  sort: z.enum(Object.keys(SORT_OPTIONS)).default('newest'),
});
