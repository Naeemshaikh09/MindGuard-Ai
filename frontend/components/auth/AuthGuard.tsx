"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { getToken } from "@/lib/storage";

export default function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [ready, setReady] = useState(false);
  const redirected = useRef(false);

  useEffect(() => {
    // Small delay ensures Next.js router is fully initialized before any navigation
    const timer = setTimeout(() => {
      const token = getToken();
      if (!token && !redirected.current) {
        redirected.current = true;
        // Use window.location as a guaranteed fallback in case router isn't ready
        try {
          router.replace(`/login?redirect=${encodeURIComponent(pathname)}`);
        } catch {
          window.location.replace(`/login?redirect=${encodeURIComponent(pathname)}`);
        }
        // Also force via window.location after a short delay if router didn't navigate
        setTimeout(() => {
          if (!window.location.pathname.includes('/login')) {
            window.location.replace(`/login?redirect=${encodeURIComponent(pathname)}`);
          }
        }, 500);
      } else if (token) {
        setReady(true);
      }
    }, 50);

    return () => clearTimeout(timer);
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
