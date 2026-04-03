import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4">
      <div className="text-center max-w-md w-full">
        <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-3xl bg-primary/10">
          <span className="text-4xl">🧠</span>
        </div>
        <h1 className="text-6xl text-primary mb-3" style={{ fontWeight: 900 }}>404</h1>
        <h2 className="text-xl text-slate-900 mb-2" style={{ fontWeight: 800 }}>Page not found</h2>
        <p className="text-sm text-slate-500 mb-8">
          This page doesn&apos;t exist. Let&apos;s get you back to your wellness journey.
        </p>
        <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link href="/dashboard">
            <Button className="w-full sm:w-auto h-10 rounded-xl px-6 text-sm gradient-brand border-0 shadow-brand hover:opacity-90" style={{ fontWeight: 700 }}>
              Go to Dashboard
            </Button>
          </Link>
          <Link href="/">
            <Button variant="outline" className="w-full sm:w-auto h-10 rounded-xl px-6 text-sm border-slate-200" style={{ fontWeight: 600 }}>
              Home
            </Button>
          </Link>
        </div>
      </div>
    </main>
  );
}
