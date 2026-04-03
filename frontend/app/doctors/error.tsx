"use client";

import { Button } from "@/components/ui/button";
import Link from "next/link";

export default function DoctorsError({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4">
      <div className="card p-10 text-center max-w-sm w-full">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50">
          <span className="text-2xl">🩺</span>
        </div>
        <h2 className="text-base text-slate-900 mb-2" style={{ fontWeight: 800 }}>Couldn't load therapists</h2>
        <p className="text-xs text-slate-500 mb-5">There was a problem loading the therapist directory. Please try again.</p>
        <div className="flex gap-3">
          <Button onClick={reset} className="flex-1 h-9 rounded-xl text-xs gradient-brand border-0" style={{ fontWeight: 700 }}>
            Try Again
          </Button>
          <Link href="/dashboard" className="flex-1">
            <Button variant="outline" className="w-full h-9 rounded-xl text-xs border-slate-200" style={{ fontWeight: 600 }}>
              Dashboard
            </Button>
          </Link>
        </div>
      </div>
    </main>
  );
}
