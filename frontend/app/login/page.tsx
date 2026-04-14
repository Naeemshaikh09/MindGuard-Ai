"use client";

import { Suspense, useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { loginUser } from "@/lib/auth";
import { setToken, setStoredUser, setRefreshToken } from "@/lib/storage";
import api from "@/lib/api";

// Google SVG
const GoogleIcon = () => (
  <svg className="h-5 w-5" viewBox="0 0 24 24">
    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/>
    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
  </svg>
);

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [identifier, setIdentifier] = useState(""); // username or email
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<"password" | "otp">("password");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpLoading, setOtpLoading] = useState(false);
  const [devOTP, setDevOTP] = useState("");

  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

  useEffect(() => {
    if (!clientId) return;
    const s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client";
    s.async = true; s.defer = true;
    document.head.appendChild(s);
    return () => { document.head.removeChild(s); };
  }, [clientId]);

  const handleGoogleLogin = () => {
    if (!clientId || !(window as any).google) return;
    setGoogleLoading(true);
    (window as any).google.accounts.id.initialize({
      client_id: clientId,
      callback: async (response: any) => {
        try {
          const res = await api.post("/auth/google", { credential: response.credential });
          const { token, refreshToken, user } = res.data.data;
          setToken(token); if (refreshToken) setRefreshToken(refreshToken); setStoredUser(user);
          const ADMIN_ROLES = new Set(['admin', 'super_admin', 'verification_admin', 'support_admin', 'moderation_admin', 'finance_admin', 'developer_ops', 'developer']);
          // Validate redirect — only allow relative paths starting with /
          const rawRedirect = searchParams.get("redirect") || "";
          const safeRedirect = rawRedirect.startsWith("/") && !rawRedirect.startsWith("//") ? rawRedirect : "/dashboard";
          if (user?.role === "doctor") router.push("/doctor-dashboard");
          else if (ADMIN_ROLES.has(user?.role)) router.push("/admin");
          else router.push(safeRedirect);
        } catch (err: any) { setError(err?.response?.data?.message || "Google sign-in failed."); }
        finally { setGoogleLoading(false); }
      },
    });
    (window as any).google.accounts.id.prompt();
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault(); setError(""); setLoading(true);
    try {
      const res = await loginUser({ displayName: identifier, password });
      const role = res.data?.user?.role;
      const ADMIN_ROLES = new Set(['admin', 'super_admin', 'verification_admin', 'support_admin', 'moderation_admin', 'finance_admin', 'developer_ops', 'developer']);
      // Validate redirect — only allow relative paths starting with /
      const rawRedirect = searchParams.get("redirect") || "";
      const safeRedirect = rawRedirect.startsWith("/") && !rawRedirect.startsWith("//") ? rawRedirect : "/dashboard";
      if (role === "doctor") router.push("/doctor-dashboard");
      else if (ADMIN_ROLES.has(role)) router.push("/admin");
      else router.push(safeRedirect);
    } catch (err: any) { setError(err?.response?.data?.message || "Invalid credentials."); }
    finally { setLoading(false); }
  };

  const handleSendOTP = async () => {
    if (!phone.trim()) return;
    setOtpLoading(true); setError("");
    try {
      const res = await api.post("/auth/send-otp", { phone: phone.trim() });
      setOtpSent(true);
      // Only show devOTP in development — never in production
      if (res.data.devOTP && process.env.NODE_ENV !== "production") {
        setDevOTP(res.data.devOTP);
      }
    } catch (err: any) { setError(err?.response?.data?.message || "Failed to send OTP."); }
    finally { setOtpLoading(false); }
  };

  const handleVerifyOTP = async () => {
    if (!otp.trim()) return;
    setLoading(true); setError("");
    try {
      const res = await api.post("/auth/verify-otp", { phone: phone.trim(), otp: otp.trim() });
      const { token, refreshToken: rt, user } = res.data.data;
      setToken(token); if (rt) setRefreshToken(rt); setStoredUser(user);
      // Validate redirect — only allow relative paths starting with /
      const rawRedirect = searchParams.get("redirect") || "";
      const safeRedirect = rawRedirect.startsWith("/") && !rawRedirect.startsWith("//") ? rawRedirect : "/dashboard";
      router.push(res.data.data.isNew ? "/onboarding" : safeRedirect);
    } catch (err: any) { setError(err?.response?.data?.message || "Invalid OTP."); }
    finally { setLoading(false); }
  };

  return (
    <div className="w-full max-w-[400px]">
      {/* Header */}
      <div className="mb-7">
        <h1 className="text-[28px] text-slate-900 tracking-tight" style={{ fontWeight: 800 }}>Log in</h1>
        <p className="mt-1 text-sm text-slate-500">
          New user?{" "}
          <Link href="/onboarding" className="text-primary hover:underline" style={{ fontWeight: 600 }}>
            Register Now
          </Link>
        </p>
      </div>

      {/* Google */}
      {clientId && (
        <button onClick={handleGoogleLogin} disabled={googleLoading}
          className="flex w-full items-center justify-center gap-3 h-12 rounded-xl border border-slate-200 bg-white text-sm text-slate-700 hover:bg-slate-50 active:bg-slate-100 transition-all shadow-xs disabled:opacity-60 mb-5"
          style={{ fontWeight: 600 }}>
          <GoogleIcon />
          {googleLoading ? "Signing in..." : "Continue with Google"}
        </button>
      )}

      {/* Divider */}
      <div className="flex items-center gap-3 mb-5">
        <div className="h-px flex-1 bg-slate-200" />
        <span className="text-xs text-slate-400">or</span>
        <div className="h-px flex-1 bg-slate-200" />
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-5 rounded-xl bg-slate-100 p-1">
        {(["password", "otp"] as const).map(t => (
          <button key={t} onClick={() => { setTab(t); setError(""); setOtpSent(false); setDevOTP(""); }}
            className={`flex-1 rounded-lg py-2 text-xs transition-all ${tab === t ? "bg-white shadow-xs text-slate-900" : "text-slate-500 hover:text-slate-700"}`}
            style={{ fontWeight: tab === t ? 700 : 500 }}>
            {t === "password" ? "Username / Email" : "Phone OTP"}
          </button>
        ))}
      </div>

      {tab === "password" ? (
        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm text-slate-700" style={{ fontWeight: 600 }}>Username or Email</label>
            <Input value={identifier} onChange={e => setIdentifier(e.target.value)}
              placeholder="Username or Email" required autoComplete="username"
              className="h-12 rounded-xl border-slate-200 bg-white text-sm focus:bg-white focus:border-primary transition-colors" />
          </div>
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-sm text-slate-700" style={{ fontWeight: 600 }}>Password</label>
              <Link href="/forgot-password" className="text-sm text-primary hover:underline" style={{ fontWeight: 500 }}>
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <Input type={showPass ? "text" : "password"} value={password}
                onChange={e => setPassword(e.target.value)} placeholder="Enter password" required
                autoComplete="current-password"
                className="h-12 rounded-xl border-slate-200 bg-white pr-11 text-sm focus:bg-white focus:border-primary transition-colors" />
              <button type="button" onClick={() => setShowPass(s => !s)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                {showPass ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
              </button>
            </div>
          </div>

          {error && <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-600">{error}</p>}

          <Button type="submit" disabled={loading}
            className="w-full h-12 rounded-xl text-sm gradient-brand border-0 shadow-brand hover:opacity-90 transition-opacity"
            style={{ fontWeight: 700 }}>
            {loading ? "Signing in..." : "Sign In"}
          </Button>
        </form>
      ) : (
        <div className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm text-slate-700" style={{ fontWeight: 600 }}>Phone Number</label>
            <Input value={phone} onChange={e => setPhone(e.target.value)}
              placeholder="+91 98765 43210" disabled={otpSent}
              className="h-12 rounded-xl border-slate-200 bg-white text-sm focus:border-primary" />
          </div>
          {devOTP && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
              <p className="text-xs text-amber-700" style={{ fontWeight: 600 }}>Dev OTP (no Twilio configured):</p>
              <p className="text-2xl text-amber-900 tracking-[0.3em] mt-1" style={{ fontWeight: 900 }}>{devOTP}</p>
            </div>
          )}
          {otpSent && (
            <div>
              <label className="mb-1.5 block text-sm text-slate-700" style={{ fontWeight: 600 }}>Enter 6-digit OTP</label>
              <Input value={otp} onChange={e => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="• • • • • •" maxLength={6}
                className="h-12 rounded-xl border-slate-200 bg-white text-center text-2xl tracking-[0.4em] font-mono focus:border-primary"
                onKeyDown={e => { if (e.key === "Enter") handleVerifyOTP(); }} />
            </div>
          )}
          {error && <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-600">{error}</p>}
          {!otpSent ? (
            <Button onClick={handleSendOTP} disabled={otpLoading || !phone.trim()}
              className="w-full h-12 rounded-xl text-sm gradient-brand border-0 shadow-brand hover:opacity-90" style={{ fontWeight: 700 }}>
              {otpLoading ? "Sending..." : "Send OTP"}
            </Button>
          ) : (
            <div className="space-y-2">
              <Button onClick={handleVerifyOTP} disabled={loading || otp.length !== 6}
                className="w-full h-12 rounded-xl text-sm gradient-brand border-0 shadow-brand hover:opacity-90" style={{ fontWeight: 700 }}>
                {loading ? "Verifying..." : "Verify & Sign In"}
              </Button>
              <button onClick={() => { setOtpSent(false); setOtp(""); setDevOTP(""); setError(""); }}
                className="w-full text-xs text-slate-400 hover:text-slate-600 py-1">
                ← Change number
              </button>
            </div>
          )}
        </div>
      )}

      <p className="mt-6 text-center text-xs text-slate-400">
        By signing in, you agree to our{" "}
        <Link href="/profile" className="underline hover:text-slate-600">Privacy Policy</Link>
        {" & "}
        <Link href="/profile" className="underline hover:text-slate-600">Terms</Link>.
      </p>
      <div className="mt-4 flex items-center justify-center gap-4 text-[10px] text-slate-400">
        <span className="flex items-center gap-1">🔒 AES-256 Encrypted</span>
        <span className="flex items-center gap-1">🛡️ DPDP Act 2023</span>
        <span className="flex items-center gap-1">👤 Anonymous</span>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <main className="min-h-screen bg-white flex">
      {/* Left — branding */}
      <div className="hidden lg:flex lg:w-[45%] flex-col justify-between bg-gradient-to-br from-[#6c63ff] via-[#7c3aed] to-[#4f46e5] p-12 relative overflow-hidden">
        {/* Background pattern */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-20 left-20 h-64 w-64 rounded-full bg-white blur-3xl" />
          <div className="absolute bottom-20 right-10 h-48 w-48 rounded-full bg-white blur-2xl" />
        </div>
        <div className="relative">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/20 backdrop-blur-sm">
              <span className="text-lg">🧠</span>
            </div>
            <span className="text-base text-white" style={{ fontWeight: 800 }}>MindGuard AI</span>
          </Link>
        </div>
        <div className="relative space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-2 text-xs text-white/90 backdrop-blur-sm">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            India's Mental Wellness Platform
          </div>
          <h2 className="text-3xl text-white leading-snug" style={{ fontWeight: 800 }}>
            Your mental health<br />journey starts here.
          </h2>
          <div className="space-y-3">
            {[
              "AI support in Hindi, Marathi & English",
              "Verified therapists across India",
              "100% anonymous & DPDP compliant",
              "PHQ-9 & GAD-7 mental health screening",
            ].map(item => (
              <div key={item} className="flex items-center gap-2.5 text-sm text-white/80">
                <div className="h-1.5 w-1.5 rounded-full bg-emerald-400 shrink-0" />
                {item}
              </div>
            ))}
          </div>
        </div>
        <p className="relative text-xs text-white/40">© 2026 MindGuard AI · DPDP Act 2023 Compliant</p>
      </div>

      {/* Right — form */}
      <div className="flex flex-1 flex-col items-center justify-center px-6 py-12">
        {/* Mobile logo */}
        <div className="mb-8 flex items-center gap-2 lg:hidden">
          <span className="text-2xl">🧠</span>
          <span className="text-base text-slate-900" style={{ fontWeight: 800 }}>MindGuard AI</span>
        </div>
        <Suspense fallback={<div className="h-80 w-96 skeleton rounded-2xl" />}>
          <LoginForm />
        </Suspense>
      </div>
    </main>
  );
}
