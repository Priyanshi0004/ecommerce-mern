import { api } from './client.js';

export const registerApi = (name, email, password) => api.post('/auth/register', { name, email, password });
export const loginApi = (email, password) => api.post('/auth/login', { email, password });
export const logoutApi = () => api.post('/auth/logout');
export const meApi = (opts) => api.get('/auth/me', opts);
