"use client";

import { Suspense, useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Eye, EyeOff, Brain, Shield, Users, Star, CheckCircle, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { loginUser } from "@/lib/auth";
import { setToken, setStoredUser, setRefreshToken } from "@/lib/storage";
import api from "@/lib/api";

const GoogleIcon = () => (
  <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/>
    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
  </svg>
);

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [identifier, setIdentifier] = useState("");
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
          const ADMIN_ROLES = new Set(["admin","super_admin","verification_admin","support_admin","moderation_admin","finance_admin","developer_ops","developer"]);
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
      const ADMIN_ROLES = new Set(["admin","super_admin","verification_admin","support_admin","moderation_admin","finance_admin","developer_ops","developer"]);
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
      if (res.data.devOTP && process.env.NODE_ENV !== "production") setDevOTP(res.data.devOTP);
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
      const rawRedirect = searchParams.get("redirect") || "";
      const safeRedirect = rawRedirect.startsWith("/") && !rawRedirect.startsWith("//") ? rawRedirect : "/dashboard";
      router.push(res.data.data.isNew ? "/onboarding" : safeRedirect);
    } catch (err: any) { setError(err?.response?.data?.message || "Invalid OTP."); }
    finally { setLoading(false); }
  };

  return (
    <div className="w-full">
      <div className="mb-7">
        <h1 className="text-[1.6rem] font-semibold text-[#0F172A] tracking-tight leading-tight">
          Sign in to MindGuard
        </h1>
        <p className="mt-1.5 text-sm text-[#64748B]">
          New here?{" "}
          <Link href="/onboarding" className="text-[#6c63ff] hover:text-[#5a4de8] font-medium transition-colors">
            Create a free account
          </Link>
        </p>
      </div>

      {clientId && (
        <button
          onClick={handleGoogleLogin}
          disabled={googleLoading}
          className="flex w-full items-center justify-center gap-2.5 h-11 rounded-lg border border-[#E2E8F0] bg-white text-sm text-[#0F172A] font-medium hover:bg-[#F8FAFC] transition-colors disabled:opacity-60 mb-5 shadow-[0_1px_2px_rgba(0,0,0,0.05)]"
        >
          <GoogleIcon />
          {googleLoading ? "Signing in..." : "Continue with Google"}
        </button>
      )}

      <div className="flex items-center gap-3 mb-5">
        <div className="h-px flex-1 bg-[#E2E8F0]" />
        <span className="text-xs text-[#94A3B8] font-medium">or</span>
        <div className="h-px flex-1 bg-[#E2E8F0]" />
      </div>

      {/* Tab switcher */}
      <div className="flex gap-0.5 mb-5 rounded-lg bg-[#F1F5F9] p-1">
        {(["password", "otp"] as const).map(t => (
          <button
            key={t}
            onClick={() => { setTab(t); setError(""); setOtpSent(false); setDevOTP(""); }}
            className={`flex-1 rounded-md py-2 text-xs font-medium transition-all ${
              tab === t ? "bg-white shadow-sm text-[#0F172A]" : "text-[#64748B] hover:text-[#0F172A]"
            }`}
          >
            {t === "password" ? "Password" : "Phone OTP"}
          </button>
        ))}
      </div>

      {tab === "password" ? (
        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-[#0F172A] mb-1.5">
              Username or Email
            </label>
            <Input
              value={identifier}
              onChange={e => setIdentifier(e.target.value)}
              placeholder="Enter your username or email"
              required
              autoComplete="username"
              className="h-11 rounded-lg border-[#E2E8F0] bg-white text-sm focus-visible:ring-1 focus-visible:ring-[#6c63ff] focus-visible:border-[#6c63ff] transition-colors"
            />
          </div>
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-sm font-medium text-[#0F172A]">Password</label>
              <Link href="/forgot-password" className="text-xs text-[#6c63ff] hover:text-[#5a4de8] font-medium transition-colors">
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <Input
                type={showPass ? "text" : "password"}
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="Enter your password"
                required
                autoComplete="current-password"
                className="h-11 rounded-lg border-[#E2E8F0] bg-white pr-10 text-sm focus-visible:ring-1 focus-visible:ring-[#6c63ff] focus-visible:border-[#6c63ff] transition-colors"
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

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-600">
              {error}
            </div>
          )}

          <Button
            type="submit"
            disabled={loading}
            className="w-full h-11 rounded-lg text-sm font-semibold bg-[#6c63ff] hover:bg-[#5a4de8] text-white border-0 transition-colors shadow-[0_1px_3px_rgba(108,99,255,0.3)]"
          >
            {loading ? (
              <span className="flex items-center gap-2">
                <span className="h-4 w-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                Signing in...
              </span>
            ) : "Sign In"}
          </Button>
        </form>
      ) : (
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-[#0F172A] mb-1.5">Phone Number</label>
            <Input
              value={phone}
              onChange={e => setPhone(e.target.value)}
              placeholder="+91 98765 43210"
              disabled={otpSent}
              className="h-11 rounded-lg border-[#E2E8F0] bg-white text-sm focus-visible:ring-1 focus-visible:ring-[#6c63ff] focus-visible:border-[#6c63ff] disabled:bg-[#F8FAFC] transition-colors"
            />
          </div>

          {devOTP && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5">
              <p className="text-xs font-semibold text-amber-700 mb-1">Dev Mode OTP</p>
              <p className="text-xl font-mono font-bold text-amber-900 tracking-widest">{devOTP}</p>
            </div>
          )}

          {otpSent && (
            <div>
              <label className="block text-sm font-medium text-[#0F172A] mb-1.5">6-digit OTP</label>
              <Input
                value={otp}
                onChange={e => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="000000"
                maxLength={6}
                className="h-11 rounded-lg border-[#E2E8F0] bg-white text-center text-xl font-mono tracking-[0.4em] focus-visible:ring-1 focus-visible:ring-[#6c63ff] focus-visible:border-[#6c63ff]"
                onKeyDown={e => { if (e.key === "Enter") handleVerifyOTP(); }}
              />
            </div>
          )}

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-600">{error}</div>
          )}

          {!otpSent ? (
            <Button
              onClick={handleSendOTP}
              disabled={otpLoading || !phone.trim()}
              className="w-full h-11 rounded-lg text-sm font-semibold bg-[#6c63ff] hover:bg-[#5a4de8] text-white border-0 transition-colors"
            >
              {otpLoading ? (
                <span className="flex items-center gap-2">
                  <span className="h-4 w-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                  Sending...
                </span>
              ) : "Send OTP"}
            </Button>
          ) : (
            <div className="space-y-2">
              <Button
                onClick={handleVerifyOTP}
                disabled={loading || otp.length !== 6}
                className="w-full h-11 rounded-lg text-sm font-semibold bg-[#6c63ff] hover:bg-[#5a4de8] text-white border-0 transition-colors"
              >
                {loading ? (
                  <span className="flex items-center gap-2">
                    <span className="h-4 w-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                    Verifying...
                  </span>
                ) : "Verify & Sign In"}
              </Button>
              <button
                onClick={() => { setOtpSent(false); setOtp(""); setDevOTP(""); setError(""); }}
                className="w-full text-xs text-[#64748B] hover:text-[#0F172A] py-1.5 transition-colors"
              >
                Change phone number
              </button>
            </div>
          )}
        </div>
      )}

      <p className="mt-6 text-xs text-[#94A3B8] text-center leading-relaxed">
        By signing in, you agree to our{" "}
        <Link href="/privacy-policy" className="underline underline-offset-2 hover:text-[#475569] transition-colors">Privacy Policy</Link>
        {" "}and{" "}
        <Link href="/terms" className="underline underline-offset-2 hover:text-[#475569] transition-colors">Terms of Service</Link>
      </p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <main className="min-h-screen flex bg-white">
      {/* ── Left panel ── */}
      <div className="hidden lg:flex lg:w-[42%] xl:w-[40%] flex-col justify-between bg-[#0F172A] px-10 py-12 xl:px-14 relative overflow-hidden">
        {/* Subtle dot grid */}
        <div
          className="absolute inset-0 opacity-[0.035]"
          style={{
            backgroundImage: "radial-gradient(circle, rgba(255,255,255,0.8) 1px, transparent 0)",
            backgroundSize: "24px 24px",
          }}
        />
        {/* Brand accent glow */}
        <div className="absolute -top-32 -left-32 w-96 h-96 bg-[#6c63ff]/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-72 h-72 bg-[#6c63ff]/6 rounded-full blur-3xl pointer-events-none" />

        {/* Logo */}
        <div className="relative z-10">
          <Link href="/" className="inline-flex items-center gap-3 group">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#6c63ff]">
              <Brain className="h-5 w-5 text-white" />
            </div>
            <div>
              <span className="block text-[15px] font-semibold text-white leading-none">MindGuard AI</span>
              <span className="block text-[11px] text-[#475569] mt-0.5">Mental Wellness Platform</span>
            </div>
          </Link>
        </div>

        {/* Main content */}
        <div className="relative z-10 space-y-8">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 mb-5">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              <span className="text-[11px] text-[#94A3B8] font-medium tracking-wide">India's trusted mental wellness platform</span>
            </div>
            <h2 className="text-[1.85rem] xl:text-[2rem] font-semibold text-white leading-[1.25] tracking-tight">
              Your mental health<br />
              journey, supported<br />
              <span className="text-[#a78bfa]">every step.</span>
            </h2>
            <p className="mt-4 text-[13px] text-[#64748B] leading-relaxed max-w-[280px]">
              AI-powered support in Hindi, Marathi and English. Verified therapists. Complete anonymity.
            </p>
          </div>

          {/* Trust signals */}
          <div className="space-y-2.5">
            {[
              { icon: Shield, text: "100% anonymous — no real name needed" },
              { icon: Users, text: "50+ RCI-verified therapists across India" },
              { icon: Star, text: "PHQ-9 and GAD-7 clinical assessments" },
              { icon: CheckCircle, text: "DPDP Act 2023 compliant and encrypted" },
            ].map(({ icon: Icon, text }) => (
              <div key={text} className="flex items-center gap-3">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/5 border border-white/[0.07]">
                  <Icon className="h-3.5 w-3.5 text-[#64748B]" />
                </div>
                <span className="text-[13px] text-[#64748B]">{text}</span>
              </div>
            ))}
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-4 pt-5 border-t border-white/[0.07]">
            {[
              { value: "10K+", label: "Users" },
              { value: "4.8★", label: "Rating" },
              { value: "50+", label: "Therapists" },
            ].map(s => (
              <div key={s.label}>
                <p className="text-lg font-semibold text-white">{s.value}</p>
                <p className="text-[11px] text-[#475569] mt-0.5">{s.label}</p>
              </div>
            ))}
          </div>
        </div>

        <p className="relative z-10 text-[11px] text-[#334155]">
          Made in India &nbsp;&#127470;&#127475;&nbsp; · &nbsp;© 2026 MindGuard AI · DPDP Act 2023
        </p>
      </div>

      {/* ── Right panel ── */}
      <div className="flex flex-1 flex-col items-center justify-center px-5 py-10 sm:px-8 bg-white">
        {/* Mobile logo */}
        <div className="mb-8 flex items-center gap-2.5 lg:hidden">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#6c63ff]">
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
            <LoginForm />
          </Suspense>
        </div>

        {/* Footer links */}
        <div className="mt-8 flex items-center gap-4 text-xs text-[#94A3B8]">
          <Link href="/doctor-login" className="hover:text-[#475569] transition-colors">Doctor login</Link>
          <span className="text-[#CBD5E1]">·</span>
          <Link href="/admin-login" className="hover:text-[#475569] transition-colors">Admin</Link>
        </div>
      </div>
    </main>
  );
}
