"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Eye, EyeOff, Brain, Check, ChevronRight, Shield, Users, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { registerUser } from "@/lib/auth";
import { setToken, setStoredUser, setRefreshToken, ONBOARDING_STEP_KEY } from "@/lib/storage";
import api from "@/lib/api";

// ─── Avatar data ──────────────────────────────────────────────────────────────
const MALE_AVATARS = [
  { id: "m1", label: "Felix", src: "https://api.dicebear.com/7.x/avataaars/svg?seed=Felix&backgroundColor=b6e3f4", emoji: "🦉" },
  { id: "m2", label: "Aneka", src: "https://api.dicebear.com/7.x/avataaars/svg?seed=Aneka&backgroundColor=c0aede", emoji: "🦊" },
  { id: "m3", label: "Milo", src: "https://api.dicebear.com/7.x/avataaars/svg?seed=Milo&backgroundColor=d1d4f9", emoji: "🐻" },
  { id: "m4", label: "Jasper", src: "https://api.dicebear.com/7.x/avataaars/svg?seed=Jasper&backgroundColor=ffd5dc", emoji: "🦁" },
  { id: "m5", label: "Oliver", src: "https://api.dicebear.com/7.x/avataaars/svg?seed=Oliver&backgroundColor=c1f0c8", emoji: "🐨" },
  { id: "m6", label: "Liam", src: "https://api.dicebear.com/7.x/avataaars/svg?seed=Liam&backgroundColor=ffeaa7", emoji: "🐧" },
];
const FEMALE_AVATARS = [
  { id: "f1", label: "Zoe", src: "https://api.dicebear.com/7.x/avataaars/svg?seed=Zoe&backgroundColor=b6e3f4", emoji: "🐱" },
  { id: "f2", label: "Lily", src: "https://api.dicebear.com/7.x/avataaars/svg?seed=Lily&backgroundColor=c0aede", emoji: "🐰" },
  { id: "f3", label: "Mia", src: "https://api.dicebear.com/7.x/avataaars/svg?seed=Mia&backgroundColor=d1d4f9", emoji: "🐼" },
  { id: "f4", label: "Emma", src: "https://api.dicebear.com/7.x/avataaars/svg?seed=Emma&backgroundColor=ffd5dc", emoji: "🐬" },
  { id: "f5", label: "Ava", src: "https://api.dicebear.com/7.x/avataaars/svg?seed=Ava&backgroundColor=c1f0c8", emoji: "🐢" },
  { id: "f6", label: "Sophia", src: "https://api.dicebear.com/7.x/avataaars/svg?seed=Sophia&backgroundColor=ffeaa7", emoji: "🦌" },
];
const NEUTRAL_AVATARS = [
  { id: "n1", label: "Aneka", src: "https://api.dicebear.com/7.x/adventurer/svg?seed=Aneka&backgroundColor=b6e3f4", emoji: "🦋" },
  { id: "n2", label: "Felix", src: "https://api.dicebear.com/7.x/adventurer/svg?seed=Felix&backgroundColor=c0aede", emoji: "🌟" },
  { id: "n3", label: "Milo", src: "https://api.dicebear.com/7.x/adventurer/svg?seed=Milo&backgroundColor=d1d4f9", emoji: "🌈" },
  { id: "n4", label: "Zoe", src: "https://api.dicebear.com/7.x/adventurer/svg?seed=Zoe&backgroundColor=ffd5dc", emoji: "🎭" },
  { id: "n5", label: "Lily", src: "https://api.dicebear.com/7.x/adventurer/svg?seed=Lily&backgroundColor=c1f0c8", emoji: "🌻" },
  { id: "n6", label: "Emma", src: "https://api.dicebear.com/7.x/adventurer/svg?seed=Emma&backgroundColor=ffeaa7", emoji: "🌙" },
];

const STORAGE_KEY = ONBOARDING_STEP_KEY;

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
  return { score, label: "Strong", color: "bg-emerald-500" };
}

const GoogleIcon = () => (
  <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/>
    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
  </svg>
);

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [mounted, setMounted] = useState(false);
  const [gender, setGender] = useState<"male" | "female" | "neutral">("neutral");
  const [avatarId, setAvatarId] = useState("n1");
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

  const currentAvatars = gender === "male" ? MALE_AVATARS : gender === "female" ? FEMALE_AVATARS : NEUTRAL_AVATARS;
  const selectedAvatar = currentAvatars.find(a => a.id === avatarId) || currentAvatars[0];
  const avatarValue = selectedAvatar.emoji || selectedAvatar.src;

  const handleGenderChange = (g: "male" | "female" | "neutral") => {
    setGender(g);
    const list = g === "male" ? MALE_AVATARS : g === "female" ? FEMALE_AVATARS : NEUTRAL_AVATARS;
    setAvatarId(list[0].id);
  };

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
        avatar: avatarValue, ageGroup, gender, password,
        email: email.trim() || undefined,
        phone: phone.trim() || undefined,
      });
      localStorage.removeItem(STORAGE_KEY);
      router.push("/dashboard");
    } catch (err: any) { setError(err?.response?.data?.message || "Something went wrong."); }
    finally { setLoading(false); }
  };

  if (!mounted) return null;

  const STEPS = [
    { id: "avatar", label: "Choose Avatar" },
    { id: "details", label: "Your Details" },
    { id: "password", label: "Set Password" },
  ];

  return (
    <main className="min-h-screen flex bg-white">
      {/* ── Left panel ── */}
      <div className="hidden lg:flex lg:w-[42%] xl:w-[40%] flex-col justify-between bg-[#0F172A] px-10 py-12 xl:px-14 relative overflow-hidden">
        <div
          className="absolute inset-0 opacity-[0.035]"
          style={{
            backgroundImage: "radial-gradient(circle, rgba(255,255,255,0.8) 1px, transparent 0)",
            backgroundSize: "24px 24px",
          }}
        />
        <div className="absolute -top-32 -left-32 w-96 h-96 bg-[#6c63ff]/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-72 h-72 bg-[#6c63ff]/6 rounded-full blur-3xl pointer-events-none" />

        {/* Logo */}
        <div className="relative z-10">
          <Link href="/" className="inline-flex items-center gap-3">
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
              <span className="text-[11px] text-[#94A3B8] font-medium tracking-wide">Free forever — no credit card needed</span>
            </div>
            <h2 className="text-[1.85rem] xl:text-[2rem] font-semibold text-white leading-[1.25] tracking-tight">
              Join 10,000+ Indians<br />
              on their wellness<br />
              <span className="text-[#a78bfa]">journey.</span>
            </h2>
            <p className="mt-4 text-[13px] text-[#64748B] leading-relaxed max-w-[280px]">
              Anonymous, secure, and available in Hindi, Marathi and English. Your privacy is our priority.
            </p>
          </div>

          {/* Trust signals */}
          <div className="space-y-2.5">
            {[
              { icon: Shield, text: "100% anonymous — no real name needed" },
              { icon: Users, text: "50+ RCI-verified therapists across India" },
              { icon: Star, text: "PHQ-9 and GAD-7 clinical assessments" },
              { icon: Check, text: "DPDP Act 2023 compliant and encrypted" },
            ].map(({ icon: Icon, text }) => (
              <div key={text} className="flex items-center gap-3">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/5 border border-white/[0.07]">
                  <Icon className="h-3.5 w-3.5 text-[#64748B]" />
                </div>
                <span className="text-[13px] text-[#64748B]">{text}</span>
              </div>
            ))}
          </div>

          {/* Selected avatar preview */}
          <div className="flex items-center gap-4 rounded-xl border border-white/[0.07] bg-white/[0.03] p-4">
            <div className="h-12 w-12 rounded-xl overflow-hidden bg-white/5 shrink-0">
              <img src={selectedAvatar.src} alt="Your avatar" className="h-full w-full object-cover" />
            </div>
            <div>
              <p className="text-[13px] font-medium text-white">Your anonymous identity</p>
              <p className="text-[11px] text-[#475569] mt-0.5">Step {step} of 3 — {STEPS[step - 1]?.label}</p>
            </div>
          </div>
        </div>

        <p className="relative z-10 text-[11px] text-[#334155]">
          Made in India &nbsp;&#127470;&#127475;&nbsp; · &nbsp;© 2026 MindGuard AI · DPDP Act 2023
        </p>
      </div>

      {/* ── Right panel ── */}
      <div className="flex flex-1 flex-col items-center justify-center px-5 py-10 sm:px-8 bg-white min-h-screen">
        {/* Mobile logo */}
        <div className="mb-6 flex items-center gap-2.5 lg:hidden">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#6c63ff]">
            <Brain className="h-4 w-4 text-white" />
          </div>
          <span className="text-[15px] font-semibold text-[#0F172A]">MindGuard AI</span>
        </div>

        <div className="w-full max-w-[440px]">
          {/* Progress bar */}
          <div className="mb-7">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-[#0F172A]">Step {step} of 3</span>
              <span className="text-xs text-[#64748B]">{STEPS[step - 1]?.label}</span>
            </div>
            <div className="flex gap-1.5">
              {STEPS.map((s, i) => (
                <div
                  key={s.id}
                  className={`h-1 flex-1 rounded-full transition-all duration-300 ${
                    i < step ? "bg-[#6c63ff]" : "bg-[#E2E8F0]"
                  }`}
                />
              ))}
            </div>
          </div>

          {/* ── STEP 1: Avatar ── */}
          {step === 1 && (
            <div>
              <div className="mb-6">
                <h1 className="text-[1.6rem] font-semibold text-[#0F172A] tracking-tight leading-tight">
                  Create your account
                </h1>
                <p className="mt-1.5 text-sm text-[#64748B]">
                  Already have an account?{" "}
                  <Link href="/login" className="text-[#6c63ff] hover:text-[#5a4de8] font-medium transition-colors">
                    Sign in
                  </Link>
                </p>
              </div>

              {/* Google signup */}
              {clientId && (
                <>
                  <button
                    onClick={handleGoogleSignup}
                    disabled={googleLoading}
                    className="flex w-full items-center justify-center gap-2.5 h-11 rounded-lg border border-[#E2E8F0] bg-white text-sm text-[#0F172A] font-medium hover:bg-[#F8FAFC] transition-colors disabled:opacity-60 mb-5 shadow-[0_1px_2px_rgba(0,0,0,0.05)]"
                  >
                    <GoogleIcon />
                    {googleLoading ? "Signing up..." : "Continue with Google"}
                  </button>
                  <div className="flex items-center gap-3 mb-5">
                    <div className="h-px flex-1 bg-[#E2E8F0]" />
                    <span className="text-xs text-[#94A3B8] font-medium">or create with avatar</span>
                    <div className="h-px flex-1 bg-[#E2E8F0]" />
                  </div>
                </>
              )}

              {/* Gender selector */}
              <div className="mb-5">
                <label className="block text-sm font-medium text-[#0F172A] mb-2">I identify as</label>
                <div className="flex gap-2">
                  {(["male", "female", "neutral"] as const).map(g => (
                    <button
                      key={g}
                      onClick={() => handleGenderChange(g)}
                      className={`flex-1 py-2.5 rounded-lg text-sm font-medium border transition-all capitalize ${
                        gender === g
                          ? "border-[#6c63ff] bg-[#6c63ff]/5 text-[#6c63ff]"
                          : "border-[#E2E8F0] bg-white text-[#64748B] hover:border-[#CBD5E1]"
                      }`}
                    >
                      {g === "neutral" ? "Prefer not to say" : g.charAt(0).toUpperCase() + g.slice(1)}
                    </button>
                  ))}
                </div>
              </div>

              {/* Avatar grid */}
              <div className="mb-5">
                <label className="block text-sm font-medium text-[#0F172A] mb-2">Choose your avatar</label>
                <div className="grid grid-cols-6 gap-2">
                  {currentAvatars.map(av => (
                    <button
                      key={av.id}
                      onClick={() => setAvatarId(av.id)}
                      className={`relative aspect-square rounded-xl overflow-hidden border-2 transition-all ${
                        avatarId === av.id
                          ? "border-[#6c63ff] shadow-[0_0_0_3px_rgba(108,99,255,0.15)]"
                          : "border-[#E2E8F0] hover:border-[#CBD5E1]"
                      }`}
                    >
                      <img src={av.src} alt={av.label} className="h-full w-full object-cover" />
                      {avatarId === av.id && (
                        <div className="absolute inset-0 flex items-center justify-center bg-[#6c63ff]/10">
                          <div className="h-4 w-4 rounded-full bg-[#6c63ff] flex items-center justify-center">
                            <Check className="h-2.5 w-2.5 text-white" />
                          </div>
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              </div>

              {error && <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-600">{error}</div>}

              <Button
                onClick={() => goTo(2)}
                className="w-full h-11 rounded-lg text-sm font-semibold bg-[#6c63ff] hover:bg-[#5a4de8] text-white border-0 transition-colors shadow-[0_1px_3px_rgba(108,99,255,0.3)]"
              >
                <span className="flex items-center gap-2">
                  Continue
                  <ChevronRight className="h-4 w-4" />
                </span>
              </Button>
            </div>
          )}

          {/* ── STEP 2: Details ── */}
          {step === 2 && (
            <div>
              <div className="mb-6">
                <h1 className="text-[1.6rem] font-semibold text-[#0F172A] tracking-tight leading-tight">
                  Your details
                </h1>
                <p className="mt-1.5 text-sm text-[#64748B]">
                  Your username is anonymous — no real name needed.
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-[#0F172A] mb-1.5">
                    Username <span className="text-[#94A3B8] font-normal">(required)</span>
                  </label>
                  <Input
                    value={displayName}
                    onChange={e => setDisplayName(e.target.value)}
                    placeholder="e.g. calm_mind_2026"
                    autoComplete="username"
                    className="h-11 rounded-lg border-[#E2E8F0] bg-white text-sm focus-visible:ring-1 focus-visible:ring-[#6c63ff] focus-visible:border-[#6c63ff] transition-colors"
                  />
                  <p className="mt-1 text-[11px] text-[#94A3B8]">This is your anonymous display name. No real name needed.</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#0F172A] mb-1.5">
                    Email <span className="text-[#94A3B8] font-normal">(optional — for password recovery)</span>
                  </label>
                  <Input
                    type="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    autoComplete="email"
                    className="h-11 rounded-lg border-[#E2E8F0] bg-white text-sm focus-visible:ring-1 focus-visible:ring-[#6c63ff] focus-visible:border-[#6c63ff] transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#0F172A] mb-1.5">
                    Phone <span className="text-[#94A3B8] font-normal">(optional — for OTP login)</span>
                  </label>
                  <Input
                    type="tel"
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    autoComplete="tel"
                    className="h-11 rounded-lg border-[#E2E8F0] bg-white text-sm focus-visible:ring-1 focus-visible:ring-[#6c63ff] focus-visible:border-[#6c63ff] transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#0F172A] mb-1.5">Age group</label>
                  <div className="grid grid-cols-3 gap-2">
                    {["under-18", "18-24", "25-34", "35-44", "45-54", "55+"].map(ag => (
                      <button
                        key={ag}
                        onClick={() => setAgeGroup(ag)}
                        className={`py-2 rounded-lg text-xs font-medium border transition-all ${
                          ageGroup === ag
                            ? "border-[#6c63ff] bg-[#6c63ff]/5 text-[#6c63ff]"
                            : "border-[#E2E8F0] bg-white text-[#64748B] hover:border-[#CBD5E1]"
                        }`}
                      >
                        {ag}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex gap-3 mt-6">
                <Button
                  onClick={() => goTo(1)}
                  variant="outline"
                  className="flex-1 h-11 rounded-lg text-sm font-medium border-[#E2E8F0] text-[#475569] hover:bg-[#F8FAFC] transition-colors"
                >
                  Back
                </Button>
                <Button
                  onClick={() => goTo(3)}
                  className="flex-1 h-11 rounded-lg text-sm font-semibold bg-[#6c63ff] hover:bg-[#5a4de8] text-white border-0 transition-colors shadow-[0_1px_3px_rgba(108,99,255,0.3)]"
                >
                  <span className="flex items-center gap-2">
                    Continue
                    <ChevronRight className="h-4 w-4" />
                  </span>
                </Button>
              </div>
            </div>
          )}

          {/* ── STEP 3: Password ── */}
          {step === 3 && (
            <div>
              <div className="mb-6">
                <h1 className="text-[1.6rem] font-semibold text-[#0F172A] tracking-tight leading-tight">
                  Set your password
                </h1>
                <p className="mt-1.5 text-sm text-[#64748B]">
                  Choose a strong password to secure your account.
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-[#0F172A] mb-1.5">Password</label>
                  <div className="relative">
                    <Input
                      type={showPass ? "text" : "password"}
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      placeholder="Minimum 6 characters"
                      autoComplete="new-password"
                      className="h-11 rounded-lg border-[#E2E8F0] bg-white pr-10 text-sm focus-visible:ring-1 focus-visible:ring-[#6c63ff] focus-visible:border-[#6c63ff] transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass(s => !s)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-[#475569] transition-colors"
                    >
                      {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {/* Strength indicator */}
                  {password && (
                    <div className="mt-2">
                      <div className="flex gap-1 mb-1">
                        {[1, 2, 3, 4].map(i => (
                          <div
                            key={i}
                            className={`h-1 flex-1 rounded-full transition-all ${
                              i <= strength.score ? strength.color : "bg-[#E2E8F0]"
                            }`}
                          />
                        ))}
                      </div>
                      <p className="text-[11px] text-[#64748B]">
                        Password strength: <span className="font-medium">{strength.label}</span>
                      </p>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#0F172A] mb-1.5">Confirm password</label>
                  <div className="relative">
                    <Input
                      type={showConfirm ? "text" : "password"}
                      value={confirmPassword}
                      onChange={e => setConfirmPassword(e.target.value)}
                      placeholder="Repeat your password"
                      autoComplete="new-password"
                      className="h-11 rounded-lg border-[#E2E8F0] bg-white pr-10 text-sm focus-visible:ring-1 focus-visible:ring-[#6c63ff] focus-visible:border-[#6c63ff] transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirm(s => !s)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-[#475569] transition-colors"
                    >
                      {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {confirmPassword && password !== confirmPassword && (
                    <p className="mt-1 text-[11px] text-red-500">Passwords do not match</p>
                  )}
                  {confirmPassword && password === confirmPassword && (
                    <p className="mt-1 text-[11px] text-emerald-600 flex items-center gap-1">
                      <Check className="h-3 w-3" /> Passwords match
                    </p>
                  )}
                </div>
              </div>

              {error && <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-600">{error}</div>}

              <div className="flex gap-3 mt-6">
                <Button
                  onClick={() => goTo(2)}
                  variant="outline"
                  className="flex-1 h-11 rounded-lg text-sm font-medium border-[#E2E8F0] text-[#475569] hover:bg-[#F8FAFC] transition-colors"
                >
                  Back
                </Button>
                <Button
                  onClick={handleSubmit}
                  disabled={loading || !password || password !== confirmPassword}
                  className="flex-1 h-11 rounded-lg text-sm font-semibold bg-[#6c63ff] hover:bg-[#5a4de8] text-white border-0 transition-colors shadow-[0_1px_3px_rgba(108,99,255,0.3)] disabled:opacity-60"
                >
                  {loading ? (
                    <span className="flex items-center gap-2">
                      <span className="h-4 w-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                      Creating account...
                    </span>
                  ) : "Create Account"}
                </Button>
              </div>

              <p className="mt-5 text-xs text-[#94A3B8] text-center leading-relaxed">
                By creating an account, you agree to our{" "}
                <Link href="/privacy-policy" className="underline underline-offset-2 hover:text-[#475569] transition-colors">Privacy Policy</Link>
                {" "}and{" "}
                <Link href="/terms" className="underline underline-offset-2 hover:text-[#475569] transition-colors">Terms of Service</Link>
              </p>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
