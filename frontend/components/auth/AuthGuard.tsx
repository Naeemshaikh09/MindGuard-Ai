"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { getToken } from "@/lib/storage";

export default function AuthGuard({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [ready, setReady] = useState(false);
  const redirected = useRef(false);

  useEffect(() => {
    const token = getToken();
    if (!token && !redirected.current) {
      redirected.current = true;
      // window.location.replace is synchronous and reliable in all environments
      window.location.replace(`/login?redirect=${encodeURIComponent(pathname)}`);
    } else if (token) {
      setReady(true);
    }
  }, [pathname]);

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
