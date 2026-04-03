"use client";

import { Button } from "@/components/ui/button";

export default function ChatError({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <div className="card p-8 text-center max-w-sm w-full">
        <p className="text-2xl mb-3">🧠</p>
        <h2 className="text-base text-slate-900 mb-2" style={{ fontWeight: 800 }}>Chat failed to load</h2>
        <p className="text-xs text-slate-500 mb-5">{error.message || "Please try refreshing."}</p>
        <Button onClick={reset} className="w-full h-9 rounded-xl text-sm gradient-brand border-0" style={{ fontWeight: 700 }}>Retry</Button>
      </div>
    </main>
  );
}
