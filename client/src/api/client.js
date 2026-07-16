/**
 * The only module in the app that calls fetch.
 *
 * Because the server's error envelope is always { error: { message, details? } },
 * every call site can be a plain `catch (e) => setError(e.message)`.
 */
export class ApiError extends Error {
  constructor(status, message, details) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

// Relative: the Vite proxy handles it in dev, same-origin serves it in prod.
const BASE = '/api';

async function request(path, { method = 'GET', body, signal } = {}) {
  const res = await fetch(BASE + path, {
    method,
    signal,
    // Same-origin already sends cookies; explicit for clarity and for the
    // cross-origin case if the client is ever deployed separately.
    credentials: 'include',
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });

  // 204 has no body — calling res.json() on it throws "Unexpected end of JSON
  // input". Logout hits this.
  if (res.status === 204) return null;

  let data;
  try {
    data = await res.json();
  } catch {
    throw new ApiError(res.status, `Unexpected response from server (${res.status})`);
  }

  if (!res.ok) {
    throw new ApiError(res.status, data?.error?.message ?? 'Request failed', data?.error?.details);
  }
  return data;
}

export const api = {
  get: (path, opts) => request(path, { ...opts, method: 'GET' }),
  post: (path, body, opts) => request(path, { ...opts, method: 'POST', body }),
  patch: (path, body, opts) => request(path, { ...opts, method: 'PATCH', body }),
  del: (path, opts) => request(path, { ...opts, method: 'DELETE' }),
};
