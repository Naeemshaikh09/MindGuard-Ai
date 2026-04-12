"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Eye, EyeOff, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import api from "@/lib/api";
import { setToken, setStoredUser, setRefreshToken } from "@/lib/storage";
import { toast } from "@/lib/toast";

const GoogleIcon = () => (
  <svg className="h-5 w-5" viewBox="0 0 24 24">
    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/>
    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
  </svg>
);

export default function DoctorLoginPage() {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div>}>
      <DoctorLoginContent />
    </Suspense>
  );
}

function DoctorLoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [tab, setTab] = useState<"login" | "setup">(
    searchParams.get("tab") === "setup" ? "setup" : "login"
  );
  const [email, setEmail] = useState(searchParams.get("email") || "");
  const [password, setPassword] = useState("");
  const [doctorId, setDoctorId] = useState(searchParams.get("doctorId") || "");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [needs2FA, setNeeds2FA] = useState(false);
  const [totpToken, setTotpToken] = useState("");
  const [pendingToken, setPendingToken] = useState("");
  const [pendingUser, setPendingUser] = useState<any>(null);
  const [error, setError] = useState("");

  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

  useEffect(() => {
    if (!clientId) return;
    const s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client"; s.async = true; s.defer = true;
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
          toast.success(`Welcome, ${user.displayName}!`);
          router.push("/dashboard");
        } catch (err: any) { setError(err?.response?.data?.message || "Google sign-in failed."); }
        finally { setGoogleLoading(false); }
      },
    });
    (window as any).google.accounts.id.prompt();
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault(); setError(""); setLoading(true);
    try {
      const res = await api.post("/doctor-auth/login", { email, password });
      const { token, refreshToken, user } = res.data.data;
      if (res.data.data.requires2FA) {
        setPendingToken(token); setPendingUser(user); setNeeds2FA(true);
        setLoading(false); return;
      }
      setToken(token); if (refreshToken) setRefreshToken(refreshToken); setStoredUser(user);
      toast.success(`Welcome back, ${user.doctorName || "Doctor"}!`);
      router.push("/doctor-dashboard");
    } catch (err: any) {
      const data = err?.response?.data;
      if (data?.needsSetup) {
        setDoctorId(data.doctorId); setTab("setup");
        toast.info("Please set up your login password first.");
      } else { setError(data?.message || "Invalid email or password."); }
    } finally { setLoading(false); }
  };

  const handle2FAVerify = async () => {
    if (!totpToken.trim() || totpToken.length !== 6) return;
    setLoading(true);
    try {
      await api.post("/2fa/verify-login", { token: totpToken }, { headers: { Authorization: `Bearer ${pendingToken}` } });
      setToken(pendingToken); setStoredUser(pendingUser);
      toast.success(`Welcome back, ${pendingUser?.doctorName || "Doctor"}!`);
      router.push("/doctor-dashboard");
    } catch (e: any) { setError(e?.response?.data?.message || "Invalid 2FA code."); }
    finally { setLoading(false); }
  };

  const handleSetup = async (e: React.FormEvent) => {
    e.preventDefault(); setError("");
    if (password.length < 6) { setError("Password must be at least 6 characters."); return; }
    setLoading(true);
    try {
      const res = await api.post("/doctor-auth/setup-password", { doctorId, email, password });
      const { token, refreshToken, user } = res.data.data;
      setToken(token); if (refreshToken) setRefreshToken(refreshToken); setStoredUser(user);
      toast.success("Password set! Welcome to your dashboard.");
      router.push("/doctor-dashboard");
    } catch (err: any) { setError(err?.response?.data?.message || "Setup failed."); }
    finally { setLoading(false); }
  };

  return (
    <main className="min-h-screen bg-white flex">
      {/* Left panel */}
      <div className="hidden lg:flex lg:w-[45%] flex-col justify-between bg-gradient-to-br from-[#1e293b] via-[#0f172a] to-[#6c63ff]/30 p-12 relative overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-20 left-20 h-64 w-64 rounded-full bg-primary blur-3xl" />
          <div className="absolute bottom-20 right-10 h-48 w-48 rounded-full bg-primary blur-2xl" />
        </div>
        <div className="relative">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/20">
              <span className="text-lg">🩺</span>
            </div>
            <span className="text-base text-white" style={{ fontWeight: 800 }}>MindGuard Care</span>
          </Link>
        </div>
        <div className="relative space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-xs text-white/80">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            For Mental Health Professionals
          </div>
          <h2 className="text-3xl text-white leading-snug" style={{ fontWeight: 800 }}>
            Your practice,<br />powered by AI.
          </h2>
          <div className="space-y-3">
            {[
              "AI-generated SOAP notes after every session",
              "Patient intake summaries before sessions",
              "Earnings dashboard + monthly payouts",
              "Verified badge builds patient trust",
              "10,000 min/month free video calling",
            ].map(item => (
              <div key={item} className="flex items-center gap-2.5 text-sm text-white/70">
                <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                {item}
              </div>
            ))}
          </div>
          <div className="rounded-2xl bg-white/10 p-4 backdrop-blur-sm">
            <p className="text-xs text-white/60 mb-1">All doctor accounts undergo</p>
            <p className="text-sm text-white" style={{ fontWeight: 700 }}>Mandatory identity & credential verification before activation.</p>
          </div>
        </div>
        <p className="relative text-xs text-white/30">© 2026 MindGuard Care · DPDP Act 2023 Compliant</p>
      </div>

      {/* Right panel */}
      <div className="flex flex-1 flex-col items-center justify-center px-6 py-12">
        {/* Mobile logo */}
        <div className="mb-8 flex items-center gap-2 lg:hidden">
          <span className="text-2xl">🩺</span>
          <span className="text-base text-slate-900" style={{ fontWeight: 800 }}>MindGuard Care</span>
        </div>

        <div className="w-full max-w-[400px]">
          {/* 2FA Challenge */}
          {needs2FA ? (
            <div className="space-y-5">
              <div>
                <h1 className="text-[26px] text-slate-900 tracking-tight" style={{ fontWeight: 800 }}>Two-Factor Auth</h1>
                <p className="mt-1 text-sm text-slate-500">Enter the 6-digit code from your authenticator app.</p>
              </div>
              <Input value={totpToken} onChange={e => setTotpToken(e.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="• • • • • •" maxLength={6} autoFocus
                data-testid="2fa-totp-input"
                className="h-14 rounded-xl border-slate-200 bg-white text-center text-3xl tracking-[0.4em] font-mono focus:border-primary"
                onKeyDown={e => { if (e.key === "Enter") handle2FAVerify(); }} />
              {error && <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-600">{error}</p>}
              <Button onClick={handle2FAVerify} disabled={loading || totpToken.length !== 6}
                data-testid="2fa-verify-btn"
                className="w-full h-12 rounded-xl text-sm gradient-brand border-0 shadow-brand hover:opacity-90" style={{ fontWeight: 700 }}>
                {loading ? "Verifying..." : "Verify & Sign In"}
              </Button>
              <button onClick={() => { setNeeds2FA(false); setTotpToken(""); }}
                data-testid="2fa-back-btn"
                className="w-full text-xs text-slate-400 hover:text-slate-600 py-1">← Back to login</button>
            </div>
          ) : (
            <>
              {/* Header */}
              <div className="mb-7">
                <h1 className="text-[28px] text-slate-900 tracking-tight" style={{ fontWeight: 800 }}>
                  {tab === "login" ? "Doctor Sign In" : "Set Up Password"}
                </h1>
                <p className="mt-1 text-sm text-slate-500">
                  {tab === "login" ? (
                    <>Not registered?{" "}
                      <Link href="/doctors/register" className="text-primary hover:underline" style={{ fontWeight: 600 }}>Register as Therapist</Link>
                    </>
                  ) : (
                    <>Already set up?{" "}
                      <button onClick={() => setTab("login")} className="text-primary hover:underline" style={{ fontWeight: 600 }}>Sign in</button>
                    </>
                  )}
                </p>
              </div>

              {/* Tabs */}
              <div className="flex gap-1 mb-6 rounded-xl bg-slate-100 p-1">
                {(["login", "setup"] as const).map(t => (
                  <button key={t} onClick={() => { setTab(t); setError(""); }}
                    className={`flex-1 rounded-lg py-2 text-xs transition-all ${tab === t ? "bg-white shadow-xs text-slate-900" : "text-slate-500 hover:text-slate-700"}`}
                    style={{ fontWeight: tab === t ? 700 : 500 }}>
                    {t === "login" ? "Sign In" : "First Time Setup"}
                  </button>
                ))}
              </div>

              {/* Google */}
              {clientId && tab === "login" && (
                <>
                  <button onClick={handleGoogleLogin} disabled={googleLoading}
                    className="flex w-full items-center justify-center gap-3 h-12 rounded-xl border border-slate-200 bg-white text-sm text-slate-700 hover:bg-slate-50 transition-all shadow-xs disabled:opacity-60 mb-5"
                    style={{ fontWeight: 600 }}>
                    <GoogleIcon />
                    {googleLoading ? "Signing in..." : "Continue with Google"}
                  </button>
                  <div className="flex items-center gap-3 mb-5">
                    <div className="h-px flex-1 bg-slate-200" />
                    <span className="text-xs text-slate-400">or sign in with email</span>
                    <div className="h-px flex-1 bg-slate-200" />
                  </div>
                </>
              )}

              {/* Login form */}
              {tab === "login" && (
                <form onSubmit={handleLogin} className="space-y-4">
                  <div>
                    <label className="mb-1.5 block text-sm text-slate-700" style={{ fontWeight: 600 }}>Registered Email</label>
                    <Input type="email" value={email} onChange={e => setEmail(e.target.value)}
                      placeholder="doctor@example.com" required autoComplete="email"
                      className="h-12 rounded-xl border-slate-200 bg-white text-sm focus:border-primary" />
                  </div>
                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <label className="text-sm text-slate-700" style={{ fontWeight: 600 }}>Password</label>
                      <Link href="/forgot-password" className="text-sm text-primary hover:underline" style={{ fontWeight: 500 }}>Forgot?</Link>
                    </div>
                    <div className="relative">
                      <Input type={showPass ? "text" : "password"} value={password}
                        onChange={e => setPassword(e.target.value)} placeholder="Enter password" required
                        className="h-12 rounded-xl border-slate-200 bg-white pr-11 text-sm focus:border-primary" />
                      <button type="button" onClick={() => setShowPass(s => !s)}
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                        {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                  {error && <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-600">{error}</p>}
                  <Button type="submit" disabled={loading}
                    className="w-full h-12 rounded-xl text-sm gradient-brand border-0 shadow-brand hover:opacity-90" style={{ fontWeight: 700 }}>
                    {loading ? "Signing in..." : "Sign In"}
                  </Button>
                </form>
              )}

              {/* Setup form */}
              {tab === "setup" && (
                <form onSubmit={handleSetup} className="space-y-4">
                  <div>
                    <label className="mb-1.5 block text-sm text-slate-700" style={{ fontWeight: 600 }}>Registered Email</label>
                    <Input type="email" value={email} onChange={e => setEmail(e.target.value)}
                      placeholder="doctor@example.com" required
                      className="h-12 rounded-xl border-slate-200 bg-white text-sm focus:border-primary" />
                  </div>
                  {doctorId && (
                    <div>
                      <label className="mb-1.5 block text-sm text-slate-700" style={{ fontWeight: 600 }}>Doctor ID</label>
                      <Input value={doctorId} onChange={e => setDoctorId(e.target.value)}
                        placeholder="Auto-filled from registration"
                        className="h-12 rounded-xl border-slate-200 bg-white text-sm focus:border-primary" />
                    </div>
                  )}
                  <div>
                    <label className="mb-1.5 block text-sm text-slate-700" style={{ fontWeight: 600 }}>Create Password</label>
                    <div className="relative">
                      <Input type={showPass ? "text" : "password"} value={password}
                        onChange={e => setPassword(e.target.value)} placeholder="Min 6 characters" required
                        className="h-12 rounded-xl border-slate-200 bg-white pr-11 text-sm focus:border-primary" />
                      <button type="button" onClick={() => setShowPass(s => !s)}
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                        {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                  {error && <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-600">{error}</p>}
                  <Button type="submit" disabled={loading}
                    className="w-full h-12 rounded-xl text-sm gradient-brand border-0 shadow-brand hover:opacity-90" style={{ fontWeight: 700 }}>
                    {loading ? "Setting up..." : "Set Password & Sign In"}
                  </Button>
                </form>
              )}

              <p className="mt-6 text-center text-xs text-slate-400">
                By signing in, you agree to our{" "}
                <Link href="/settings" className="underline hover:text-slate-600">Privacy Policy</Link>.
              </p>

              {/* Demo doctor note */}
              {tab === "login" && (
                <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50 p-3 text-center">
                  <p className="text-[10px] text-slate-400 mb-1" style={{ fontWeight: 600 }}>Demo Account</p>
                  <p className="text-[10px] text-slate-500">demo.doctor@mindguard.care · Demo@1234</p>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </main>
  );
}
