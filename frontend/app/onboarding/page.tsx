"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Eye, EyeOff, CheckCircle2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { registerUser } from "@/lib/auth";
import { setToken, setStoredUser, setRefreshToken } from "@/lib/storage";
import { ONBOARDING_STEP_KEY } from "@/lib/storage";
import api from "@/lib/api";
import Stepper from "@/components/common/Stepper";

// Cartoon-style SVG avatars — gender-based
const MALE_AVATARS = [
  { id: "m1", label: "Casual Guy",    src: "https://api.dicebear.com/9.x/avataaars/svg?seed=Felix&backgroundColor=b6e3f4&clotheType=Hoodie&hairColor=BrownDark&facialHairType=BeardLight" },
  { id: "m2", label: "Smart Guy",     src: "https://api.dicebear.com/9.x/avataaars/svg?seed=Aneka&backgroundColor=c0aede&clotheType=ShirtCrewNeck&hairColor=Black&accessoriesType=Prescription02" },
  { id: "m3", label: "Cool Guy",      src: "https://api.dicebear.com/9.x/avataaars/svg?seed=Milo&backgroundColor=d1d4f9&clotheType=GraphicShirt&hairColor=Auburn&facialHairType=MoustacheFancy" },
  { id: "m4", label: "Sporty Guy",    src: "https://api.dicebear.com/9.x/avataaars/svg?seed=Jasper&backgroundColor=ffd5dc&clotheType=ShirtScoopNeck&hairColor=Blonde&topType=ShortHairShortFlat" },
  { id: "m5", label: "Nerdy Guy",     src: "https://api.dicebear.com/9.x/avataaars/svg?seed=Oliver&backgroundColor=c1f0c8&clotheType=BlazerShirt&hairColor=BrownDark&accessoriesType=Round" },
  { id: "m6", label: "Chill Guy",     src: "https://api.dicebear.com/9.x/avataaars/svg?seed=Liam&backgroundColor=ffeaa7&clotheType=Overall&hairColor=SilverGray&topType=ShortHairDreads01" },
];

const FEMALE_AVATARS = [
  { id: "f1", label: "Casual Girl",   src: "https://api.dicebear.com/9.x/avataaars/svg?seed=Zoe&backgroundColor=b6e3f4&clotheType=BlazerSweater&hairColor=BrownDark&topType=LongHairStraight" },
  { id: "f2", label: "Smart Girl",    src: "https://api.dicebear.com/9.x/avataaars/svg?seed=Lily&backgroundColor=c0aede&clotheType=Hoodie&hairColor=Black&topType=LongHairCurvy&accessoriesType=Prescription01" },
  { id: "f3", label: "Cool Girl",     src: "https://api.dicebear.com/9.x/avataaars/svg?seed=Mia&backgroundColor=d1d4f9&clotheType=ShirtCrewNeck&hairColor=Auburn&topType=LongHairBob" },
  { id: "f4", label: "Sporty Girl",   src: "https://api.dicebear.com/9.x/avataaars/svg?seed=Emma&backgroundColor=ffd5dc&clotheType=GraphicShirt&hairColor=Blonde&topType=LongHairStraight2" },
  { id: "f5", label: "Nerdy Girl",    src: "https://api.dicebear.com/9.x/avataaars/svg?seed=Ava&backgroundColor=c1f0c8&clotheType=BlazerShirt&hairColor=Red&topType=LongHairCurly&accessoriesType=Round" },
  { id: "f6", label: "Chill Girl",    src: "https://api.dicebear.com/9.x/avataaars/svg?seed=Sophia&backgroundColor=ffeaa7&clotheType=Overall&hairColor=Platinum&topType=LongHairFrida" },
];

const NEUTRAL_AVATARS = [
  { id: "n1", label: "Adventurer",    src: "https://api.dicebear.com/9.x/adventurer/svg?seed=Aneka&backgroundColor=b6e3f4" },
  { id: "n2", label: "Explorer",      src: "https://api.dicebear.com/9.x/adventurer/svg?seed=Felix&backgroundColor=c0aede" },
  { id: "n3", label: "Dreamer",       src: "https://api.dicebear.com/9.x/adventurer/svg?seed=Milo&backgroundColor=d1d4f9" },
  { id: "n4", label: "Thinker",       src: "https://api.dicebear.com/9.x/adventurer/svg?seed=Zoe&backgroundColor=ffd5dc" },
  { id: "n5", label: "Creator",       src: "https://api.dicebear.com/9.x/adventurer/svg?seed=Lily&backgroundColor=c1f0c8" },
  { id: "n6", label: "Wanderer",      src: "https://api.dicebear.com/9.x/adventurer/svg?seed=Emma&backgroundColor=ffeaa7" },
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
  return { score, label: "Strong", color: "bg-emerald-400" };
}

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [mounted, setMounted] = useState(false);
  const [gender, setGender] = useState<"male" | "female" | "neutral">("neutral");
  const [avatarId, setAvatarId] = useState("n1");
  const [customPhoto, setCustomPhoto] = useState<string | null>(null);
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

  // Get current avatar list based on gender
  const currentAvatars = gender === "male" ? MALE_AVATARS : gender === "female" ? FEMALE_AVATARS : NEUTRAL_AVATARS;
  const selectedAvatar = currentAvatars.find(a => a.id === avatarId) || currentAvatars[0];

  // When gender changes, reset to first avatar of that gender
  const handleGenderChange = (g: "male" | "female" | "neutral") => {
    setGender(g);
    const list = g === "male" ? MALE_AVATARS : g === "female" ? FEMALE_AVATARS : NEUTRAL_AVATARS;
    setAvatarId(list[0].id);
    setCustomPhoto(null);
  };

  // The avatar value sent to backend — use dicebear URL (never send data: URIs to backend)
  // Custom photo is only used for local preview; the actual avatar stored is the dicebear URL
  const avatarValue = selectedAvatar.src;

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

  const STEPS = ["Choose Avatar", "Your Details", "Set Password"];

  return (
    <main className="min-h-screen bg-white flex">
      {/* Enhanced Left panel with better visual design */}
      <div className="hidden lg:flex lg:w-[45%] flex-col justify-between bg-gradient-to-br from-[#6c63ff] via-[#7c3aed] to-[#4f46e5] p-12 relative overflow-hidden">
        {/* Enhanced background pattern */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-20 left-20 h-64 w-64 rounded-full bg-white blur-3xl animate-pulse" style={{ animationDuration: '4s' }} />
          <div className="absolute bottom-20 right-10 h-48 w-48 rounded-full bg-white blur-2xl animate-pulse" style={{ animationDuration: '6s', animationDelay: '2s' }} />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-32 w-32 rounded-full bg-white blur-xl animate-pulse" style={{ animationDuration: '8s', animationDelay: '1s' }} />
        </div>
        
        {/* Floating elements */}
        <div className="absolute top-32 right-20 w-16 h-16 rounded-2xl bg-white/10 backdrop-blur-sm border border-white/20 flex items-center justify-center animate-float">
          <span className="text-2xl">🌟</span>
        </div>
        <div className="absolute bottom-32 left-20 w-12 h-12 rounded-xl bg-white/10 backdrop-blur-sm border border-white/20 flex items-center justify-center animate-float" style={{ animationDelay: '2s' }}>
          <span className="text-lg">💙</span>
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
            <span style={{ fontWeight: 600 }}>Join 10,000+ users on their wellness journey</span>
          </div>
          
          <div>
            <h2 className="text-4xl text-white leading-tight mb-4" style={{ fontWeight: 900 }}>
              Start your mental<br />
              <span className="bg-gradient-to-r from-white to-white/80 bg-clip-text text-transparent">
                wellness journey
              </span>
            </h2>
            <p className="text-lg text-white/80 leading-relaxed" style={{ fontWeight: 500 }}>
              Join thousands who found healing, support, and hope with MindGuard.
            </p>
          </div>
          
          <div className="space-y-4">
            {[
              { icon: "🆓", text: "Free forever — no credit card needed", desc: "Always free to start" },
              { icon: "🤖", text: "AI support in Hindi, Marathi & English", desc: "24/7 multilingual assistance" },
              { icon: "🔒", text: "100% anonymous & DPDP compliant", desc: "Your privacy protected" },
              { icon: "🩺", text: "Verified therapists across India", desc: "RCI-registered professionals" },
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
          
          {/* Enhanced Avatar preview */}
          <div className="relative overflow-hidden rounded-3xl bg-white/10 p-6 backdrop-blur-sm border border-white/20">
            <div className="absolute top-0 right-0 w-20 h-20 bg-white/10 rounded-full blur-2xl" />
            <div className="relative flex items-center gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-white/20 overflow-hidden ring-2 ring-white/30">
                {customPhoto ? (
                  <img src={customPhoto} alt="avatar" className="h-full w-full object-cover" />
                ) : (
                  <img src={selectedAvatar.src} alt={selectedAvatar.label} className="h-full w-full" />
                )}
              </div>
              <div>
                <p className="text-base text-white mb-1" style={{ fontWeight: 700 }}>
                  {customPhoto ? "Custom Photo" : selectedAvatar.label}
                </p>
                <p className="text-sm text-white/70">Your anonymous identity</p>
                <div className="flex items-center gap-2 mt-2">
                  <span className="text-xs text-white/60">Step {step} of 3</span>
                  <div className="flex gap-1">
                    {[1,2,3].map(i => (
                      <div key={i} className={`h-1.5 w-6 rounded-full transition-all ${i <= step ? 'bg-white/60' : 'bg-white/20'}`} />
                    ))}
                  </div>
                </div>
              </div>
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

      {/* Enhanced Right panel with better form design */}
      <div className="flex flex-1 flex-col items-center justify-center px-6 py-8 bg-gradient-to-br from-slate-50 via-white to-purple-50/20">
        <div className="w-full max-w-[400px]">
          {/* Enhanced Mobile logo */}
          <div className="mb-6 flex items-center gap-3 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/10 to-purple-500/10 border border-primary/20">
              <span className="text-xl">🧠</span>
            </div>
            <div>
              <span className="text-lg text-slate-900 block" style={{ fontWeight: 900 }}>MindGuard AI</span>
              <span className="text-xs text-slate-500">Mental Wellness Platform</span>
            </div>
          </div>

          {/* Enhanced Header */}
          <div className="mb-6 text-center">
            <h1 className="text-2xl text-slate-900 tracking-tight mb-2" style={{ fontWeight: 900 }}>
              Create Your Account
            </h1>
            <p className="text-sm text-slate-600 mb-3">
              Join thousands on their wellness journey
            </p>
            <p className="text-xs text-slate-500">
              Already have an account?{" "}
              <Link href="/login" className="text-primary hover:underline font-semibold">
                Sign in here
              </Link>
            </p>
          </div>

          {/* Enhanced Google signup */}
          {clientId && step === 1 && (
            <>
              <button onClick={handleGoogleSignup} disabled={googleLoading}
                className="group flex w-full items-center justify-center gap-3 h-12 rounded-xl border-2 border-slate-200 bg-white text-sm text-slate-700 hover:bg-slate-50 hover:border-slate-300 active:bg-slate-100 transition-all shadow-sm disabled:opacity-60 mb-4"
                style={{ fontWeight: 600 }}>
                <svg className="h-5 w-5" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/>
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                </svg>
                <span>{googleLoading ? "Signing up..." : "Continue with Google"}</span>
                {!googleLoading && (
                  <div className="ml-auto opacity-0 group-hover:opacity-100 transition-opacity">
                    <ArrowRight className="w-4 h-4" />
                  </div>
                )}
              </button>
              <div className="flex items-center gap-4 mb-4">
                <div className="h-px flex-1 bg-gradient-to-r from-transparent via-slate-300 to-transparent" />
                <span className="text-xs text-slate-400 bg-white px-3" style={{ fontWeight: 500 }}>or register with email</span>
                <div className="h-px flex-1 bg-gradient-to-r from-transparent via-slate-300 to-transparent" />
              </div>
            </>
          )}

          {/* Enhanced Progress with better visual design */}
          <div className="mb-5">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-slate-600" style={{ fontWeight: 600 }}>
                Step {step} of 3
              </span>
              <span className="text-xs text-slate-500">
                {step === 1 ? "Choose Avatar" : step === 2 ? "Your Details" : "Set Password"}
              </span>
            </div>
            <Stepper steps={STEPS} currentStep={step} variant="bar" data-testid="onboarding-step-indicator" />
          </div>

          {/* STEP 1: Enhanced Avatar Selection */}
          {step === 1 && (
            <div className="space-y-4">
              {/* Enhanced Gender selector */}
              <div>
                <p className="text-sm text-slate-900 mb-3" style={{ fontWeight: 700 }}>
                  Choose your identity
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {(["male", "female", "neutral"] as const).map(g => (
                    <button key={g} type="button" onClick={() => handleGenderChange(g)}
                      className={`group flex flex-col items-center gap-2 rounded-xl border-2 py-3 px-2 text-xs transition-all duration-300 ${
                        gender === g
                          ? "border-primary bg-gradient-to-br from-primary/5 to-purple-500/5 text-primary scale-105 shadow-lg"
                          : "border-slate-200 bg-white text-slate-600 hover:border-primary hover:bg-primary/5 hover:text-primary hover:scale-105"
                      }`} style={{ fontWeight: gender === g ? 700 : 600 }}>
                      <div className={`flex h-10 w-10 items-center justify-center rounded-2xl transition-all duration-300 ${
                        gender === g ? 'bg-primary/10 scale-110' : 'bg-slate-100 group-hover:bg-primary/10'
                      }`}>
                        <span className="text-xl">
                          {g === "male" ? "👨" : g === "female" ? "👩" : "🧑"}
                        </span>
                      </div>
                      <span className="capitalize">
                        {g === "male" ? "Male" : g === "female" ? "Female" : "Neutral"}
                      </span>
                      {gender === g && (
                        <CheckCircle2 className="h-4 w-4 text-primary" />
                      )}
                    </button>
                  ))}
                </div>
              </div>

              {/* Enhanced Avatar grid */}
              <div>
                <p className="text-sm text-slate-900 mb-3" style={{ fontWeight: 700 }}>
                  Pick your avatar
                </p>
                <div className="grid grid-cols-4 gap-2">
                  {currentAvatars.slice(0, 7).map(a => (
                    <button key={a.id} type="button" onClick={() => { setAvatarId(a.id); setCustomPhoto(null); }}
                      className={`group flex flex-col items-center gap-1 rounded-xl border-2 p-2 transition-all duration-300 ${
                        avatarId === a.id && !customPhoto
                          ? "border-primary bg-gradient-to-br from-primary/5 to-purple-500/5 shadow-lg scale-105"
                          : "border-slate-200 bg-white hover:border-primary hover:bg-primary/5 hover:scale-105"
                      }`}>
                      <div className="relative h-12 w-12 rounded-xl overflow-hidden bg-slate-100 ring-2 ring-white shadow-sm">
                        <img src={a.src} alt={a.label} className="h-full w-full" loading="lazy" />
                        {avatarId === a.id && !customPhoto && (
                          <div className="absolute inset-0 bg-primary/20 flex items-center justify-center">
                            <CheckCircle2 className="h-4 w-4 text-primary" />
                          </div>
                        )}
                      </div>
                      <span className="text-[10px] text-slate-600 text-center leading-tight" style={{ fontWeight: 600 }}>
                        {a.label.split(' ')[0]}
                      </span>
                    </button>
                  ))}

                  {/* Enhanced Upload custom photo */}
                  <label className={`group flex flex-col items-center gap-1 rounded-xl border-2 p-2 cursor-pointer transition-all duration-300 ${
                    customPhoto
                      ? "border-primary bg-gradient-to-br from-primary/5 to-purple-500/5 shadow-lg scale-105"
                      : "border-dashed border-slate-300 bg-slate-50 hover:border-primary hover:bg-primary/5 hover:scale-105"
                  }`}>
                    <input type="file" accept="image/*" className="hidden"
                      onChange={e => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        if (!file.type.startsWith("image/")) { setError("Only image files are allowed."); return; }
                        if (file.size > 3 * 1024 * 1024) { setError("Photo must be under 3MB"); return; }
                        const reader = new FileReader();
                        reader.onload = ev => setCustomPhoto(ev.target?.result as string);
                        reader.readAsDataURL(file);
                      }} />
                    <div className="relative h-12 w-12 rounded-xl overflow-hidden bg-slate-200 flex items-center justify-center ring-2 ring-white shadow-sm">
                      {customPhoto ? (
                        <>
                          <img src={customPhoto} alt="custom" className="h-full w-full object-cover" />
                          <div className="absolute inset-0 bg-primary/20 flex items-center justify-center">
                            <CheckCircle2 className="h-4 w-4 text-primary" />
                          </div>
                        </>
                      ) : (
                        <span className="text-xl">📷</span>
                      )}
                    </div>
                    <span className="text-[10px] text-slate-600 text-center leading-tight" style={{ fontWeight: 600 }}>
                      {customPhoto ? "Custom" : "Upload"}
                    </span>
                  </label>
                </div>
              </div>

              <Button onClick={() => goTo(2)} data-testid="begin-journey-btn"
                className="w-full h-12 rounded-xl text-sm gradient-brand border-0 shadow-brand hover:shadow-xl hover:scale-105 transition-all duration-300 gap-3 group" style={{ fontWeight: 700 }}>
                Continue Your Journey
                <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </Button>
            </div>
          )}

          {/* STEP 2: Details */}
          {step === 2 && (
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs text-slate-700" style={{ fontWeight: 600 }}>
                  Username <span className="text-slate-400 text-xs">(optional — stays anonymous)</span>
                </label>
                <Input value={displayName} onChange={e => setDisplayName(e.target.value)}
                  placeholder="e.g. calm_butterfly"
                  maxLength={30}
                  className="h-10 rounded-xl border-slate-200 bg-white text-sm focus:border-primary" />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-700" style={{ fontWeight: 600 }}>
                  Email <span className="text-slate-400 text-xs">(optional — for booking confirmations)</span>
                </label>
                <Input type="email" value={email} onChange={e => setEmail(e.target.value)}
                  placeholder="your@email.com"
                  className="h-10 rounded-xl border-slate-200 bg-white text-sm focus:border-primary" />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-700" style={{ fontWeight: 600 }}>
                  Mobile Number <span className="text-slate-400 text-xs">(optional — for OTP login)</span>
                </label>
                <Input type="tel" value={phone} onChange={e => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="h-10 rounded-xl border-slate-200 bg-white text-sm focus:border-primary" />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-700" style={{ fontWeight: 600 }}>Age group</label>
                <select value={ageGroup} onChange={e => setAgeGroup(e.target.value)}
                  className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-primary">
                  <option value="under18">Under 18</option>
                  <option value="18-24">18–24</option>
                  <option value="25-34">25–34</option>
                  <option value="35-44">35–44</option>
                  <option value="45+">45+</option>
                </select>
              </div>
              <div className="flex gap-3 pt-1">
                <Button variant="outline" onClick={() => goTo(1)} className="h-10 flex-1 rounded-xl text-xs border-slate-200" style={{ fontWeight: 600 }}>Back</Button>
                <Button onClick={() => goTo(3)} className="h-10 flex-1 rounded-xl text-xs gradient-brand border-0 shadow-brand hover:opacity-90 gap-2" style={{ fontWeight: 700 }}>
                  Continue <ArrowRight className="h-3 w-3" />
                </Button>
              </div>
            </div>
          )}

          {/* STEP 3: Password */}
          {step === 3 && (
            <div className="space-y-3">
              {/* Preview */}
              <div className="flex items-center gap-3 rounded-xl border-2 border-primary/20 bg-primary/5 px-3 py-2">
                <div className="h-10 w-10 shrink-0 rounded-xl overflow-hidden bg-slate-100">
                  {customPhoto ? (
                    <img src={customPhoto} alt="avatar" className="h-full w-full object-cover" />
                  ) : (
                    <img src={selectedAvatar.src} alt={selectedAvatar.label} className="h-full w-full" />
                  )}
                </div>
                <div>
                  <p className="text-xs text-slate-900" style={{ fontWeight: 700 }}>{displayName || "Anonymous"}</p>
                  <p className="text-[10px] text-slate-500">{ageGroup} · {email || "No email"}</p>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs text-slate-700" style={{ fontWeight: 600 }}>Password *</label>
                <div className="relative">
                  <Input type={showPass ? "text" : "password"} value={password}
                    onChange={e => setPassword(e.target.value)} placeholder="Min 6 characters" required
                    className="h-10 rounded-xl border-slate-200 bg-white pr-10 text-sm focus:border-primary" />
                  <button type="button" onClick={() => setShowPass(s => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                    {showPass ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                  </button>
                </div>
                {password && (
                  <div className="mt-1 space-y-1">
                    <div className="flex items-center gap-2">
                      <div className="flex flex-1 gap-1">
                        {[1,2,3,4].map(i => (
                          <div key={i} className={`h-1 flex-1 rounded-full transition-all ${i <= strength.score ? strength.color : "bg-slate-200"}`} />
                        ))}
                      </div>
                      <span className="text-[10px] text-slate-500" style={{ fontWeight: 600 }}>{strength.label}</span>
                    </div>
                    <div className="flex gap-3">
                      {[
                        { label: "6+ chars", test: password.length >= 6 },
                        { label: "Uppercase", test: /[A-Z]/.test(password) },
                        { label: "Number", test: /[0-9]/.test(password) },
                      ].map(r => (
                        <div key={r.label} className="flex items-center gap-1">
                          {r.test ? <CheckCircle2 className="h-2.5 w-2.5 text-emerald-500" /> : <XCircle className="h-2.5 w-2.5 text-slate-300" />}
                          <span className={`text-[9px] ${r.test ? "text-emerald-600" : "text-slate-400"}`}>{r.label}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className="mb-1 block text-xs text-slate-700" style={{ fontWeight: 600 }}>Confirm Password *</label>
                <div className="relative">
                  <Input type={showConfirm ? "text" : "password"} value={confirmPassword}
                    onChange={e => setConfirmPassword(e.target.value)} placeholder="Repeat password" required
                    className={`h-10 rounded-xl border-slate-200 bg-white pr-10 text-sm focus:border-primary ${
                      confirmPassword && confirmPassword !== password ? "border-red-300" : ""
                    }`} />
                  <button type="button" onClick={() => setShowConfirm(s => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                    {showConfirm ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                  </button>
                </div>
                {confirmPassword && confirmPassword !== password && (
                  <p className="mt-1 text-[10px] text-red-500">Passwords do not match</p>
                )}
              </div>

              {error && <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-[10px] text-red-600">{error}</p>}

              <div className="flex gap-3 pt-1">
                <Button variant="outline" onClick={() => goTo(2)} className="h-10 flex-1 rounded-xl text-xs border-slate-200" style={{ fontWeight: 600 }}>Back</Button>
                <Button onClick={handleSubmit} disabled={loading || password.length < 6 || password !== confirmPassword}
                  className="h-10 flex-1 rounded-xl text-xs gradient-brand border-0 shadow-brand hover:opacity-90 gap-2 disabled:opacity-40" style={{ fontWeight: 700 }}>
                  {loading ? "Creating..." : "Create Account"}
                </Button>
              </div>

              <p className="text-center text-[9px] text-slate-400">
                By creating an account, you agree to our Privacy Policy. Protected under DPDP Act 2023.
              </p>
              <div className="flex items-center gap-2 text-[9px] text-slate-400 justify-center">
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
