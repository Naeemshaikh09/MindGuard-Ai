"use client";

import { useEffect, useState, useCallback } from "react";
import { TOKEN_KEY, USER_KEY, getToken, getStoredUser, clearStorage } from "@/lib/storage";

export type AuthUser = {
  _id?: string;
  displayName?: string;
  avatar?: string;
  role?: string;
  email?: string;
} | null;

export type AuthState = {
  token: string | null;
  user: AuthUser;
  isAuthenticated: boolean;
  /** Call after login to sync state without a page reload */
  refresh: () => void;
  /** Call on logout — clears storage and resets state */
  logout: () => void;
};

/**
 * useAuth — reactive auth state backed by localStorage.
 *
 * Reads token + user once on mount, then listens for storage events so that
 * login/logout in another tab is reflected immediately. Components no longer
 * need to re-read localStorage on every pathname change.
 */
export function useAuth(): AuthState {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser>(null);
  const [mounted, setMounted] = useState(false);

  const read = useCallback(() => {
    setToken(getToken());
    setUser(getStoredUser());
  }, []);

  useEffect(() => {
    read();
    setMounted(true);

    // Sync across tabs via storage events
    const onStorage = (e: StorageEvent) => {
      if (e.key === TOKEN_KEY || e.key === USER_KEY || e.key === null) {
        read();
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [read]);

  const logout = useCallback(() => {
    clearStorage();
    setToken(null);
    setUser(null);
  }, []);

  return {
    token: mounted ? token : null,
    user: mounted ? user : null,
    isAuthenticated: mounted ? !!token : false,
    refresh: read,
    logout,
  };
}
