"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Eye, EyeOff, Brain, Shield, Lock, Users, BarChart2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { loginUser } from "@/lib/auth";
import { setToken, setStoredUser, setRefreshToken } from "@/lib/storage";

function AdminLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [twoFactorCode, setTwoFactorCode] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [requires2FA, setRequires2FA] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await loginUser({
        displayName: identifier,
        password,
        twoFactorCode: twoFactorCode || undefined,
      });
      const role = res.data?.user?.role;
      const ADMIN_ROLES = new Set(["admin","super_admin","verification_admin","support_admin","moderation_admin","finance_admin","developer_ops","developer"]);
      if (!ADMIN_ROLES.has(role)) {
        setError("Access denied. Admin credentials required.");
        setLoading(false);
        return;
      }
      if (res.data?.requires2FA && !twoFactorCode) {
        setRequires2FA(true);
        setError("2FA code required");
        setLoading(false);
        return;
      }
      const rawRedirect = searchParams.get("redirect") || "";
      const safeRedirect = rawRedirect.startsWith("/") && !rawRedirect.startsWith("//") ? rawRedirect : "/admin";
      router.push(safeRedirect);
    } catch (err: any) {
      const message = err?.response?.data?.message || "Invalid credentials.";
      setError(message);
      if (message.toLowerCase().includes("2fa") || message.toLowerCase().includes("two-factor")) {
        setRequires2FA(true);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full">
      <div className="mb-7">
        <h1 className="text-[1.6rem] font-semibold text-[#0F172A] tracking-tight leading-tight">
          Admin sign in
        </h1>
        <p className="mt-1.5 text-sm text-[#64748B]">
          Restricted access — authorized personnel only.
        </p>
      </div>

      {/* Security notice */}
      <div className="mb-5 flex items-start gap-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-3">
        <AlertCircle className="h-4 w-4 text-[#64748B] shrink-0 mt-0.5" />
        <p className="text-[12px] text-[#64748B] leading-relaxed">
          All admin actions are logged and monitored. Unauthorized access attempts are reported.
        </p>
      </div>

      <form onSubmit={handleLogin} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-[#0F172A] mb-1.5">
            Username or Email
          </label>
          <Input
            value={identifier}
            onChange={e => setIdentifier(e.target.value)}
            placeholder="Enter admin username"
            required
            autoComplete="username"
            className="h-11 rounded-lg border-[#E2E8F0] bg-white text-sm focus-visible:ring-1 focus-visible:ring-[#0F172A] focus-visible:border-[#0F172A] transition-colors"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-[#0F172A] mb-1.5">Password</label>
          <div className="relative">
            <Input
              type={showPass ? "text" : "password"}
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Enter your password"
              required
              autoComplete="current-password"
              className="h-11 rounded-lg border-[#E2E8F0] bg-white pr-10 text-sm focus-visible:ring-1 focus-visible:ring-[#0F172A] focus-visible:border-[#0F172A] transition-colors"
            />
            <button
              type="button"
              onClick={() => setShowPass(s => !s)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-[#475569] transition-colors"
              aria-label={showPass ? "Hide password" : "Show password"}
            >
              {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {requires2FA && (
          <div>
            <label className="block text-sm font-medium text-[#0F172A] mb-1.5">
              2FA Code
            </label>
            <Input
              value={twoFactorCode}
              onChange={e => setTwoFactorCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              placeholder="000000"
              maxLength={6}
              autoFocus
              className="h-11 rounded-lg border-[#E2E8F0] bg-white text-center text-xl font-mono tracking-[0.4em] focus-visible:ring-1 focus-visible:ring-[#0F172A] focus-visible:border-[#0F172A] transition-colors"
            />
            <p className="mt-1.5 text-xs text-[#94A3B8]">
              Enter the 6-digit code from your authenticator app
            </p>
          </div>
        )}

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-600">
            {error}
          </div>
        )}

        <Button
          type="submit"
          disabled={loading}
          className="w-full h-11 rounded-lg text-sm font-semibold bg-[#0F172A] hover:bg-[#1E293B] text-white border-0 transition-colors shadow-[0_1px_3px_rgba(0,0,0,0.2)]"
        >
          {loading ? (
            <span className="flex items-center gap-2">
              <span className="h-4 w-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
              Authenticating...
            </span>
          ) : (
            <span className="flex items-center gap-2">
              <Shield className="h-4 w-4" />
              Sign In to Admin Panel
            </span>
          )}
        </Button>
      </form>

      <p className="mt-6 text-xs text-[#94A3B8] text-center">
        Not an admin?{" "}
        <Link href="/login" className="text-[#475569] hover:text-[#0F172A] font-medium underline underline-offset-2 transition-colors">
          User login
        </Link>
      </p>

      {/* Security info */}
      <div className="mt-6 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
        <p className="text-[11px] font-semibold text-[#475569] mb-2 uppercase tracking-wide">Security</p>
        <ul className="space-y-1.5">
          {[
            "2FA mandatory for all admin accounts",
            "All login attempts are logged",
            "Session expires after 8 hours",
          ].map(item => (
            <li key={item} className="flex items-center gap-2 text-[12px] text-[#64748B]">
              <Lock className="h-3 w-3 text-[#94A3B8] shrink-0" />
              {item}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <main className="min-h-screen flex bg-white">
      {/* ── Left panel ── */}
      <div className="hidden lg:flex lg:w-[42%] xl:w-[40%] flex-col justify-between bg-[#0A0F1E] px-10 py-12 xl:px-14 relative overflow-hidden">
        <div
          className="absolute inset-0 opacity-[0.025]"
          style={{
            backgroundImage: "radial-gradient(circle, rgba(255,255,255,0.8) 1px, transparent 0)",
            backgroundSize: "24px 24px",
          }}
        />
        <div className="absolute -top-32 -left-32 w-96 h-96 bg-[#6c63ff]/8 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-72 h-72 bg-[#6c63ff]/5 rounded-full blur-3xl pointer-events-none" />

        {/* Logo */}
        <div className="relative z-10">
          <Link href="/" className="inline-flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#6c63ff]">
              <Brain className="h-5 w-5 text-white" />
            </div>
            <div>
              <span className="block text-[15px] font-semibold text-white leading-none">MindGuard AI</span>
              <span className="block text-[11px] text-[#94A3B8] mt-0.5">Admin Console</span>
            </div>
          </Link>
        </div>

        {/* Main content */}
        <div className="relative z-10 space-y-8">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.04] px-3 py-1.5 mb-5">
              <Shield className="h-3 w-3 text-[#94A3B8]" />
              <span className="text-[11px] text-[#CBD5E1] font-medium tracking-wide">Secure admin access</span>
            </div>
            <h2 className="text-[1.85rem] xl:text-[2rem] font-semibold text-white leading-[1.25] tracking-tight">
              Platform<br />
              administration<br />
              <span className="text-[#a78bfa]">and oversight.</span>
            </h2>
            <p className="mt-4 text-[13px] text-[#CBD5E1] leading-relaxed max-w-[280px]">
              Manage users, verify doctors, monitor platform health, and ensure compliance.
            </p>
          </div>

          {/* Feature list */}
          <div className="space-y-2.5">
            {[
              { icon: Users, text: "User management — 10,000+ active users" },
              { icon: Shield, text: "Doctor verification — RCI compliance checks" },
              { icon: BarChart2, text: "Analytics dashboard — real-time metrics" },
              { icon: Lock, text: "Security monitoring — audit logs and alerts" },
            ].map(({ icon: Icon, text }) => (
              <div key={text} className="flex items-center gap-3">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/[0.06] border border-white/[0.08]">
                  <Icon className="h-3.5 w-3.5 text-[#94A3B8]" />
                </div>
                <span className="text-[13px] text-[#CBD5E1]">{text}</span>
              </div>
            ))}
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-4 pt-5 border-t border-white/[0.08]">
            {[
              { value: "10K+", label: "Users" },
              { value: "50+", label: "Doctors" },
              { value: "99.9%", label: "Uptime" },
            ].map(s => (
              <div key={s.label}>
                <p className="text-lg font-semibold text-white">{s.value}</p>
                <p className="text-[11px] text-[#94A3B8] mt-0.5">{s.label}</p>
              </div>
            ))}
          </div>
        </div>

        <p className="relative z-10 text-[11px] text-[#475569]">
          © 2026 MindGuard AI · Admin Console · DPDP Act 2023
        </p>
      </div>

      {/* ── Right panel ── */}
      <div className="flex flex-1 flex-col items-center justify-center px-5 py-10 sm:px-8 bg-white">
        {/* Mobile logo */}
        <div className="mb-8 flex items-center gap-2.5 lg:hidden">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0F172A]">
            <Brain className="h-4 w-4 text-white" />
          </div>
          <span className="text-[15px] font-semibold text-[#0F172A]">MindGuard AI</span>
        </div>

        <div className="w-full max-w-[400px]">
          <Suspense fallback={
            <div className="space-y-4">
              <div className="h-7 w-40 bg-[#F1F5F9] rounded-lg animate-pulse" />
              <div className="h-11 bg-[#F1F5F9] rounded-lg animate-pulse" />
              <div className="h-11 bg-[#F1F5F9] rounded-lg animate-pulse" />
              <div className="h-11 bg-[#F1F5F9] rounded-lg animate-pulse" />
            </div>
          }>
            <AdminLoginForm />
          </Suspense>
        </div>

        {/* Trust indicators */}
        <div className="mt-8 flex items-center gap-5 text-xs text-[#94A3B8]">
          <div className="flex items-center gap-1.5">
            <Lock className="h-3 w-3" />
            <span>2FA Required</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Shield className="h-3 w-3" />
            <span>Audit Logged</span>
          </div>
          <div className="flex items-center gap-1.5">
            <AlertCircle className="h-3 w-3" />
            <span>Encrypted</span>
          </div>
        </div>
      </div>
    </main>
  );
}
