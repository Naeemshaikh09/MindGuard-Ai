"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import Link from "next/link";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const isChunkError = error.message?.includes("ChunkLoadError") || error.message?.includes("Loading chunk");

  useEffect(() => {
    if (process.env.NODE_ENV === 'development') {
      // eslint-disable-next-line no-console
      console.error("Global error:", error);
    }
  }, [error]);

  if (isChunkError) {
    return (
      <html>
        <body>
          <main className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4">
            <div className="card p-10 text-center max-w-md w-full">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50">
                <span className="text-2xl">🔄</span>
              </div>
              <h2 className="text-lg text-slate-900 mb-2" style={{ fontWeight: 800 }}>App needs a refresh</h2>
              <p className="text-sm text-slate-500 mb-6">
                A new version of MindGuard is available. Please refresh to get the latest version.
              </p>
              <Button onClick={() => window.location.reload()}
                className="w-full h-10 rounded-xl text-sm gradient-brand border-0 shadow-brand hover:opacity-90" style={{ fontWeight: 700 }}>
                Refresh Now
              </Button>
            </div>
          </main>
        </body>
      </html>
    );
  }

  return (
    <html>
      <body>
        <main className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4">
          <div className="card p-10 text-center max-w-md w-full">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50">
              <span className="text-2xl">⚠️</span>
            </div>
            <h2 className="text-lg text-slate-900 mb-2" style={{ fontWeight: 800 }}>Something went wrong</h2>
            <p className="text-sm text-slate-500 mb-6">
              {error.message || "An unexpected error occurred. Please try again."}
            </p>
            <div className="flex gap-3">
              <Button onClick={reset} className="flex-1 h-10 rounded-xl text-sm gradient-brand border-0 shadow-brand hover:opacity-90" style={{ fontWeight: 700 }}>
                Try Again
              </Button>
              <Link href="/dashboard" className="flex-1">
                <Button variant="outline" className="w-full h-10 rounded-xl text-sm border-slate-200" style={{ fontWeight: 600 }}>
                  Go Home
                </Button>
              </Link>
            </div>
          </div>
        </main>
      </body>
    </html>
  );
}
