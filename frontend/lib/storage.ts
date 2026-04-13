export const TOKEN_KEY = "mindguard_token";
export const REFRESH_TOKEN_KEY = "mindguard_refresh_token";
export const USER_KEY = "mindguard_user";
export const ONBOARDING_STEP_KEY = "onboarding_step";
export const TOTP_KEY = "mindguard_totp"; // admin 2FA token (session-scoped)
// Cookie name read by Next.js middleware for edge-level auth redirect
const AUTH_COOKIE = "mindguard_auth";

/** Set a short-lived cookie so Next.js middleware can detect auth state at the edge */
function setAuthCookie(token: string) {
  if (typeof document === "undefined") return;
  // SameSite=Strict prevents CSRF; Secure is set in production by the browser when on HTTPS
  // Max-Age matches the access token lifetime (15 min = 900s) — middleware only needs presence check
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${AUTH_COOKIE}=1; Path=/; Max-Age=900; SameSite=Strict${secure}`;
}

function clearAuthCookie() {
  if (typeof document === "undefined") return;
  document.cookie = `${AUTH_COOKIE}=; Path=/; Max-Age=0; SameSite=Strict`;
}

export function setToken(token: string) {
  if (typeof window !== "undefined") {
    localStorage.setItem(TOKEN_KEY, token);
    setAuthCookie(token);
  }
}

export function getToken() {
  if (typeof window !== "undefined") return localStorage.getItem(TOKEN_KEY);
  return null;
}

export function removeToken() {
  if (typeof window !== "undefined") {
    localStorage.removeItem(TOKEN_KEY);
    clearAuthCookie();
  }
}

export function setRefreshToken(token: string) {
  if (typeof window !== "undefined") localStorage.setItem(REFRESH_TOKEN_KEY, token);
}

export function getRefreshToken() {
  if (typeof window !== "undefined") return localStorage.getItem(REFRESH_TOKEN_KEY);
  return null;
}

export function setStoredUser(user: unknown) {
  if (typeof window !== "undefined") localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function getStoredUser() {
  if (typeof window !== "undefined") {
    const value = localStorage.getItem(USER_KEY);
    return value ? JSON.parse(value) : null;
  }
  return null;
}

export function clearStorage() {
  if (typeof window !== "undefined") {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(ONBOARDING_STEP_KEY);
    localStorage.removeItem(TOTP_KEY);
    clearAuthCookie();
  }
}

// 2FA TOTP token — stored per session for admin API calls
export function setTotpToken(token: string) {
  if (typeof window !== "undefined") sessionStorage.setItem(TOTP_KEY, token);
}

export function getTotpToken() {
  if (typeof window !== "undefined") return sessionStorage.getItem(TOTP_KEY);
  return null;
}

export function clearTotpToken() {
  if (typeof window !== "undefined") sessionStorage.removeItem(TOTP_KEY);
}
