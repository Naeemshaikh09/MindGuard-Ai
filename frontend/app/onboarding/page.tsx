"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Eye, EyeOff, CheckCircle2, XCircle, ShieldCheck, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { registerUser } from "@/lib/auth";
import { setToken, setStoredUser, setRefreshToken } from "@/lib/storage";
import api from "@/lib/api";

const AVATARS = ["🦋", "🌟", "🌈", "🎭", "🌻", "🐬", "🦉", "🌙", "🔥", "💎"];
const STORAGE_KEY = "onboarding_step";

function getPasswordStrength(pw: string) {
  if (!pw) return { score: 0, label: "", color: "" };
  let score = 0;
  if (pw.length >= 6) score++;
  if (pw.length >= 10) score++;
  if (/[A-Z]/.test(pw)) score++;
  if (/[0-9]/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  if (score <= 1) return { score, label: "Weak", color: "bg-red-400" };
  if (score <= 2) return { score, label: "Fair", color: "bg-amber-400" };
  if (score <= 3) return { score, label: "Good", color: "bg-blue-400" };
  return { score, label: "Strong", color: "bg-emerald-400" };
}

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [mounted, setMounted] = useState(false);

  // Form state
  const [avatar, setAvatar] = useState("🦋");
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [email, setEmail] = useState("");
  const [ageGroup, setAgeGroup] = useState("18-24");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState("");

  const strength = getPasswordStrength(password);
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get("reset") === "1") {
      localStorage.removeItem(STORAGE_KEY);
    } else {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const n = parseInt(saved, 10);
        if (n >= 1 && n <= 2) setStep(n);
      }
    }
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!clientId) return;
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    document.head.appendChild(script);
    return () => { document.head.removeChild(script); };
  }, [clientId]);

  const handleGoogleSignup = () => {
    if (!clientId || !(window as any).google) return;
    setGoogleLoading(true);
    (window as any).google.accounts.id.initialize({
      client_id: clientId,
      callback: async (response: any) => {
        try {
          const res = await api.post("/auth/google", { credential: response.credential });
          const { token, refreshToken, user } = res.data.data;
          setToken(token);
          if (refreshToken) setRefreshToken(refreshToken);
          setStoredUser(user);
          localStorage.removeItem(STORAGE_KEY);
          router.push("/dashboard");
        } catch (err: any) {
          setError(err?.response?.data?.message || "Google sign-in failed.");
        } finally {
          setGoogleLoading(false);
        }
      },
    });
    (window as any).google.accounts.id.prompt();
  };

  const goTo = (n: number) => {
    setStep(n);
    localStorage.setItem(STORAGE_KEY, String(n));
  };

  const handleSubmit = async () => {
    if (password.length < 6) { setError("Password must be at least 6 characters."); return; }
    setLoading(true);
    setError("");
    try {
      await registerUser({
        displayName: displayName.trim() || `user_${Date.now().toString().slice(-6)}`,
        avatar, ageGroup, gender: "prefer_not_to_say", password,
        email: email.trim() || undefined,
      });
      localStorage.removeItem(STORAGE_KEY);
      router.push("/dashboard");
    } catch (err: any) {
      setError(err?.response?.data?.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (!mounted) return null;

  return (
    <main className="flex min-h-screen">
      {/* Left panel — visible on desktop */}
      <div className="hidden lg:flex lg:w-2/5 flex-col justify-between bg-gradient-to-br from-slate-900 via-slate-800 to-primary/20 p-12">
        <Link href="/" className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl gradient-brand">
            <ShieldCheck className="h-4 w-4 text-white" />
          </div>
          <span className="text-sm text-white" style={{ fontWeight: 700 }}>MindGuard AI</span>
        </Link>

        <div className="space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-white/70">
            <Sparkles className="h-3.5 w-3.5" />
            India's Mental Wellness Platform
          </div>
          <h2 className="text-3xl text-white leading-tight" style={{ fontWeight: 800 }}>
            Start your wellness journey in 60 seconds
          </h2>
          <div className="space-y-3">
            {[
              "100% anonymous — no real name needed",
              "AI support in Hindi, Marathi, English & more",
              "PHQ-9 & GAD-7 mental health screening",
              "Connect with verified Indian therapists",
              "DPDP Act 2023 compliant & secure",
            ].map(item => (
              <div key={item} className="flex items-center gap-2.5 text-sm text-slate-300">
                <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                {item}
              </div>
            ))}
          </div>
        </div>

        <p className="text-xs text-slate-600">© 2026 MindGuard AI</p>
      </div>

      {/* Right panel — signup form */}
      <div className="flex flex-1 flex-col items-center justify-center px-6 py-12">
        <div className="w-full max-w-md">
          {/* Mobile logo */}
          <div className="mb-8 flex items-center gap-2 lg:hidden">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl gradient-brand">
              <ShieldCheck className="h-4 w-4 text-white" />
            </div>
            <span className="text-sm text-slate-900" style={{ fontWeight: 700 }}>MindGuard AI</span>
          </div>

          {/* Progress */}
          <div className="mb-6">
            <div className="flex items-center gap-2 mb-2">
              <div className={`h-1.5 flex-1 rounded-full transition-all ${step >= 1 ? "bg-primary" : "bg-slate-200"}`} />
              <div className={`h-1.5 flex-1 rounded-full transition-all ${step >= 2 ? "bg-primary" : "bg-slate-200"}`} />
            </div>
            <p className="text-xs text-slate-400">Step {step} of 2 — {step === 1 ? "Choose your identity" : "Set your password"}</p>
          </div>

          {/* STEP 1: Avatar + Name */}
          {step === 1 && (
            <div className="space-y-5">
              <div>
                <h1 className="text-2xl text-slate-900" style={{ fontWeight: 800 }}>Create your account</h1>
                <p className="mt-1 text-sm text-slate-500">Anonymous by default. No real name needed.</p>
              </div>

              <div>
                <label className="mb-2 block text-xs text-slate-700" style={{ fontWeight: 600 }}>Pick an avatar</label>
                <div className="flex flex-wrap gap-2">
                  {AVATARS.map(a => (
                    <button key={a} type="button" onClick={() => setAvatar(a)}
                      className={`flex h-11 w-11 items-center justify-center rounded-xl border-2 text-xl transition-all ${
                        avatar === a ? "border-primary bg-primary/5 shadow-sm scale-110" : "border-slate-200 bg-white hover:border-slate-300"
                      }`}>
                      {a}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs text-slate-700" style={{ fontWeight: 600 }}>
                  Display name <span className="text-slate-400">(optional)</span>
                </label>
                <Input value={displayName} onChange={e => setDisplayName(e.target.value)}
                  placeholder="e.g. calm_butterfly or leave blank"
                  className="h-11 rounded-xl border-slate-200 bg-slate-50 text-sm focus:bg-white" />
              </div>

              <div>
                <label className="mb-1.5 block text-xs text-slate-700" style={{ fontWeight: 600 }}>
                  Email <span className="text-slate-400">(optional — for booking confirmations)</span>
                </label>
                <Input type="email" value={email} onChange={e => setEmail(e.target.value)}
                  placeholder="your@email.com"
                  className="h-11 rounded-xl border-slate-200 bg-slate-50 text-sm focus:bg-white" />
              </div>

              <div>
                <label className="mb-1.5 block text-xs text-slate-700" style={{ fontWeight: 600 }}>Age group</label>
                <select value={ageGroup} onChange={e => setAgeGroup(e.target.value)}
                  className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:border-primary focus:bg-white">
                  <option value="under18">Under 18</option>
                  <option value="18-24">18–24</option>
                  <option value="25-34">25–34</option>
                  <option value="35-44">35–44</option>
                  <option value="45+">45+</option>
                </select>
              </div>

              <Button onClick={() => goTo(2)} data-testid="begin-journey-btn" className="w-full h-12 rounded-xl text-sm gradient-brand border-0 shadow-brand hover:opacity-90 gap-2" style={{ fontWeight: 700 }}>
                Continue <ArrowRight className="h-4 w-4" />
              </Button>

              {clientId && (
                <>
                  <div className="flex items-center gap-3">
                    <div className="h-px flex-1 bg-slate-200" />
                    <span className="text-xs text-slate-400">or sign up instantly</span>
                    <div className="h-px flex-1 bg-slate-200" />
                  </div>
                  <button
                    type="button"
                    onClick={handleGoogleSignup}
                    disabled={googleLoading}
                    className="flex w-full items-center justify-center gap-3 h-12 rounded-xl border border-slate-200 bg-white text-sm text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-60"
                    style={{ fontWeight: 600 }}
                  >
                    <svg className="h-4 w-4" viewBox="0 0 24 24">
                      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/>
                      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                    </svg>
                    {googleLoading ? "Signing up..." : "Continue with Google"}
                  </button>
                </>
              )}

              <p className="text-center text-xs text-slate-500">
                Already have an account?{" "}
                <Link href="/login" className="text-primary hover:underline" style={{ fontWeight: 600 }}>Sign in</Link>
              </p>
            </div>
          )}

          {/* STEP 2: Password */}
          {step === 2 && (
            <div className="space-y-5">
              <div>
                <h1 className="text-2xl text-slate-900" style={{ fontWeight: 800 }}>Set your password</h1>
                <p className="mt-1 text-sm text-slate-500">Almost done! Create a secure password.</p>
              </div>

              {/* Preview */}
              <div className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50 px-4 py-3">
                <span className="text-2xl">{avatar}</span>
                <div>
                  <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>{displayName || "Anonymous"}</p>
                  <p className="text-xs text-slate-400">{ageGroup} · Your profile</p>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs text-slate-700" style={{ fontWeight: 600 }}>Password *</label>
                <div className="relative">
                  <Input type={showPass ? "text" : "password"} value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="Min 6 characters" required
                    className="h-11 rounded-xl border-slate-200 bg-slate-50 pr-10 text-sm focus:bg-white" />
                  <button type="button" onClick={() => setShowPass(s => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                    {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>

                {password && (
                  <div className="mt-2 space-y-2">
                    <div className="flex items-center gap-2">
                      <div className="flex flex-1 gap-1">
                        {[1,2,3,4].map(i => (
                          <div key={i} className={`h-1.5 flex-1 rounded-full transition-all ${i <= strength.score ? strength.color : "bg-slate-200"}`} />
                        ))}
                      </div>
                      <span className="text-xs" style={{ fontWeight: 600 }}>{strength.label}</span>
                    </div>
                    <div className="flex gap-4">
                      {[
                        { label: "6+ chars", test: password.length >= 6 },
                        { label: "Uppercase", test: /[A-Z]/.test(password) },
                        { label: "Number", test: /[0-9]/.test(password) },
                      ].map(r => (
                        <div key={r.label} className="flex items-center gap-1">
                          {r.test ? <CheckCircle2 className="h-3 w-3 text-emerald-500" /> : <XCircle className="h-3 w-3 text-slate-300" />}
                          <span className={`text-xs ${r.test ? "text-emerald-600" : "text-slate-400"}`}>{r.label}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-600" style={{ fontWeight: 500 }}>
                  {error}
                </div>
              )}

              <div className="flex gap-3">
                <Button variant="outline" onClick={() => goTo(1)} className="h-12 flex-1 rounded-xl text-sm border-slate-200" style={{ fontWeight: 600 }}>
                  Back
                </Button>
                <Button onClick={handleSubmit} disabled={loading || password.length < 6}
                  className="h-12 flex-1 rounded-xl text-sm gradient-brand border-0 shadow-brand hover:opacity-90 gap-2" style={{ fontWeight: 700 }}>
                  {loading ? "Creating account..." : "Create Account"}
                  {!loading && <ArrowRight className="h-4 w-4" />}
                </Button>
              </div>

              <p className="text-center text-[10px] text-slate-400">
                By creating an account, you agree to our privacy policy. Your data is protected under DPDP Act 2023.
              </p>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
