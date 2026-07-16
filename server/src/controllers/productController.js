import Product from '../models/Product.js';
import { CATEGORIES } from '../models/Product.js';
import { SORT_OPTIONS } from '../validation/productSchemas.js';
import { ApiError } from '../utils/ApiError.js';
import { escapeRegex } from '../utils/escapeRegex.js';

export async function listProducts(req, res) {
  const { q, category, page, limit, sort } = req.validatedQuery;

  const filter = {};
  if (category) filter.category = category;
  if (q) {
    // Substring, case-insensitive — so "head" matches "Headphones" as you type.
    // A $text index would only match whole stemmed words, meaning "head" finds
    // nothing until you finish the word, which is a broken search box.
    // Tradeoff: an unanchored regex cannot use an index and scans the collection.
    // Fine at this size; at scale this becomes Atlas Search.
    filter.name = new RegExp(escapeRegex(q), 'i');
  }

  const [items, total] = await Promise.all([
    Product.find(filter)
      .sort(SORT_OPTIONS[sort])
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Product.countDocuments(filter),
  ]);

  // page > pages returns empty items rather than an error — people hand-edit URLs.
  res.json({ items, page, pages: Math.ceil(total / limit) || 1, total });
}

export async function getProductById(req, res) {
  // A non-ObjectId id throws CastError -> 400 via errorHandler.
  const product = await Product.findById(req.params.id).lean();
  if (!product) throw new ApiError(404, 'Product not found');
  res.json({ product });
}

export async function getCategories(req, res) {
  res.json({ categories: CATEGORIES });
}
