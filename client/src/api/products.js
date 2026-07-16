import { api } from './client.js';

export function listProductsApi({ q, category, page, sort } = {}, opts) {
  const params = new URLSearchParams();
  if (q) params.set('q', q);
  if (category) params.set('category', category);
  if (page && page > 1) params.set('page', String(page));
  if (sort && sort !== 'newest') params.set('sort', sort);
  const qs = params.toString();
  return api.get(`/products${qs ? `?${qs}` : ''}`, opts);
}

export const getProductApi = (id, opts) => api.get(`/products/${id}`, opts);
export const getCategoriesApi = (opts) => api.get('/products/meta/categories', opts);
