import { api } from './client.js';

export const getCartApi = (opts) => api.get('/cart', opts);
export const addItemApi = (productId, qty = 1) => api.post('/cart/items', { productId, qty });
export const updateQtyApi = (productId, qty) => api.patch(`/cart/items/${productId}`, { qty });
export const removeItemApi = (productId) => api.del(`/cart/items/${productId}`);
export const clearCartApi = () => api.del('/cart');
