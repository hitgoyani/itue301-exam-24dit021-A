const RAW_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';
const BASE_URL = RAW_BASE_URL.replace(/\/+$/, '');

let unauthorizedHandler = null;
let activeTokenReader = null;

export function setUnauthorizedHandler(handler, tokenReader = null) {
  unauthorizedHandler = handler;
  activeTokenReader = tokenReader;
}

export class ApiError extends Error {
  constructor(message, status, data = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

export async function apiRequest(path, options = {}) {
  const { method = 'GET', body, token, headers = {}, signal } = options;
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${BASE_URL}${normalizedPath}`;

  const requestHeaders = {
    Accept: 'application/json',
    ...headers,
  };

  if (body !== undefined) {
    requestHeaders['Content-Type'] = 'application/json';
  }

  if (token) {
    requestHeaders.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(url, {
      method,
      headers: requestHeaders,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (err) {
    if (err && err.name === 'AbortError') {
      throw err;
    }
    throw new ApiError(
      'Unable to reach the MediSlot server. Please check your connection and try again.',
      0
    );
  }

  let payload = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
  }

  if (response.status === 401 && token && !normalizedPath.startsWith('/auth/')) {
    const currentToken =
      typeof activeTokenReader === 'function' ? activeTokenReader() : token;
    if (currentToken === token && typeof unauthorizedHandler === 'function') {
      unauthorizedHandler();
    }
  }

  if (!response.ok || (payload && payload.success === false)) {
    const validationDetail =
      Array.isArray(payload?.errors) && payload.errors.length > 0
        ? payload.errors.join(' ')
        : '';
    const message =
      validationDetail ||
      (payload && payload.message) ||
      `Request failed with status ${response.status}`;
    throw new ApiError(message, response.status, payload);
  }

  if (!payload || typeof payload !== 'object' || payload.success !== true) {
    throw new ApiError(
      'Received an unexpected response from the MediSlot server. Please try again.',
      response.status,
      payload
    );
  }

  return payload;
}
