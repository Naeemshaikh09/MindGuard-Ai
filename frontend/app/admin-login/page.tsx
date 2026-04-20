"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Eye, EyeOff, Shield, AlertTriangle, Lock } from "lucide-react";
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
      const ADMIN_ROLES = new Set([
        "admin",
        "super_admin",
        "verification_admin",
        "support_admin",
        "moderation_admin",
        "finance_admin",
        "developer_ops",
        "developer",
      ]);

      // Verify user has admin role
      if (!ADMIN_ROLES.has(role)) {
        setError("Access denied. Admin credentials required.");
        setLoading(false);
        return;
      }

      // Check if 2FA is required
      if (res.data?.requires2FA && !twoFactorCode) {
        setRequires2FA(true);
        setError("2FA code required");
        setLoading(false);
        return;
      }

      // Validate redirect — only allow relative paths starting with /
      const rawRedirect = searchParams.get("redirect") || "";
      const safeRedirect =
        rawRedirect.startsWith("/") && !rawRedirect.startsWith("//")
          ? rawRedirect
          : "/admin";

      router.push(safeRedirect);
    } catch (err: any) {
      const message = err?.response?.data?.message || "Invalid credentials.";
      setError(message);

      // Check if error indicates 2FA is required
      if (message.toLowerCase().includes("2fa") || message.toLowerCase().includes("two-factor")) {
        setRequires2FA(true);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full">
      {/* Header */}
      <div className="mb-8 text-center">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-900">
          <Shield className="h-8 w-8 text-white" />
        </div>
        <h1 className="text-3xl text-slate-900 tracking-tight mb-2" style={{ fontWeight: 900 }}>
          Admin Access
        </h1>
        <p className="text-base text-slate-600 mb-4">
          Restricted area — authorized personnel only
        </p>
      </div>

      {/* Security Warning */}
      <div className="mb-6 rounded-2xl border-2 border-amber-200 bg-amber-50 p-4">
        <div className="flex gap-3">
          <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm text-amber-900 mb-1" style={{ fontWeight: 700 }}>
              Security Notice
            </p>
            <p className="text-xs text-amber-700 leading-relaxed">
              All admin actions are logged and monitored. Unauthorized access attempts will be reported.
              2FA is mandatory for all admin accounts.
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleLogin} className="space-y-5">
        <div>
          <label className="mb-2 block text-sm text-slate-700" style={{ fontWeight: 600 }}>
            Admin Username or Email
          </label>
          <Input
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            placeholder="Enter admin credentials"
            required
            autoComplete="username"
            className="h-14 rounded-2xl border-2 border-slate-200 bg-white text-base focus:bg-white focus:border-slate-900 focus:ring-4 focus:ring-slate-900/10 transition-all"
          />
        </div>

        <div>
          <label className="mb-2 block text-sm text-slate-700" style={{ fontWeight: 600 }}>
            Password
          </label>
          <div className="relative">
            <Input
              type={showPass ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              required
              autoComplete="current-password"
              className="h-14 rounded-2xl border-2 border-slate-200 bg-white pr-14 text-base focus:bg-white focus:border-slate-900 focus:ring-4 focus:ring-slate-900/10 transition-all"
            />
            <button
              type="button"
              onClick={() => setShowPass((s) => !s)}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
            >
              {showPass ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {requires2FA && (
          <div>
            <label className="mb-2 block text-sm text-slate-700" style={{ fontWeight: 600 }}>
              <Lock className="inline h-4 w-4 mr-1" />
              2FA Code (Required)
            </label>
            <Input
              value={twoFactorCode}
              onChange={(e) => setTwoFactorCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              placeholder="000000"
              maxLength={6}
              className="h-14 rounded-2xl border-2 border-slate-200 bg-white text-center text-2xl tracking-[0.4em] font-mono focus:border-slate-900 focus:ring-4 focus:ring-slate-900/10 transition-all"
            />
            <p className="mt-2 text-xs text-slate-500">
              Enter the 6-digit code from your authenticator app
            </p>
          </div>
        )}

        {error && (
          <div className="rounded-2xl border-2 border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600 flex items-center gap-3">
            <span className="text-lg">⚠️</span>
            <span>{error}</span>
          </div>
        )}

        <Button
          type="submit"
          disabled={loading}
          className="w-full h-14 rounded-2xl text-base bg-slate-900 hover:bg-slate-800 text-white border-0 shadow-xl hover:shadow-2xl hover:scale-105 transition-all duration-300"
          style={{ fontWeight: 700 }}
        >
          {loading ? (
            <div className="flex items-center gap-2">
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              Authenticating...
            </div>
          ) : (
            <>
              <Shield className="h-5 w-5 mr-2" />
              Sign In to Admin Panel
            </>
          )}
        </Button>
      </form>

      <div className="mt-8 text-center">
        <p className="text-sm text-slate-500">
          Not an admin?{" "}
          <Link href="/login" className="text-slate-900 hover:underline font-semibold">
            User login
          </Link>
        </p>
      </div>

      {/* Security Footer */}
      <div className="mt-8 rounded-2xl border border-slate-200 bg-slate-50 p-4">
        <p className="text-xs text-slate-700 mb-2" style={{ fontWeight: 700 }}>
          Security Features
        </p>
        <ul className="space-y-1.5 text-xs text-slate-600">
          <li className="flex gap-2">
            <span className="text-slate-400">•</span>
            <span>2FA mandatory for all admin accounts</span>
          </li>
          <li className="flex gap-2">
            <span className="text-slate-400">•</span>
            <span>All login attempts are logged and monitored</span>
          </li>
          <li className="flex gap-2">
            <span className="text-slate-400">•</span>
            <span>Session expires after 8 hours of inactivity</span>
          </li>
          <li className="flex gap-2">
            <span className="text-slate-400">•</span>
            <span>IP address and device info tracked</span>
          </li>
        </ul>
      </div>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <main className="min-h-screen bg-slate-900 flex">
      {/* Left — Dark branding */}
      <div className="hidden lg:flex lg:w-[45%] flex-col justify-between bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-12 relative overflow-hidden">
        {/* Background pattern */}
        <div className="absolute inset-0 opacity-5">
          <div className="absolute top-20 left-20 h-64 w-64 rounded-full bg-white blur-3xl animate-pulse" style={{ animationDuration: "4s" }} />
          <div className="absolute bottom-20 right-10 h-48 w-48 rounded-full bg-white blur-2xl animate-pulse" style={{ animationDuration: "6s", animationDelay: "2s" }} />
        </div>

        {/* Grid pattern */}
        <div className="absolute inset-0 opacity-10" style={{
          backgroundImage: "linear-gradient(rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px)",
          backgroundSize: "50px 50px"
        }} />

        <div className="relative z-10">
          <Link href="/" className="flex items-center gap-3 group">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 backdrop-blur-sm border border-white/20 group-hover:bg-white/20 transition-all duration-300">
              <span className="text-2xl">🧠</span>
            </div>
            <div>
              <span className="text-xl text-white block" style={{ fontWeight: 900 }}>
                MindGuard AI
              </span>
              <span className="text-sm text-white/70">Admin Console</span>
            </div>
          </Link>
        </div>

        <div className="relative z-10 space-y-8">
          <div className="inline-flex items-center gap-3 rounded-2xl bg-white/10 px-5 py-3 text-sm text-white/90 backdrop-blur-sm border border-white/20">
            <Shield className="h-5 w-5" />
            <span style={{ fontWeight: 600 }}>Secure Admin Access</span>
          </div>

          <div>
            <h2 className="text-4xl text-white leading-tight mb-4" style={{ fontWeight: 900 }}>
              Admin Control<br />
              <span className="bg-gradient-to-r from-white to-white/80 bg-clip-text text-transparent">
                Center
              </span>
            </h2>
            <p className="text-lg text-white/80 leading-relaxed" style={{ fontWeight: 500 }}>
              Manage users, verify doctors, monitor platform health, and ensure compliance.
            </p>
          </div>

          <div className="space-y-4">
            {[
              { icon: "👥", text: "User Management", desc: "10,000+ active users" },
              { icon: "🩺", text: "Doctor Verification", desc: "RCI compliance checks" },
              { icon: "📊", text: "Analytics Dashboard", desc: "Real-time metrics" },
              { icon: "🔒", text: "Security Monitoring", desc: "Audit logs & alerts" },
            ].map((item, index) => (
              <div
                key={item.text}
                className="flex items-start gap-4 p-4 rounded-2xl bg-white/5 backdrop-blur-sm border border-white/10 hover:bg-white/10 transition-all duration-300"
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 backdrop-blur-sm shrink-0">
                  <span className="text-lg">{item.icon}</span>
                </div>
                <div>
                  <p className="text-sm text-white" style={{ fontWeight: 600 }}>
                    {item.text}
                  </p>
                  <p className="text-xs text-white/60 mt-1">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 flex items-center justify-between">
          <p className="text-xs text-white/40">© 2026 MindGuard AI · Admin Console</p>
          <div className="flex items-center gap-2">
            <div className="h-6 w-6 rounded-lg bg-white/10 backdrop-blur-sm border border-white/20 flex items-center justify-center">
              <Lock className="h-3 w-3 text-white/60" />
            </div>
            <span className="text-xs text-white/60">Secure Access</span>
          </div>
        </div>
      </div>

      {/* Right — Form */}
      <div className="flex flex-1 flex-col items-center justify-center px-6 py-12 bg-white">
        {/* Mobile logo */}
        <div className="mb-8 flex items-center gap-3 lg:hidden">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-900">
            <span className="text-2xl">🧠</span>
          </div>
          <div>
            <span className="text-xl text-slate-900 block" style={{ fontWeight: 900 }}>
              MindGuard AI
            </span>
            <span className="text-sm text-slate-500">Admin Console</span>
          </div>
        </div>

        {/* Form container */}
        <div className="w-full max-w-[420px] relative">
          <div className="relative bg-white rounded-3xl border-2 border-slate-200 p-8 shadow-xl">
            <Suspense
              fallback={
                <div className="space-y-4">
                  <div className="h-8 w-32 skeleton rounded-lg" />
                  <div className="h-12 skeleton rounded-xl" />
                  <div className="h-12 skeleton rounded-xl" />
                  <div className="h-12 skeleton rounded-xl" />
                </div>
              }
            >
              <AdminLoginForm />
            </Suspense>
          </div>

          {/* Trust indicators */}
          <div className="mt-6 flex items-center justify-center gap-6 text-xs text-slate-400">
            <div className="flex items-center gap-2">
              <div className="h-6 w-6 rounded-lg bg-slate-100 flex items-center justify-center">
                <Lock className="h-3 w-3 text-slate-600" />
              </div>
              <span>2FA Required</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-6 w-6 rounded-lg bg-slate-100 flex items-center justify-center">
                <Shield className="h-3 w-3 text-slate-600" />
              </div>
              <span>Audit Logged</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-6 w-6 rounded-lg bg-slate-100 flex items-center justify-center">
                <span className="text-xs">🔒</span>
              </div>
              <span>Encrypted</span>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
