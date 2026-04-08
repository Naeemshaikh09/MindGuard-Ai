"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Eye, EyeOff, CheckCircle2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { registerUser } from "@/lib/auth";
import { setToken, setStoredUser, setRefreshToken } from "@/lib/storage";
import api from "@/lib/api";

// Cartoon-style SVG avatars
const CARTOON_AVATARS = [
  { id: "owl",     emoji: "🦉", label: "Wise Owl",     bg: "bg-amber-50",   border: "border-amber-300" },
  { id: "fox",     emoji: "🦊", label: "Clever Fox",   bg: "bg-orange-50",  border: "border-orange-300" },
  { id: "bear",    emoji: "🐻", label: "Calm Bear",    bg: "bg-yellow-50",  border: "border-yellow-300" },
  { id: "cat",     emoji: "🐱", label: "Curious Cat",  bg: "bg-pink-50",    border: "border-pink-300" },
  { id: "rabbit",  emoji: "🐰", label: "Happy Rabbit", bg: "bg-purple-50",  border: "border-purple-300" },
  { id: "panda",   emoji: "🐼", label: "Zen Panda",    bg: "bg-slate-50",   border: "border-slate-300" },
  { id: "dolphin", emoji: "🐬", label: "Free Dolphin", bg: "bg-sky-50",     border: "border-sky-300" },
  { id: "turtle",  emoji: "🐢", label: "Steady Turtle",bg: "bg-emerald-50", border: "border-emerald-300" },
  { id: "lion",    emoji: "🦁", label: "Brave Lion",   bg: "bg-amber-50",   border: "border-amber-400" },
  { id: "koala",   emoji: "🐨", label: "Chill Koala",  bg: "bg-blue-50",    border: "border-blue-300" },
  { id: "penguin", emoji: "🐧", label: "Cool Penguin", bg: "bg-indigo-50",  border: "border-indigo-300" },
  { id: "deer",    emoji: "🦌", label: "Gentle Deer",  bg: "bg-rose-50",    border: "border-rose-300" },
];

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
  const [avatarId, setAvatarId] = useState("owl");
  const [displayName, setDisplayName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [email, setEmail] = useState("");
  const [ageGroup, setAgeGroup] = useState("18-24");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState("");

  const strength = getPasswordStrength(password);
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
  const selectedAvatar = CARTOON_AVATARS.find(a => a.id === avatarId) || CARTOON_AVATARS[0];

  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get("reset") === "1") localStorage.removeItem(STORAGE_KEY);
    else {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) { const n = parseInt(saved, 10); if (n >= 1 && n <= 3) setStep(n); }
    }
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!clientId) return;
    const s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client"; s.async = true; s.defer = true;
    document.head.appendChild(s);
    return () => { document.head.removeChild(s); };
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
          setToken(token); if (refreshToken) setRefreshToken(refreshToken); setStoredUser(user);
          localStorage.removeItem(STORAGE_KEY);
          router.push("/dashboard");
        } catch (err: any) { setError(err?.response?.data?.message || "Google sign-up failed."); }
        finally { setGoogleLoading(false); }
      },
    });
    (window as any).google.accounts.id.prompt();
  };

  const goTo = (n: number) => { setStep(n); localStorage.setItem(STORAGE_KEY, String(n)); };

  const handleSubmit = async () => {
    if (password.length < 6) { setError("Password must be at least 6 characters."); return; }
    if (password !== confirmPassword) { setError("Passwords do not match."); return; }
    setLoading(true); setError("");
    try {
      await registerUser({
        displayName: displayName.trim() || `user_${Date.now().toString().slice(-6)}`,
        avatar: selectedAvatar.emoji, ageGroup, gender: "prefer_not_to_say", password,
        email: email.trim() || undefined,
        phone: phone.trim() || undefined,
      });
      localStorage.removeItem(STORAGE_KEY);
      router.push("/dashboard");
    } catch (err: any) { setError(err?.response?.data?.message || "Something went wrong."); }
    finally { setLoading(false); }
  };

  if (!mounted) return null;

  const STEPS = ["Choose Avatar", "Your Details", "Set Password"];

  return (
    <main className="min-h-screen bg-white flex">
      {/* Left panel */}
      <div className="hidden lg:flex lg:w-[45%] flex-col justify-between bg-gradient-to-br from-[#6c63ff] via-[#7c3aed] to-[#4f46e5] p-12 relative overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-20 left-20 h-64 w-64 rounded-full bg-white blur-3xl" />
          <div className="absolute bottom-20 right-10 h-48 w-48 rounded-full bg-white blur-2xl" />
        </div>
        <div className="relative">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/20">
              <span className="text-lg">🧠</span>
            </div>
            <span className="text-base text-white" style={{ fontWeight: 800 }}>MindGuard AI</span>
          </Link>
        </div>
        <div className="relative space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-2 text-xs text-white/90">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            Join 10,000+ users on their wellness journey
          </div>
          <h2 className="text-3xl text-white leading-snug" style={{ fontWeight: 800 }}>
            Start your mental<br />wellness journey today.
          </h2>
          <div className="space-y-3">
            {[
              "Free forever — no credit card needed",
              "AI support in Hindi, Marathi & English",
              "100% anonymous & DPDP compliant",
              "Verified therapists across India",
            ].map(item => (
              <div key={item} className="flex items-center gap-2.5 text-sm text-white/80">
                <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                {item}
              </div>
            ))}
          </div>
          {/* Avatar preview */}
          <div className="flex items-center gap-3 rounded-2xl bg-white/10 p-4 backdrop-blur-sm">
            <div className={`flex h-12 w-12 items-center justify-center rounded-xl text-2xl ${selectedAvatar.bg}`}>
              {selectedAvatar.emoji}
            </div>
            <div>
              <p className="text-sm text-white" style={{ fontWeight: 700 }}>{selectedAvatar.label}</p>
              <p className="text-xs text-white/60">Your anonymous identity</p>
            </div>
          </div>
        </div>
        <p className="relative text-xs text-white/40">© 2026 MindGuard AI · DPDP Act 2023 Compliant</p>
      </div>

      {/* Right panel */}
      <div className="flex flex-1 flex-col items-center justify-center px-6 py-12">
        <div className="w-full max-w-[420px]">
          {/* Mobile logo */}
          <div className="mb-6 flex items-center gap-2 lg:hidden">
            <span className="text-2xl">🧠</span>
            <span className="text-base text-slate-900" style={{ fontWeight: 800 }}>MindGuard AI</span>
          </div>

          {/* Header */}
          <div className="mb-6">
            <h1 className="text-[26px] text-slate-900 tracking-tight" style={{ fontWeight: 800 }}>Create account</h1>
            <p className="mt-1 text-sm text-slate-500">
              Already have an account?{" "}
              <Link href="/login" className="text-primary hover:underline" style={{ fontWeight: 600 }}>Sign in</Link>
            </p>
          </div>

          {/* Google */}
          {clientId && step === 1 && (
            <>
              <button onClick={handleGoogleSignup} disabled={googleLoading}
                className="flex w-full items-center justify-center gap-3 h-12 rounded-xl border border-slate-200 bg-white text-sm text-slate-700 hover:bg-slate-50 transition-all shadow-xs disabled:opacity-60 mb-4"
                style={{ fontWeight: 600 }}>
                <svg className="h-5 w-5" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/>
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                </svg>
                {googleLoading ? "Signing up..." : "Continue with Google"}
              </button>
              <div className="flex items-center gap-3 mb-5">
                <div className="h-px flex-1 bg-slate-200" />
                <span className="text-xs text-slate-400">or register with email</span>
                <div className="h-px flex-1 bg-slate-200" />
              </div>
            </>
          )}

          {/* Progress */}
          <div className="mb-6">
            <div className="flex items-center gap-1.5 mb-2">
              {STEPS.map((s, i) => (
                <div key={s} className={`h-1.5 flex-1 rounded-full transition-all ${step > i ? "bg-primary" : step === i + 1 ? "bg-primary/50" : "bg-slate-200"}`} />
              ))}
            </div>
            <p className="text-xs text-slate-400">Step {step} of 3 — <span style={{ fontWeight: 600 }}>{STEPS[step - 1]}</span></p>
          </div>

          {/* STEP 1: Avatar */}
          {step === 1 && (
            <div className="space-y-5">
              <div>
                <p className="text-sm text-slate-700 mb-3" style={{ fontWeight: 700 }}>Choose your avatar</p>
                <div className="grid grid-cols-6 gap-2">
                  {CARTOON_AVATARS.map(a => (
                    <button key={a.id} type="button" onClick={() => setAvatarId(a.id)}
                      title={a.label}
                      className={`flex flex-col items-center gap-1 rounded-xl border-2 p-2 transition-all ${
                        avatarId === a.id
                          ? `${a.border} ${a.bg} scale-105 shadow-sm`
                          : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
                      }`}>
                      <span className="text-2xl">{a.emoji}</span>
                      <span className="text-[8px] text-slate-500 leading-tight text-center hidden sm:block" style={{ fontWeight: 500 }}>
                        {a.label.split(" ")[1]}
                      </span>
                    </button>
                  ))}
                </div>
                <p className="mt-2 text-xs text-slate-400 text-center">
                  Selected: <span style={{ fontWeight: 600 }}>{selectedAvatar.emoji} {selectedAvatar.label}</span>
                </p>
              </div>
              <Button onClick={() => goTo(2)} data-testid="begin-journey-btn"
                className="w-full h-12 rounded-xl text-sm gradient-brand border-0 shadow-brand hover:opacity-90 gap-2" style={{ fontWeight: 700 }}>
                Continue <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          )}

          {/* STEP 2: Details */}
          {step === 2 && (
            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm text-slate-700" style={{ fontWeight: 600 }}>
                  Username <span className="text-slate-400 text-xs">(optional — stays anonymous)</span>
                </label>
                <Input value={displayName} onChange={e => setDisplayName(e.target.value)}
                  placeholder="e.g. calm_butterfly"
                  className="h-12 rounded-xl border-slate-200 bg-white text-sm focus:border-primary" />
              </div>
              <div>
                <label className="mb-1.5 block text-sm text-slate-700" style={{ fontWeight: 600 }}>
                  Email <span className="text-slate-400 text-xs">(optional — for booking confirmations)</span>
                </label>
                <Input type="email" value={email} onChange={e => setEmail(e.target.value)}
                  placeholder="your@email.com"
                  className="h-12 rounded-xl border-slate-200 bg-white text-sm focus:border-primary" />
              </div>
              <div>
                <label className="mb-1.5 block text-sm text-slate-700" style={{ fontWeight: 600 }}>
                  Mobile Number <span className="text-slate-400 text-xs">(optional — for OTP login)</span>
                </label>
                <Input type="tel" value={phone} onChange={e => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="h-12 rounded-xl border-slate-200 bg-white text-sm focus:border-primary" />
              </div>
              <div>
                <label className="mb-1.5 block text-sm text-slate-700" style={{ fontWeight: 600 }}>Age group</label>
                <select value={ageGroup} onChange={e => setAgeGroup(e.target.value)}
                  className="h-12 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-primary">
                  <option value="under18">Under 18</option>
                  <option value="18-24">18–24</option>
                  <option value="25-34">25–34</option>
                  <option value="35-44">35–44</option>
                  <option value="45+">45+</option>
                </select>
              </div>
              <div className="flex gap-3 pt-1">
                <Button variant="outline" onClick={() => goTo(1)} className="h-12 flex-1 rounded-xl text-sm border-slate-200" style={{ fontWeight: 600 }}>Back</Button>
                <Button onClick={() => goTo(3)} className="h-12 flex-1 rounded-xl text-sm gradient-brand border-0 shadow-brand hover:opacity-90 gap-2" style={{ fontWeight: 700 }}>
                  Continue <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}

          {/* STEP 3: Password */}
          {step === 3 && (
            <div className="space-y-4">
              {/* Preview */}
              <div className={`flex items-center gap-3 rounded-xl border-2 ${selectedAvatar.border} ${selectedAvatar.bg} px-4 py-3`}>
                <span className="text-2xl">{selectedAvatar.emoji}</span>
                <div>
                  <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>{displayName || "Anonymous"}</p>
                  <p className="text-xs text-slate-500">{ageGroup} · {email || "No email"}</p>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-sm text-slate-700" style={{ fontWeight: 600 }}>Password *</label>
                <div className="relative">
                  <Input type={showPass ? "text" : "password"} value={password}
                    onChange={e => setPassword(e.target.value)} placeholder="Min 6 characters" required
                    className="h-12 rounded-xl border-slate-200 bg-white pr-11 text-sm focus:border-primary" />
                  <button type="button" onClick={() => setShowPass(s => !s)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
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
                      <span className="text-xs text-slate-500" style={{ fontWeight: 600 }}>{strength.label}</span>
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

              <div>
                <label className="mb-1.5 block text-sm text-slate-700" style={{ fontWeight: 600 }}>Confirm Password *</label>
                <div className="relative">
                  <Input type={showConfirm ? "text" : "password"} value={confirmPassword}
                    onChange={e => setConfirmPassword(e.target.value)} placeholder="Repeat password" required
                    className={`h-12 rounded-xl border-slate-200 bg-white pr-11 text-sm focus:border-primary ${
                      confirmPassword && confirmPassword !== password ? "border-red-300" : ""
                    }`} />
                  <button type="button" onClick={() => setShowConfirm(s => !s)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                    {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {confirmPassword && confirmPassword !== password && (
                  <p className="mt-1 text-xs text-red-500">Passwords do not match</p>
                )}
              </div>

              {error && <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-600">{error}</p>}

              <div className="flex gap-3 pt-1">
                <Button variant="outline" onClick={() => goTo(2)} className="h-12 flex-1 rounded-xl text-sm border-slate-200" style={{ fontWeight: 600 }}>Back</Button>
                <Button onClick={handleSubmit} disabled={loading || password.length < 6 || password !== confirmPassword}
                  className="h-12 flex-1 rounded-xl text-sm gradient-brand border-0 shadow-brand hover:opacity-90 gap-2 disabled:opacity-40" style={{ fontWeight: 700 }}>
                  {loading ? "Creating..." : "Create Account"}
                </Button>
              </div>

              <p className="text-center text-[10px] text-slate-400">
                By creating an account, you agree to our Privacy Policy. Protected under DPDP Act 2023.
              </p>
              <div className="flex items-center gap-2 text-[10px] text-slate-400 justify-center">
                <span>🔒 AES-256 Encrypted</span>
                <span>·</span>
                <span>👤 Anonymous by default</span>
                <span>·</span>
                <span>🛡️ DPDP Act 2023</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
