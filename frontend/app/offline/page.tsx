"use client";

import { Button } from "@/components/ui/button";
import Link from "next/link";

export default function OfflinePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-6 text-center">
      <div className="card p-10 max-w-sm w-full">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100">
          <span className="text-3xl">📡</span>
        </div>
        <h1 className="text-xl text-slate-900 mb-2" style={{ fontWeight: 800 }}>You&apos;re offline</h1>
        <p className="text-sm text-slate-500 mb-2 leading-relaxed">
          No internet connection right now. MindGuard AI will sync your data automatically when you&apos;re back online.
        </p>
        <p className="text-xs text-slate-400 mb-6">
          Journal entries and mood logs are saved locally and will sync when connected.
        </p>
        <div className="flex flex-col gap-3">
          <Button onClick={() => window.location.reload()}
            className="w-full h-10 rounded-xl text-sm gradient-brand border-0 shadow-brand hover:opacity-90" style={{ fontWeight: 700 }}>
            Try Again
          </Button>
          <Link href="/dashboard">
            <Button variant="outline" className="w-full h-10 rounded-xl text-sm border-slate-200" style={{ fontWeight: 600 }}>
              Go to Dashboard
            </Button>
          </Link>
        </div>
      </div>
    </main>
  );
}
