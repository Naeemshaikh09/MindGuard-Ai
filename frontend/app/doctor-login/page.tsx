"use client";

import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Eye, EyeOff, ArrowRight, Stethoscope, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import api from "@/lib/api";
import { setToken, setStoredUser, setRefreshToken } from "@/lib/storage";
import { toast } from "@/lib/toast";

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

  // Pre-fill from URL params (set by doctor registration done state)
  const [tab, setTab] = useState<"login" | "setup">(
    searchParams.get("tab") === "setup" ? "setup" : "login"
  );
  const [email, setEmail] = useState(searchParams.get("email") || "");
  const [password, setPassword] = useState("");
  const [doctorId, setDoctorId] = useState(searchParams.get("doctorId") || "");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [needsSetup, setNeedsSetup] = useState(!!searchParams.get("doctorId"));
  // 2FA challenge state
  const [needs2FA, setNeeds2FA] = useState(false);
  const [totpToken, setTotpToken] = useState("");
  const [pendingToken, setPendingToken] = useState("");
  const [pendingUser, setPendingUser] = useState<any>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.post("/doctor-auth/login", { email, password });
      const { token, refreshToken, user } = res.data.data;

      // If 2FA is enabled, show challenge before completing login
      if (res.data.data.requires2FA) {
        setPendingToken(token);
        setPendingUser(user);
        setNeeds2FA(true);
        setLoading(false);
        return;
      }

      setToken(token);
      if (refreshToken) setRefreshToken(refreshToken);
      setStoredUser(user);
      toast.success(`Welcome back, ${user.doctorName || "Doctor"}!`);
      router.push("/doctor-dashboard");
    } catch (err: any) {
      const data = err?.response?.data;
      if (data?.needsSetup) {
        setNeedsSetup(true);
        setDoctorId(data.doctorId);
        setTab("setup");
        toast.info("Please set up your login password first.");
      } else {
        toast.error(data?.message || "Invalid email or password.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handle2FAVerify = async () => {
    if (!totpToken.trim() || totpToken.length !== 6) return;
    setLoading(true);
    try {
      // Verify 2FA by calling the verify endpoint with the token in header
      await api.post("/2fa/verify-login", { token: totpToken }, {
        headers: { Authorization: `Bearer ${pendingToken}` },
      });
      setToken(pendingToken);
      setStoredUser(pendingUser);
      toast.success(`Welcome back, ${pendingUser?.doctorName || "Doctor"}!`);
      router.push("/doctor-dashboard");
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "Invalid 2FA code.");
    } finally { setLoading(false); }
  };

  const handleSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) { toast.error("Password must be at least 6 characters."); return; }
    setLoading(true);
    try {
      const res = await api.post("/doctor-auth/setup-password", { doctorId, email, password });
      const { token, refreshToken, user } = res.data.data;
      setToken(token);
      if (refreshToken) setRefreshToken(refreshToken);
      setStoredUser(user);
      toast.success("Password set! Welcome to your dashboard.");
      router.push("/doctor-dashboard");
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Setup failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen">
      {/* Left panel */}
      <div className="hidden lg:flex lg:w-1/2 flex-col justify-between bg-slate-900 p-12">
        <Link href="/" className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl gradient-brand">
            <Stethoscope className="h-4 w-4 text-white" />
          </div>
          <span className="text-sm text-white" style={{ fontWeight: 700 }}>MindGuard Care — Doctors</span>
        </Link>

        <div>
          <h2 className="text-2xl text-white mb-6" style={{ fontWeight: 300 }}>
            &ldquo;Help more patients. Earn more. Work on your terms.&rdquo;
          </h2>
          <div className="space-y-3">
            {[
              "Verified badge builds patient trust",
              "AI-generated SOAP notes after every session",
              "Earnings dashboard + monthly payouts",
              "10,000 min/month free video calling",
              "Session summaries sent to patients automatically",
            ].map(item => (
              <div key={item} className="flex items-center gap-2.5 text-sm text-slate-400">
                <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                {item}
              </div>
            ))}
          </div>
        </div>

        <p className="text-xs text-slate-600">© 2026 MindGuard Care. DPDP Act 2023 Compliant.</p>
      </div>

      {/* Right panel */}
      <div className="flex flex-1 flex-col items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex items-center gap-2 lg:hidden">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl gradient-brand">
              <Stethoscope className="h-4 w-4 text-white" />
            </div>
            <span className="text-sm text-slate-900" style={{ fontWeight: 700 }}>MindGuard Care</span>
          </div>

          {/* 2FA Challenge */}
          {needs2FA ? (
            <div className="space-y-5">
              <div>
                <h1 className="text-2xl text-slate-900 mb-1" style={{ fontWeight: 800 }}>Two-Factor Auth</h1>
                <p className="text-sm text-slate-500">Enter the 6-digit code from your authenticator app.</p>
              </div>
              <div>
                <label className="mb-1.5 block text-xs text-slate-700" style={{ fontWeight: 600 }}>Authenticator Code</label>
                <Input
                  value={totpToken}
                  onChange={e => setTotpToken(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  placeholder="000000"
                  maxLength={6}
                  autoFocus
                  className="h-12 rounded-lg border-slate-200 bg-slate-50 text-center text-2xl tracking-widest font-mono"
                  onKeyDown={e => { if (e.key === "Enter") handle2FAVerify(); }}
                />
              </div>
              <Button onClick={handle2FAVerify} disabled={loading || totpToken.length !== 6}
                className="w-full h-10 rounded-lg text-sm gradient-brand border-0 shadow-brand hover:opacity-90" style={{ fontWeight: 700 }}>
                {loading ? "Verifying..." : "Verify & Sign In"}
              </Button>
              <button onClick={() => { setNeeds2FA(false); setTotpToken(""); }}
                className="w-full text-xs text-slate-400 hover:text-slate-600 transition-colors">
                ← Back to login
              </button>
            </div>
          ) : (
          <>
          {/* Tabs */}
          <div className="mb-6 flex gap-2">
            {(["login", "setup"] as const).map(t => (
              <button key={t} onClick={() => setTab(t)}
                className={`flex-1 rounded-xl py-2 text-sm transition-all ${tab === t ? "gradient-brand text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}
                style={{ fontWeight: tab === t ? 700 : 500 }}>
                {t === "login" ? "Doctor Login" : "Set Up Password"}
              </button>
            ))}
          </div>

          {tab === "login" ? (
            <>
              <div className="mb-6">
                <h1 className="text-2xl text-slate-900 mb-1" style={{ fontWeight: 800 }}>Welcome back, Doctor</h1>
                <p className="text-sm text-slate-500">Sign in with your registered email</p>
              </div>

              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs text-slate-700" style={{ fontWeight: 600 }}>Registered Email</label>
                  <Input type="email" value={email} onChange={e => setEmail(e.target.value)}
                    placeholder="doctor@example.com" required
                    className="h-10 rounded-lg border-slate-200 bg-slate-50 text-sm focus:bg-white" />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs text-slate-700" style={{ fontWeight: 600 }}>Password</label>
                  <div className="relative">
                    <Input type={showPass ? "text" : "password"} value={password} onChange={e => setPassword(e.target.value)}
                      placeholder="••••••••" required
                      className="h-10 rounded-lg border-slate-200 bg-slate-50 pr-10 text-sm focus:bg-white" />
                    <button type="button" onClick={() => setShowPass(s => !s)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                      {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
                <Button type="submit" disabled={loading} className="w-full h-10 rounded-lg text-sm gradient-brand border-0 shadow-brand hover:opacity-90" style={{ fontWeight: 700 }}>
                  {loading ? "Signing in..." : "Sign In"} {!loading && <ArrowRight className="ml-2 h-4 w-4" />}
                </Button>
              </form>

              <p className="mt-4 text-center text-xs text-slate-500">
                First time?{" "}
                <button onClick={() => setTab("setup")} className="text-primary hover:underline" style={{ fontWeight: 600 }}>
                  Set up your password
                </button>
              </p>
            </>
          ) : (
            <>
              <div className="mb-6">
                <h1 className="text-2xl text-slate-900 mb-1" style={{ fontWeight: 800 }}>Set Up Login</h1>
                <p className="text-sm text-slate-500">First time? Enter your registered email and create a password.</p>
              </div>

              <form onSubmit={handleSetup} className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs text-slate-700" style={{ fontWeight: 600 }}>Registered Email</label>
                  <Input type="email" value={email} onChange={e => setEmail(e.target.value)}
                    placeholder="doctor@example.com" required
                    className="h-10 rounded-lg border-slate-200 bg-slate-50 text-sm focus:bg-white" />
                </div>
                {needsSetup && (
                  <div>
                    <label className="mb-1.5 block text-xs text-slate-700" style={{ fontWeight: 600 }}>Doctor ID</label>
                    <Input value={doctorId} onChange={e => setDoctorId(e.target.value)}
                      placeholder="Auto-filled from login attempt"
                      className="h-10 rounded-lg border-slate-200 bg-slate-50 text-sm focus:bg-white" />
                  </div>
                )}
                <div>
                  <label className="mb-1.5 block text-xs text-slate-700" style={{ fontWeight: 600 }}>Create Password</label>
                  <div className="relative">
                    <Input type={showPass ? "text" : "password"} value={password} onChange={e => setPassword(e.target.value)}
                      placeholder="Min 6 characters" required
                      className="h-10 rounded-lg border-slate-200 bg-slate-50 pr-10 text-sm focus:bg-white" />
                    <button type="button" onClick={() => setShowPass(s => !s)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                      {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
                <Button type="submit" disabled={loading} className="w-full h-10 rounded-lg text-sm gradient-brand border-0 shadow-brand hover:opacity-90" style={{ fontWeight: 700 }}>
                  {loading ? "Setting up..." : "Set Password & Login"} {!loading && <ArrowRight className="ml-2 h-4 w-4" />}
                </Button>
              </form>
            </>
          )}

          <div className="mt-6 text-center">
            <Link href="/doctors/register" className="text-xs text-slate-400 hover:text-primary transition-colors">
              Not registered yet? Register as a therapist →
            </Link>
          </div>
          </>
          )}
        </div>
      </div>
    </main>
  );
}
