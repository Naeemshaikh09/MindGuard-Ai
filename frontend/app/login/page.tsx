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
    <div className="w-full">
      {/* Header - enhanced */}
      <div className="mb-8 text-center">
        <h1 className="text-3xl text-slate-900 tracking-tight mb-2" style={{ fontWeight: 900 }}>
          Welcome back
        </h1>
        <p className="text-base text-slate-600 mb-4">
          Sign in to continue your wellness journey
        </p>
        <p className="text-sm text-slate-500">
          New to MindGuard?{" "}
          <Link href="/onboarding" className="text-primary hover:underline font-semibold">
            Create account
          </Link>
        </p>
      </div>

      {/* Google - enhanced */}
      {clientId && (
        <button onClick={handleGoogleLogin} disabled={googleLoading}
          className="group flex w-full items-center justify-center gap-3 h-14 rounded-2xl border-2 border-slate-200 bg-white text-sm text-slate-700 hover:bg-slate-50 hover:border-slate-300 active:bg-slate-100 transition-all shadow-sm disabled:opacity-60 mb-6"
          style={{ fontWeight: 600 }}>
          <GoogleIcon />
          <span>{googleLoading ? "Signing in..." : "Continue with Google"}</span>
          {!googleLoading && (
            <div className="ml-auto opacity-0 group-hover:opacity-100 transition-opacity">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </div>
          )}
        </button>
      )}

      {/* Divider - enhanced */}
      <div className="flex items-center gap-4 mb-6">
        <div className="h-px flex-1 bg-gradient-to-r from-transparent via-slate-300 to-transparent" />
        <span className="text-sm text-slate-400 bg-white px-3" style={{ fontWeight: 500 }}>or continue with</span>
        <div className="h-px flex-1 bg-gradient-to-r from-transparent via-slate-300 to-transparent" />
      </div>

      {/* Tabs - enhanced */}
      <div className="flex gap-1 mb-6 rounded-2xl bg-slate-100 p-1.5">
        {(["password", "otp"] as const).map(t => (
          <button key={t} onClick={() => { setTab(t); setError(""); setOtpSent(false); setDevOTP(""); }}
            className={`flex-1 rounded-xl py-3 text-sm transition-all duration-300 ${
              tab === t 
                ? "bg-white shadow-md text-slate-900 scale-105" 
                : "text-slate-500 hover:text-slate-700 hover:bg-slate-50"
            }`}
            style={{ fontWeight: tab === t ? 700 : 500 }}>
            {t === "password" ? "Email / Username" : "Phone OTP"}
          </button>
        ))}
      </div>

      {tab === "password" ? (
        <form onSubmit={handleLogin} className="space-y-5">
          <div>
            <label className="mb-2 block text-sm text-slate-700" style={{ fontWeight: 600 }}>
              Username or Email
            </label>
            <Input value={identifier} onChange={e => setIdentifier(e.target.value)}
              placeholder="Enter your username or email" required autoComplete="username"
              className="h-14 rounded-2xl border-2 border-slate-200 bg-white text-base focus:bg-white focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all" />
          </div>
          <div>
            <div className="mb-2 flex items-center justify-between">
              <label className="text-sm text-slate-700" style={{ fontWeight: 600 }}>Password</label>
              <Link href="/forgot-password" className="text-sm text-primary hover:underline transition-colors" style={{ fontWeight: 500 }}>
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <Input type={showPass ? "text" : "password"} value={password}
                onChange={e => setPassword(e.target.value)} placeholder="Enter your password" required
                autoComplete="current-password"
                className="h-14 rounded-2xl border-2 border-slate-200 bg-white pr-14 text-base focus:bg-white focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all" />
              <button type="button" onClick={() => setShowPass(s => !s)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors">
                {showPass ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
              </button>
            </div>
          </div>

          {error && (
            <div className="rounded-2xl border-2 border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600 flex items-center gap-3">
              <span className="text-lg">⚠️</span>
              <span>{error}</span>
            </div>
          )}

          <Button type="submit" disabled={loading}
            className="w-full h-14 rounded-2xl text-base gradient-brand border-0 shadow-brand hover:shadow-xl hover:scale-105 transition-all duration-300"
            style={{ fontWeight: 700 }}>
            {loading ? (
              <div className="flex items-center gap-2">
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Signing in...
              </div>
            ) : (
              "Sign In"
            )}
          </Button>
        </form>
      ) : (
        <div className="space-y-5">
          <div>
            <label className="mb-2 block text-sm text-slate-700" style={{ fontWeight: 600 }}>
              Phone Number
            </label>
            <Input value={phone} onChange={e => setPhone(e.target.value)}
              placeholder="+91 98765 43210" disabled={otpSent}
              className="h-14 rounded-2xl border-2 border-slate-200 bg-white text-base focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all disabled:bg-slate-50" />
          </div>
          
          {devOTP && (
            <div className="rounded-2xl border-2 border-amber-200 bg-amber-50 p-4">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-lg">🔧</span>
                <p className="text-sm text-amber-700" style={{ fontWeight: 600 }}>Development OTP</p>
              </div>
              <p className="text-3xl text-amber-900 tracking-[0.3em] font-mono" style={{ fontWeight: 900 }}>{devOTP}</p>
              <p className="text-xs text-amber-600 mt-1">Use this OTP since Twilio is not configured</p>
            </div>
          )}
          
          {otpSent && (
            <div>
              <label className="mb-2 block text-sm text-slate-700" style={{ fontWeight: 600 }}>
                Enter 6-digit OTP
              </label>
              <Input value={otp} onChange={e => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="• • • • • •" maxLength={6}
                className="h-14 rounded-2xl border-2 border-slate-200 bg-white text-center text-3xl tracking-[0.4em] font-mono focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all"
                onKeyDown={e => { if (e.key === "Enter") handleVerifyOTP(); }} />
            </div>
          )}
          
          {error && (
            <div className="rounded-2xl border-2 border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600 flex items-center gap-3">
              <span className="text-lg">⚠️</span>
              <span>{error}</span>
            </div>
          )}
          
          {!otpSent ? (
            <Button onClick={handleSendOTP} disabled={otpLoading || !phone.trim()}
              className="w-full h-14 rounded-2xl text-base gradient-brand border-0 shadow-brand hover:shadow-xl hover:scale-105 transition-all duration-300" 
              style={{ fontWeight: 700 }}>
              {otpLoading ? (
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Sending OTP...
                </div>
              ) : (
                "Send OTP"
              )}
            </Button>
          ) : (
            <div className="space-y-3">
              <Button onClick={handleVerifyOTP} disabled={loading || otp.length !== 6}
                className="w-full h-14 rounded-2xl text-base gradient-brand border-0 shadow-brand hover:shadow-xl hover:scale-105 transition-all duration-300" 
                style={{ fontWeight: 700 }}>
                {loading ? (
                  <div className="flex items-center gap-2">
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Verifying...
                  </div>
                ) : (
                  "Verify & Sign In"
                )}
              </Button>
              <button onClick={() => { setOtpSent(false); setOtp(""); setDevOTP(""); setError(""); }}
                className="w-full text-sm text-slate-500 hover:text-slate-700 py-2 transition-colors">
                ← Change phone number
              </button>
            </div>
          )}
        </div>
      )}

      <div className="mt-8 text-center">
        <p className="text-sm text-slate-500">
          By signing in, you agree to our{" "}
          <Link href="/profile" className="text-primary hover:underline font-semibold">Privacy Policy</Link>
          {" and "}
          <Link href="/profile" className="text-primary hover:underline font-semibold">Terms of Service</Link>
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <main className="min-h-screen bg-white flex">
      {/* Left — branding with enhanced design */}
      <div className="hidden lg:flex lg:w-[45%] flex-col justify-between bg-gradient-to-br from-[#6c63ff] via-[#7c3aed] to-[#4f46e5] p-12 relative overflow-hidden">
        {/* Enhanced background pattern */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-20 left-20 h-64 w-64 rounded-full bg-white blur-3xl animate-pulse" style={{ animationDuration: '4s' }} />
          <div className="absolute bottom-20 right-10 h-48 w-48 rounded-full bg-white blur-2xl animate-pulse" style={{ animationDuration: '6s', animationDelay: '2s' }} />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-32 w-32 rounded-full bg-white blur-xl animate-pulse" style={{ animationDuration: '8s', animationDelay: '1s' }} />
        </div>
        
        {/* Floating elements */}
        <div className="absolute top-32 right-20 w-16 h-16 rounded-2xl bg-white/10 backdrop-blur-sm border border-white/20 flex items-center justify-center animate-float">
          <span className="text-2xl">🔒</span>
        </div>
        <div className="absolute bottom-32 left-20 w-12 h-12 rounded-xl bg-white/10 backdrop-blur-sm border border-white/20 flex items-center justify-center animate-float" style={{ animationDelay: '2s' }}>
          <span className="text-lg">🛡️</span>
        </div>
        
        <div className="relative z-10">
          <Link href="/" className="flex items-center gap-3 group">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-sm border border-white/30 group-hover:bg-white/30 transition-all duration-300">
              <span className="text-2xl">🧠</span>
            </div>
            <div>
              <span className="text-xl text-white block" style={{ fontWeight: 900 }}>MindGuard AI</span>
              <span className="text-sm text-white/70">Mental Wellness Platform</span>
            </div>
          </Link>
        </div>
        
        <div className="relative z-10 space-y-8">
          <div className="inline-flex items-center gap-3 rounded-2xl bg-white/15 px-5 py-3 text-sm text-white/90 backdrop-blur-sm border border-white/20">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" style={{ animationDelay: '0.5s' }} />
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" style={{ animationDelay: '1s' }} />
            </div>
            <span style={{ fontWeight: 600 }}>India's #1 Mental Wellness Platform</span>
          </div>
          
          <div>
            <h2 className="text-4xl text-white leading-tight mb-4" style={{ fontWeight: 900 }}>
              Your mental health<br />
              <span className="bg-gradient-to-r from-white to-white/80 bg-clip-text text-transparent">
                journey starts here
              </span>
            </h2>
            <p className="text-lg text-white/80 leading-relaxed" style={{ fontWeight: 500 }}>
              Join thousands of Indians who found support, healing, and hope with MindGuard.
            </p>
          </div>
          
          <div className="space-y-4">
            {[
              { icon: "🤖", text: "AI support in Hindi, Marathi & English", desc: "24/7 multilingual assistance" },
              { icon: "🩺", text: "Verified therapists across India", desc: "RCI-registered professionals" },
              { icon: "🔒", text: "100% anonymous & DPDP compliant", desc: "Bank-grade security" },
              { icon: "🧠", text: "PHQ-9 & GAD-7 mental health screening", desc: "Clinical-grade assessments" },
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
                  <p className="text-sm text-white" style={{ fontWeight: 600 }}>{item.text}</p>
                  <p className="text-xs text-white/60 mt-1">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
          
          {/* Trust indicators */}
          <div className="flex items-center gap-6 pt-4 border-t border-white/20">
            <div className="flex items-center gap-2 text-xs text-white/70">
              <span className="text-sm">🏆</span>
              <span>10,000+ Users</span>
            </div>
            <div className="flex items-center gap-2 text-xs text-white/70">
              <span className="text-sm">⭐</span>
              <span>4.8/5 Rating</span>
            </div>
            <div className="flex items-center gap-2 text-xs text-white/70">
              <span className="text-sm">🛡️</span>
              <span>DPDP 2023</span>
            </div>
          </div>
        </div>
        
        <div className="relative z-10 flex items-center justify-between">
          <p className="text-xs text-white/40">© 2026 MindGuard AI · DPDP Act 2023 Compliant</p>
          <div className="flex items-center gap-2">
            <div className="h-6 w-6 rounded-lg bg-white/10 backdrop-blur-sm border border-white/20 flex items-center justify-center">
              <span className="text-xs">🇮🇳</span>
            </div>
            <span className="text-xs text-white/60">Made in India</span>
          </div>
        </div>
      </div>

      {/* Right — form with enhanced design */}
      <div className="flex flex-1 flex-col items-center justify-center px-6 py-12 bg-gradient-to-br from-slate-50 via-white to-purple-50/20">
        {/* Mobile logo - enhanced */}
        <div className="mb-8 flex items-center gap-3 lg:hidden">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/10 to-purple-500/10 border border-primary/20">
            <span className="text-2xl">🧠</span>
          </div>
          <div>
            <span className="text-xl text-slate-900 block" style={{ fontWeight: 900 }}>MindGuard AI</span>
            <span className="text-sm text-slate-500">Mental Wellness Platform</span>
          </div>
        </div>
        
        {/* Form container with enhanced styling */}
        <div className="w-full max-w-[420px] relative">
          {/* Background decoration */}
          <div className="absolute -top-20 -right-20 w-40 h-40 bg-gradient-to-br from-purple-100/40 to-blue-100/40 rounded-full blur-3xl" />
          <div className="absolute -bottom-20 -left-20 w-32 h-32 bg-gradient-to-br from-violet-100/40 to-pink-100/40 rounded-full blur-2xl" />
          
          <div className="relative bg-white/80 backdrop-blur-sm rounded-3xl border-2 border-slate-200/60 p-8 shadow-xl">
            <Suspense fallback={
              <div className="space-y-4">
                <div className="h-8 w-32 skeleton rounded-lg" />
                <div className="h-12 skeleton rounded-xl" />
                <div className="h-12 skeleton rounded-xl" />
                <div className="h-12 skeleton rounded-xl" />
              </div>
            }>
              <LoginForm />
            </Suspense>
          </div>
          
          {/* Trust indicators below form */}
          <div className="mt-6 flex items-center justify-center gap-6 text-xs text-slate-400">
            <div className="flex items-center gap-2">
              <div className="h-6 w-6 rounded-lg bg-emerald-100 flex items-center justify-center">
                <span className="text-xs">🔒</span>
              </div>
              <span>AES-256 Encrypted</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-6 w-6 rounded-lg bg-blue-100 flex items-center justify-center">
                <span className="text-xs">🛡️</span>
              </div>
              <span>DPDP Act 2023</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-6 w-6 rounded-lg bg-purple-100 flex items-center justify-center">
                <span className="text-xs">👤</span>
              </div>
              <span>Anonymous</span>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
