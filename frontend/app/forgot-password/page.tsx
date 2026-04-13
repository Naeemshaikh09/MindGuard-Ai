"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ArrowRight, CheckCircle2, Eye, EyeOff } from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import PageContainer from "@/components/layout/PageContainer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import api from "@/lib/api";

type Step = "request" | "verify" | "done";

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("request");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [devOTP, setDevOTP] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleRequest = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(""); setLoading(true);
    try {
      const res = await api.post("/auth/forgot-password", { displayName, email });
      if (res.data.devOTP) setDevOTP(res.data.devOTP);
      setStep("verify");
    } catch (err: any) {
      setError(err?.response?.data?.message || "Something went wrong.");
    } finally { setLoading(false); }
  };

  const handleReset = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) { setError("Passwords do not match."); return; }
    setError(""); setLoading(true);
    try {
      await api.post("/auth/reset-password", { displayName, otp, newPassword });
      setStep("done");
    } catch (err: any) {
      setError(err?.response?.data?.message || "Invalid or expired OTP.");
    } finally { setLoading(false); }
  };

  return (
    <main className="min-h-screen bg-slate-50/50">
      <Navbar />
      <section className="flex min-h-[calc(100vh-64px)] items-center py-10">
        <PageContainer>
          <div className="mx-auto w-full max-w-sm">
            <Link href="/login" className="mb-6 inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-700 transition-colors" style={{ fontWeight: 500 }}>
              <ArrowLeft className="h-3.5 w-3.5" /> Back to login
            </Link>

            <div className="card p-8">
              {step === "request" && (
                <>
                  <h1 className="mb-1 text-xl text-slate-900" style={{ fontWeight: 800 }}>Reset password</h1>
                  <p className="mb-6 text-sm text-slate-500">Enter your email to receive a reset OTP.</p>
                  <form onSubmit={handleRequest} className="space-y-4">
                    <div>
                      <label className="mb-1.5 block text-xs text-slate-700" style={{ fontWeight: 600 }}>Email address</label>
                      <Input required type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" className="h-10 rounded-lg border-slate-200 bg-slate-50 text-sm focus:bg-white" />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs text-slate-700" style={{ fontWeight: 600 }}>Display name <span className="text-slate-400 font-normal">(optional)</span></label>
                      <Input value={displayName} onChange={e => setDisplayName(e.target.value)} placeholder="your_anonymous_name" className="h-10 rounded-lg border-slate-200 bg-slate-50 text-sm focus:bg-white" />
                    </div>
                    {error && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-600" style={{ fontWeight: 500 }}>{error}</p>}
                    <Button type="submit" disabled={loading} className="w-full h-10 rounded-lg text-sm gradient-brand border-0 shadow-brand hover:opacity-90 gap-2" style={{ fontWeight: 700 }}>
                      {loading ? "Sending..." : "Send OTP"} {!loading && <ArrowRight className="h-4 w-4" />}
                    </Button>
                  </form>
                </>
              )}

              {step === "verify" && (
                <>
                  <h1 className="mb-1 text-xl text-slate-900" style={{ fontWeight: 800 }}>Enter OTP</h1>
                  <p className="mb-4 text-sm text-slate-500">Check your email at <strong>{email}</strong></p>
                  {devOTP && process.env.NODE_ENV !== "production" && (
                    <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-3">
                      <p className="text-xs text-amber-700" style={{ fontWeight: 600 }}>Dev Mode — Email not configured</p>
                      <p className="mt-1 text-lg text-amber-900 tracking-widest" style={{ fontWeight: 900 }}>{devOTP}</p>
                    </div>
                  )}
                  <form onSubmit={handleReset} className="space-y-4">
                    <div>
                      <label className="mb-1.5 block text-xs text-slate-700" style={{ fontWeight: 600 }}>6-digit OTP</label>
                      <Input required value={otp} onChange={e => setOtp(e.target.value)} placeholder="123456" maxLength={6} className="h-10 rounded-lg border-slate-200 bg-slate-50 text-center text-lg tracking-widest focus:bg-white" style={{ fontWeight: 800 }} />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs text-slate-700" style={{ fontWeight: 600 }}>New password</label>
                      <div className="relative">
                        <Input required type={showPass ? "text" : "password"} value={newPassword} onChange={e => setNewPassword(e.target.value)} placeholder="Min 6 characters" className="h-10 rounded-lg border-slate-200 bg-slate-50 pr-10 text-sm focus:bg-white" />
                        <button type="button" onClick={() => setShowPass(s => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
                          {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs text-slate-700" style={{ fontWeight: 600 }}>Confirm password</label>
                      <Input required type="password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} placeholder="Repeat password" className="h-10 rounded-lg border-slate-200 bg-slate-50 text-sm focus:bg-white" />
                    </div>
                    {error && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-600" style={{ fontWeight: 500 }}>{error}</p>}
                    <div className="flex gap-3">
                      <Button type="button" variant="outline" onClick={() => setStep("request")} className="h-10 flex-1 rounded-lg text-xs border-slate-200" style={{ fontWeight: 600 }}>Back</Button>
                      <Button type="submit" disabled={loading} className="h-10 flex-1 rounded-lg text-xs gradient-brand border-0 shadow-brand hover:opacity-90" style={{ fontWeight: 700 }}>
                        {loading ? "Resetting..." : "Reset Password"}
                      </Button>
                    </div>
                  </form>
                </>
              )}

              {step === "done" && (
                <div className="text-center py-4">
                  <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50">
                    <CheckCircle2 className="h-7 w-7 text-emerald-500" />
                  </div>
                  <h2 className="mb-2 text-xl text-slate-900" style={{ fontWeight: 800 }}>Password reset!</h2>
                  <p className="mb-6 text-sm text-slate-500">You can now sign in with your new password.</p>
                  <Button onClick={() => router.push("/login")} className="w-full h-10 rounded-lg text-sm gradient-brand border-0 shadow-brand hover:opacity-90" style={{ fontWeight: 700 }}>
                    Go to Login
                  </Button>
                </div>
              )}
            </div>
          </div>
        </PageContainer>
      </section>
    </main>
  );
}
