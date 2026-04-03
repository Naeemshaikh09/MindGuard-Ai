"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { registerUser } from "@/lib/auth";

const AVATARS = ["🦋", "🌟", "🌈", "🎭", "🌻", "🐬", "🦉", "🌙", "🔥", "💎"];

type ProfileSetupProps = { onBack: () => void; onNext?: () => void };

export default function ProfileSetup({ onBack, onNext }: ProfileSetupProps) {
  const router = useRouter();
  const [avatar, setAvatar] = useState("🦋");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [ageGroup, setAgeGroup] = useState("18-24");
  const [language, setLanguage] = useState("en");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) { setError("Password must be at least 6 characters."); return; }
    setLoading(true);
    setError("");
    try {
      await registerUser({
        displayName: displayName.trim() || `anonymous_${Date.now()}`,
        avatar, ageGroup, gender: "prefer_not_to_say", password, email: email.trim() || undefined,
      });
      if (onNext) onNext();
      else router.push("/assessment");
    } catch (err: any) {
      setError(err?.response?.data?.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl">
      <div className="card p-8 md:p-10">
        <h2 className="mb-1 text-2xl text-slate-900" style={{ fontWeight: 800 }}>Create your profile</h2>
        <p className="mb-6 text-sm text-slate-500">Anonymous by default — no real name needed.</p>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Avatar */}
          <div>
            <label className="mb-2 block text-xs text-slate-700" style={{ fontWeight: 600 }}>Choose an avatar</label>
            <div className="flex flex-wrap gap-2">
              {AVATARS.map(a => (
                <button key={a} type="button" onClick={() => setAvatar(a)}
                  className={`flex h-11 w-11 items-center justify-center rounded-xl border-2 text-xl transition-all ${
                    avatar === a ? "border-primary bg-primary/5 shadow-sm" : "border-slate-200 bg-white hover:border-slate-300"
                  }`}>
                  {a}
                </button>
              ))}
            </div>
          </div>

          {/* Display name */}
          <div>
            <label className="mb-1.5 block text-xs text-slate-700" style={{ fontWeight: 600 }}>Display name <span className="text-slate-400">(optional)</span></label>
            <Input value={displayName} onChange={e => setDisplayName(e.target.value)}
              placeholder="e.g. anonymous_butterfly"
              className="h-10 rounded-lg border-slate-200 bg-slate-50 text-sm focus:bg-white" />
            <p className="mt-1 text-xs text-slate-400">Leave blank for a random anonymous name.</p>
          </div>

          {/* Email (optional) */}
          <div>
            <label className="mb-1.5 block text-xs text-slate-700" style={{ fontWeight: 600 }}>Email <span className="text-slate-400">(optional — for session reminders)</span></label>
            <Input type="email" value={email} onChange={e => setEmail(e.target.value)}
              placeholder="your@email.com"
              className="h-10 rounded-lg border-slate-200 bg-slate-50 text-sm focus:bg-white" />
            <p className="mt-1 text-xs text-slate-400">Used only for booking confirmations and session summaries. Never shared.</p>
          </div>

          {/* Age + Language */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs text-slate-700" style={{ fontWeight: 600 }}>Age group</label>
              <select value={ageGroup} onChange={e => setAgeGroup(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-700 outline-none focus:bg-white focus:border-primary transition-colors">
                <option value="under18">Under 18</option>
                <option value="18-24">18–24</option>
                <option value="25-34">25–34</option>
                <option value="35-44">35–44</option>
                <option value="45+">45+</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-slate-700" style={{ fontWeight: 600 }}>Preferred language</label>
              <select value={language} onChange={e => setLanguage(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-700 outline-none focus:bg-white focus:border-primary transition-colors">
                <option value="en">English</option>
                <option value="hi">हिंदी (Hindi)</option>
                <option value="mr">मराठी (Marathi)</option>
              </select>
            </div>
          </div>

          {/* Password */}
          <div>
            <label className="mb-1.5 block text-xs text-slate-700" style={{ fontWeight: 600 }}>Password</label>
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

          {/* Preview */}
          <div className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50 px-4 py-3">
            <span className="text-2xl">{avatar}</span>
            <div>
              <p className="text-xs text-slate-900" style={{ fontWeight: 700 }}>{displayName || "Anonymous"}</p>
              <p className="text-xs text-slate-400">{ageGroup} · {language === "en" ? "English" : language === "hi" ? "Hindi" : "Marathi"}</p>
            </div>
          </div>

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-600" style={{ fontWeight: 500 }}>{error}</div>
          )}

          <div className="flex gap-3 pt-2">
            <Button type="button" variant="outline" onClick={onBack} className="h-11 flex-1 rounded-xl text-sm border-slate-200" style={{ fontWeight: 600 }}>Back</Button>
            <Button type="submit" disabled={loading} className="h-11 flex-1 rounded-xl text-sm gradient-brand border-0 shadow-brand hover:opacity-90 gap-2" style={{ fontWeight: 700 }}>
              {loading ? "Creating..." : "Continue"}
              {!loading && <ArrowRight className="h-4 w-4" />}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
