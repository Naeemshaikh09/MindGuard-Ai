import axios from "axios";
import { getToken, setToken, getRefreshToken, setRefreshToken, clearStorage, getTotpToken } from "./storage";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { "Content-Type": "application/json" },
  withCredentials: true, // send HttpOnly cookies (mg_token, mg_refresh) on every request
});

// v2 arch: store last traceId for error reporting
let lastTraceId: string | null = null;
export const getLastTraceId = () => lastTraceId;

// Attach access token + 2FA token + CSRF token to every request
// Note: mg_token HttpOnly cookie is sent automatically by the browser via withCredentials.
// The Authorization header is kept as a fallback for service workers and non-browser clients.
api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;

  // Attach TOTP token for admin routes (backend requires X-2FA-Token on all admin endpoints)
  const totpToken = getTotpToken();
  if (totpToken) config.headers["X-2FA-Token"] = totpToken;

  // Add CSRF token for state-changing requests
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(config.method?.toUpperCase() || '')) {
    const csrfToken = getCSRFToken();
    if (csrfToken) {
      config.headers["X-CSRF-Token"] = csrfToken;
    }
  }

  return config;
});

// Helper to get CSRF token from cookie
function getCSRFToken(): string | null {
  if (typeof document === 'undefined') return null;
  
  const cookies = document.cookie.split(';');
  const csrfCookie = cookies.find(cookie => 
    cookie.trim().startsWith('csrf_token=')
  );
  
  return csrfCookie ? csrfCookie.split('=')[1] : null;
}

// Auto-refresh on 401
let isRefreshing = false;
let failedQueue: { resolve: (v: string) => void; reject: (e: unknown) => void }[] = [];
// Guard: prevent infinite refresh loop if the refresh endpoint itself returns 401
let refreshAttempts = 0;
const MAX_REFRESH_ATTEMPTS = 2;

function processQueue(error: unknown, token: string | null) {
  failedQueue.forEach(p => error ? p.reject(error) : p.resolve(token!));
  failedQueue = [];
}

api.interceptors.response.use(
  res => {
    // v2 arch: capture traceId from response headers for error reporting
    const traceId = res.headers['x-request-id'];
    if (traceId) lastTraceId = traceId;
    // Reset refresh attempt counter on any successful response
    refreshAttempts = 0;
    return res;
  },
  async (error) => {
    const original = error.config;
    if (error?.response?.status !== 401 || original._retry) return Promise.reject(error);

    // If the backend explicitly says token is revoked or account not found,
    // clear storage immediately and redirect — no point retrying
    const errMsg: string = error?.response?.data?.message || '';
    if (
      errMsg.includes('revoked') ||
      errMsg.includes('Account not found') ||
      errMsg.includes('Invalid or expired refresh token')
    ) {
      refreshAttempts = 0;
      clearStorage();
      if (typeof window !== "undefined") window.location.href = "/login";
      return Promise.reject(error);
    }

    if (refreshAttempts >= MAX_REFRESH_ATTEMPTS) {
      refreshAttempts = 0;
      clearStorage();
      if (typeof window !== "undefined") window.location.href = "/login";
      return Promise.reject(error);
    }

    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        failedQueue.push({ resolve, reject });
      }).then(token => {
        original.headers.Authorization = `Bearer ${token}`;
        return api(original);
      });
    }

    original._retry = true;
    isRefreshing = true;
    refreshAttempts++;

    try {
      // The mg_refresh HttpOnly cookie is sent automatically via withCredentials.
      // Also send the localStorage refresh token as fallback for non-browser clients.
      const refreshToken = getRefreshToken();
      const res = await axios.post(
        `${API_BASE_URL}/auth/refresh`,
        { refreshToken: refreshToken || undefined },
        { withCredentials: true }
      );
      const { token, refreshToken: newRefresh } = res.data.data;
      setToken(token);
      if (newRefresh) setRefreshToken(newRefresh);
      refreshAttempts = 0;
      api.defaults.headers.common.Authorization = `Bearer ${token}`;
      processQueue(null, token);
      original.headers.Authorization = `Bearer ${token}`;
      return api(original);
    } catch (err) {
      processQueue(err, null);
      refreshAttempts = 0;
      clearStorage();
      if (typeof window !== "undefined") window.location.href = "/login";
      return Promise.reject(err);
    } finally {
      isRefreshing = false;
    }
  }
);

export default api;
