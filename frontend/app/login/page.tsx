"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Eye, EyeOff, ArrowRight, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { loginUser } from "@/lib/auth";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await loginUser({ displayName, password });
      const redirect = searchParams.get("redirect") || "/dashboard";
      router.push(redirect.startsWith("/") ? redirect : "/dashboard");
    } catch (err: any) {
      setError(err?.response?.data?.message || "Invalid credentials. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-sm">
      <div className="mb-8">
        <h1 className="text-2xl text-slate-900 mb-1" style={{ fontWeight: 800 }}>Welcome back</h1>
        <p className="text-sm text-slate-500">Sign in to continue your wellness journey</p>
      </div>

      <form onSubmit={handleLogin} className="space-y-4">
        <div>
          <label className="mb-1.5 block text-xs text-slate-700" style={{ fontWeight: 600 }}>Display name</label>
          <Input
            value={displayName}
            onChange={e => setDisplayName(e.target.value)}
            placeholder="your_anonymous_name"
            required
            className="h-10 rounded-lg border-slate-200 bg-slate-50 text-sm focus:bg-white transition-colors"
          />
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label className="text-xs text-slate-700" style={{ fontWeight: 600 }}>Password</label>
            <Link href="/forgot-password" className="text-xs text-primary hover:underline" style={{ fontWeight: 500 }}>
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <Input
              type={showPass ? "text" : "password"}
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              className="h-10 rounded-lg border-slate-200 bg-slate-50 pr-10 text-sm focus:bg-white transition-colors"
            />
            <button type="button" onClick={() => setShowPass(s => !s)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
              {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-600" style={{ fontWeight: 500 }}>
            {error}
          </div>
        )}

        <Button type="submit" disabled={loading} className="w-full h-10 rounded-lg text-sm gradient-brand border-0 shadow-brand hover:opacity-90 transition-opacity" style={{ fontWeight: 700 }}>
          {loading ? "Signing in..." : "Sign In"}
          {!loading && <ArrowRight className="ml-2 h-4 w-4" />}
        </Button>
      </form>

      <p className="mt-6 text-center text-xs text-slate-500">
        Don&apos;t have an account?{" "}
        <Link href="/onboarding" className="text-primary hover:underline" style={{ fontWeight: 600 }}>
          Create one free
        </Link>
      </p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <main className="flex min-h-screen">
      {/* Left panel */}
      <div className="hidden lg:flex lg:w-1/2 flex-col justify-between bg-slate-900 p-12">
        <Link href="/" className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl gradient-brand">
            <ShieldCheck className="h-4 w-4 text-white" />
          </div>
          <span className="text-sm text-white" style={{ fontWeight: 700 }}>MindGuard AI</span>
        </Link>

        <div>
          <blockquote className="text-2xl text-white leading-relaxed mb-6" style={{ fontWeight: 300 }}>
            &ldquo;Taking care of your mental health is one of the most important things you can do for yourself.&rdquo;
          </blockquote>
          <div className="space-y-3">
            {[
              "AI support in Hindi, Marathi, English & more",
              "PHQ-9 & GAD-7 mental health screening",
              "Connect with verified Indian therapists",
              "100% anonymous — no real name needed",
            ].map(item => (
              <div key={item} className="flex items-center gap-2.5 text-sm text-slate-400">
                <span className="h-1.5 w-1.5 rounded-full bg-primary shrink-0" />
                {item}
              </div>
            ))}
          </div>
        </div>

        <p className="text-xs text-slate-600">© 2026 MindGuard AI. DPDP Act 2023 Compliant.</p>
      </div>

      {/* Right panel */}
      <div className="flex flex-1 flex-col items-center justify-center px-6 py-12">
        <div className="mb-8 flex items-center gap-2 lg:hidden">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl gradient-brand">
            <ShieldCheck className="h-4 w-4 text-white" />
          </div>
          <span className="text-sm text-slate-900" style={{ fontWeight: 700 }}>MindGuard AI</span>
        </div>

        <Suspense fallback={<div className="h-64 w-80 skeleton" />}>
          <LoginForm />
        </Suspense>
      </div>
    </main>
  );
}
