"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ArrowRight, ArrowLeft, CheckCircle2 } from "lucide-react";
import api from "@/lib/api";

const ISSUE_CATEGORIES = [
  { id: "anxiety", label: "Anxiety", emoji: "😰" },
  { id: "stress", label: "Stress", emoji: "😤" },
  { id: "depression", label: "Depression", emoji: "😔" },
  { id: "panic", label: "Panic Attacks", emoji: "💨" },
  { id: "relationship", label: "Relationship Issues", emoji: "💔" },
  { id: "academic_pressure", label: "Academic Pressure", emoji: "📚" },
  { id: "sleep_issues", label: "Sleep Issues", emoji: "😴" },
  { id: "work_stress", label: "Work Stress", emoji: "💼" },
  { id: "trauma", label: "Trauma / PTSD", emoji: "🌪️" },
  { id: "grief", label: "Grief / Loss", emoji: "🕊️" },
  { id: "other", label: "Other", emoji: "💭" },
];

type Props = { step: 4 | 5; onBack: () => void; onNext: () => void };

export default function OnboardingExtended({ step, onBack, onNext }: Props) {
  const router = useRouter();
  const [issueCategory, setIssueCategory] = useState<string[]>([]);
  const [urgencyLevel, setUrgencyLevel] = useState("moderate");
  const [sessionPreference, setSessionPreference] = useState("video");
  const [budgetRange, setBudgetRange] = useState("300_500");
  const [doctorGenderPreference, setDoctorGenderPreference] = useState("no_preference");
  const [priorTherapyHistory, setPriorTherapyHistory] = useState(false);
  const [workStatus, setWorkStatus] = useState("other");
  const [city, setCity] = useState("");
  const [saving, setSaving] = useState(false);

  const toggleIssue = (id: string) => {
    setIssueCategory(prev =>
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const handleFinish = async () => {
    setSaving(true);
    try {
      await api.put("/auth/onboarding", {
        issueCategory, urgencyLevel, sessionPreference, budgetRange,
        doctorGenderPreference, priorTherapyHistory, workStatus, city,
      });
      // Check if user already has assessment scores → redirect to results
      try {
        const res = await api.get("/assessment/latest");
        const { PHQ9, GAD7 } = res.data.data;
        if (PHQ9 || GAD7) {
          router.push("/assessment/results");
          return;
        }
      } catch { /* no scores yet */ }
      router.push("/assessment");
    } catch {
      router.push("/assessment");
    } finally {
      setSaving(false);
    }
  };

  if (step === 4) return (
    <div className="mx-auto max-w-2xl">
      <div className="card p-8">
        <h2 className="mb-1 text-xl text-slate-900" style={{ fontWeight: 800 }}>What brings you here?</h2>
        <p className="mb-6 text-sm text-slate-500">Select all that apply. This helps us match you with the right support.</p>

        {/* Issue categories */}
        <div className="mb-6">
          <label className="mb-3 block text-xs text-slate-700 uppercase tracking-wide" style={{ fontWeight: 600 }}>I'm dealing with</label>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {ISSUE_CATEGORIES.map(cat => (
              <button key={cat.id} type="button" onClick={() => toggleIssue(cat.id)}
                className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-xs transition-all ${
                  issueCategory.includes(cat.id)
                    ? "border-primary bg-primary/5 text-primary"
                    : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                }`} style={{ fontWeight: issueCategory.includes(cat.id) ? 700 : 500 }}>
                <span className="text-base">{cat.emoji}</span>
                <span>{cat.label}</span>
                {issueCategory.includes(cat.id) && <CheckCircle2 className="ml-auto h-3.5 w-3.5 shrink-0" />}
              </button>
            ))}
          </div>
        </div>

        {/* Urgency */}
        <div className="mb-6">
          <label className="mb-3 block text-xs text-slate-700 uppercase tracking-wide" style={{ fontWeight: 600 }}>How urgent do you feel your need is?</label>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              { id: "low", label: "Just exploring", color: "text-emerald-600 border-emerald-200 bg-emerald-50" },
              { id: "moderate", label: "Need support soon", color: "text-amber-600 border-amber-200 bg-amber-50" },
              { id: "high", label: "Struggling daily", color: "text-orange-600 border-orange-200 bg-orange-50" },
              { id: "crisis", label: "In crisis now", color: "text-red-600 border-red-200 bg-red-50" },
            ].map(u => (
              <button key={u.id} type="button" onClick={() => setUrgencyLevel(u.id)}
                className={`rounded-xl border px-3 py-2.5 text-xs transition-all ${
                  urgencyLevel === u.id ? u.color : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                }`} style={{ fontWeight: urgencyLevel === u.id ? 700 : 500 }}>
                {u.label}
              </button>
            ))}
          </div>
          {urgencyLevel === "crisis" && (
            <div className="mt-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
              If you're in immediate danger, please call <strong>iCall: 9152987821</strong> or <strong>Emergency: 112</strong>
            </div>
          )}
        </div>

        {/* Work status */}
        <div className="mb-6">
          <label className="mb-3 block text-xs text-slate-700 uppercase tracking-wide" style={{ fontWeight: 600 }}>I am currently</label>
          <div className="flex flex-wrap gap-2">
            {[
              { id: "student", label: "Student" },
              { id: "employed", label: "Employed" },
              { id: "self_employed", label: "Self-employed" },
              { id: "unemployed", label: "Unemployed" },
              { id: "other", label: "Other" },
            ].map(w => (
              <button key={w.id} type="button" onClick={() => setWorkStatus(w.id)}
                className={`rounded-full border px-4 py-1.5 text-xs transition-all ${
                  workStatus === w.id ? "bg-primary text-white border-primary" : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                }`} style={{ fontWeight: workStatus === w.id ? 700 : 500 }}>
                {w.label}
              </button>
            ))}
          </div>
        </div>

        {/* City */}
        <div className="mb-6">
          <label className="mb-1.5 block text-xs text-slate-700 uppercase tracking-wide" style={{ fontWeight: 600 }}>City <span className="text-slate-400 normal-case">(optional)</span></label>
          <input value={city} onChange={e => setCity(e.target.value)}
            placeholder="e.g. Mumbai, Delhi, Bangalore..."
            className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-700 outline-none focus:border-primary focus:bg-white transition-colors" />
        </div>

        <div className="flex gap-3">
          <Button type="button" variant="outline" onClick={onBack} className="h-11 flex-1 rounded-xl text-sm border-slate-200" style={{ fontWeight: 600 }}>
            <ArrowLeft className="mr-1.5 h-4 w-4" /> Back
          </Button>
          <Button type="button" onClick={onNext} className="h-11 flex-1 rounded-xl text-sm gradient-brand border-0 shadow-brand hover:opacity-90 gap-2" style={{ fontWeight: 700 }}>
            Continue <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );

  // Step 5 — Session preferences
  return (
    <div className="mx-auto max-w-2xl">
      <div className="card p-8">
        <h2 className="mb-1 text-xl text-slate-900" style={{ fontWeight: 800 }}>Your preferences</h2>
        <p className="mb-6 text-sm text-slate-500">Help us find the perfect therapist for you.</p>

        {/* Session mode */}
        <div className="mb-6">
          <label className="mb-3 block text-xs text-slate-700 uppercase tracking-wide" style={{ fontWeight: 600 }}>Preferred session mode</label>
          <div className="grid grid-cols-3 gap-3">
            {[
              { id: "video", label: "Video Call", emoji: "📹", desc: "Face-to-face online" },
              { id: "audio", label: "Voice Call", emoji: "📞", desc: "Audio only" },
              { id: "chat", label: "Text Chat", emoji: "💬", desc: "Written messages" },
            ].map(m => (
              <button key={m.id} type="button" onClick={() => setSessionPreference(m.id)}
                className={`rounded-xl border p-4 text-center transition-all ${
                  sessionPreference === m.id ? "border-primary bg-primary/5" : "border-slate-200 bg-white hover:border-slate-300"
                }`}>
                <div className="text-2xl mb-1">{m.emoji}</div>
                <p className="text-xs text-slate-900" style={{ fontWeight: sessionPreference === m.id ? 700 : 600 }}>{m.label}</p>
                <p className="text-[10px] text-slate-400">{m.desc}</p>
              </button>
            ))}
          </div>
        </div>

        {/* Budget */}
        <div className="mb-6">
          <label className="mb-3 block text-xs text-slate-700 uppercase tracking-wide" style={{ fontWeight: 600 }}>Budget per session</label>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              { id: "under_300", label: "Under ₹300" },
              { id: "300_500", label: "₹300–500" },
              { id: "500_800", label: "₹500–800" },
              { id: "above_800", label: "₹800+" },
            ].map(b => (
              <button key={b.id} type="button" onClick={() => setBudgetRange(b.id)}
                className={`rounded-xl border px-3 py-2.5 text-xs transition-all ${
                  budgetRange === b.id ? "border-primary bg-primary/5 text-primary" : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                }`} style={{ fontWeight: budgetRange === b.id ? 700 : 500 }}>
                {b.label}
              </button>
            ))}
          </div>
        </div>

        {/* Doctor gender preference */}
        <div className="mb-6">
          <label className="mb-3 block text-xs text-slate-700 uppercase tracking-wide" style={{ fontWeight: 600 }}>Therapist gender preference <span className="text-slate-400 normal-case">(optional)</span></label>
          <div className="flex gap-2">
            {[
              { id: "no_preference", label: "No preference" },
              { id: "female", label: "Female therapist" },
              { id: "male", label: "Male therapist" },
            ].map(g => (
              <button key={g.id} type="button" onClick={() => setDoctorGenderPreference(g.id)}
                className={`rounded-full border px-4 py-1.5 text-xs transition-all ${
                  doctorGenderPreference === g.id ? "bg-primary text-white border-primary" : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                }`} style={{ fontWeight: doctorGenderPreference === g.id ? 700 : 500 }}>
                {g.label}
              </button>
            ))}
          </div>
        </div>

        {/* Prior therapy */}
        <div className="mb-6">
          <label className="mb-3 block text-xs text-slate-700 uppercase tracking-wide" style={{ fontWeight: 600 }}>Have you been to therapy before?</label>
          <div className="flex gap-3">
            {[{ val: true, label: "Yes, I have" }, { val: false, label: "No, first time" }].map(p => (
              <button key={String(p.val)} type="button" onClick={() => setPriorTherapyHistory(p.val)}
                className={`flex-1 rounded-xl border py-3 text-sm transition-all ${
                  priorTherapyHistory === p.val ? "border-primary bg-primary/5 text-primary" : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                }`} style={{ fontWeight: priorTherapyHistory === p.val ? 700 : 500 }}>
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex gap-3">
          <Button type="button" variant="outline" onClick={onBack} className="h-11 flex-1 rounded-xl text-sm border-slate-200" style={{ fontWeight: 600 }}>
            <ArrowLeft className="mr-1.5 h-4 w-4" /> Back
          </Button>
          <Button type="button" onClick={handleFinish} disabled={saving}
            className="h-11 flex-1 rounded-xl text-sm gradient-brand border-0 shadow-brand hover:opacity-90 gap-2" style={{ fontWeight: 700 }}>
            {saving ? "Saving..." : "Start Assessment"} {!saving && <ArrowRight className="h-4 w-4" />}
          </Button>
        </div>
      </div>
    </div>
  );
}
