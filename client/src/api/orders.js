import { api } from './client.js';

export const createOrderApi = (shippingAddress) => api.post('/orders', { shippingAddress });
export const listOrdersApi = (opts) => api.get('/orders', opts);
export const getOrderApi = (id, opts) => api.get(`/orders/${id}`, opts);
