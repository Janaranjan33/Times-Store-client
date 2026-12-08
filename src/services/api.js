// Use the host's /api proxy both locally and on Vercel/Netlify. The production
// proxy keeps the session cookie first-party in the browser, avoiding the
// cross-site cookie restrictions that otherwise make authenticated checkout
// appear signed out. Other hosts can still use VITE_API_BASE_URL directly.
const hostname = typeof window === 'undefined' ? '' : window.location.hostname;
const hasSameOriginApiProxy = import.meta.env.DEV
  || hostname.endsWith('.vercel.app')
  || hostname.endsWith('.netlify.app');
const apiBaseUrl = hasSameOriginApiProxy
  ? ''
  : (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

export async function api(path, options = {}) {
  const response = await fetch(`${apiBaseUrl}/api${path}`, {
    ...options,
    credentials: 'include',
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
  });

  const payload = response.status === 204 ? null : await response.json().catch(() => null);
  if (!response.ok) {
    const error = new Error(payload?.message || 'Something went wrong. Please try again.');
    error.status = response.status;
    throw error;
  }
  return payload;
}
