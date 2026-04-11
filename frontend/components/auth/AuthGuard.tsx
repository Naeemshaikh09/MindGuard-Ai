"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { getToken, clearStorage } from "@/lib/storage";
import api from "@/lib/api";

export default function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [ready, setReady] = useState(false);
  const redirected = useRef(false);

  useEffect(() => {
    // Reset on each pathname change — re-validates token when navigating
    // between protected routes (e.g. after a token refresh).
    setReady(false);
    redirected.current = false;

    const token = getToken();
    if (!token) {
      if (!redirected.current) {
        redirected.current = true;
        router.replace(`/login?redirect=${encodeURIComponent(pathname)}`);
      }
      // Don't return here — keep ready=false so spinner shows until navigation completes
      return;
    }

    // v2 arch: validate token server-side on mount (catches tokenVersion mismatch)
    api.get("/auth/me")
      .then(() => setReady(true))
      .catch((err) => {
        if (err?.response?.status === 401) {
          clearStorage();
          router.replace(`/login?redirect=${encodeURIComponent(pathname)}`);
        } else {
          // Network error or 5xx — allow optimistically (don't block on server issues)
          setReady(true);
        }
      });
  }, [pathname, router]);

  if (!ready) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p className="text-sm font-semibold text-slate-500">Loading...</p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
