"use client";

import { useEffect, useState } from "react";
import Navbar from "@/components/layout/Navbar";
import PageContainer from "@/components/layout/PageContainer";
import AuthGuard from "@/components/auth/AuthGuard";
import { Button } from "@/components/ui/button";
import api from "@/lib/api";
import Link from "next/link";
import {
  Brain, Heart, Shield, AlertTriangle, Sparkles,
  ArrowRight, RefreshCw, CheckCircle2, Clock, Zap
} from "lucide-react";
import ProgressTracker from "@/components/care-path/ProgressTracker";
import CarePathInsights from "@/components/care-path/CarePathInsights";

type Recommendation = {
  _id: string;
  severityBand: string;
  urgencyBand: string;
  recommendationType: string;
  doctorCategorySuggested: string | null;
  aiReason: string;
  nextStep: string;
  nextStepUrl: string;
  inputScores: { phq9: number; gad7: number; stress: number; moodAvg: number; riskLevel: string };
  createdAt: string;
  progress?: Array<{
    action: string;
    notes: string;
    completedAt: string;
  }>;
};

const SEVERITY_CONFIG: Record<string, { color: string; bg: string; border: string; icon: React.ReactNode; label: string }> = {
  minimal: { color: "text-emerald-700", bg: "bg-emerald-50", border: "border-emerald-200", icon: <CheckCircle2 className="h-5 w-5 text-emerald-500" />, label: "Minimal" },
  mild:    { color: "text-amber-700",   bg: "bg-amber-50",   border: "border-amber-200",   icon: <Heart className="h-5 w-5 text-amber-500" />,       label: "Mild" },
  moderate:{ color: "text-orange-700",  bg: "bg-orange-50",  border: "border-orange-200",  icon: <Brain className="h-5 w-5 text-orange-500" />,       label: "Moderate" },
  severe:  { color: "text-red-700",     bg: "bg-red-50",     border: "border-red-200",     icon: <Shield className="h-5 w-5 text-red-500" />,         label: "Severe" },
  critical:{ color: "text-red-900",     bg: "bg-red-100",    border: "border-red-400",     icon: <AlertTriangle className="h-5 w-5 text-red-600" />,  label: "Critical" },
};

const REC_LABEL: Record<string, string> = {
  ai_self_help: "AI Self-Help",
  counselor: "Counselor",
  psychologist: "Psychologist",
  clinical_psychologist: "Clinical Psychologist",
  psychiatrist: "Psychiatrist",
  urgent_support: "Urgent Support",
};

export default function CarePathPage() {
  const [rec, setRec] = useState<Recommendation | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  const load = async () => {
    try {
      const res = await api.get("/care-path/latest");
      setRec(res.data.data.recommendation);
    } catch { /* silent */ }
    finally { setLoading(false); }
  };

  const generate = async () => {
    setGenerating(true);
    try {
      const res = await api.post("/care-path/generate");
      setRec(res.data.data.recommendation);
    } catch { /* silent */ }
    finally { setGenerating(false); }
  };

  useEffect(() => { load(); }, []);

  const cfg = rec ? (SEVERITY_CONFIG[rec.severityBand] || SEVERITY_CONFIG.minimal) : null;

  return (
    <AuthGuard>
      <main className="min-h-screen bg-slate-50/50 pb-16">
        <Navbar />
        <PageContainer>
          <div className="mx-auto max-w-2xl py-6 space-y-5">
            {/* Header */}
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-lg text-slate-900" style={{ fontWeight: 800 }}>Your Care Path</h1>
                <p className="text-xs text-slate-500">Personalized support recommendation based on your assessments and mood</p>
              </div>
              <Button onClick={generate} disabled={generating} size="sm"
                className="h-8 rounded-xl px-4 text-xs gradient-brand border-0 shadow-brand hover:opacity-90 gap-1.5" style={{ fontWeight: 700 }}>
                {generating ? <><RefreshCw className="h-3 w-3 animate-spin" /> Analyzing...</> : <><Sparkles className="h-3 w-3" /> Refresh</>}
              </Button>
            </div>

            {loading ? (
              <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="card h-24 skeleton" />)}</div>
            ) : !rec ? (
              <div className="card p-10 text-center">
                <Brain className="h-12 w-12 text-slate-300 mx-auto mb-4" />
                <p className="text-sm text-slate-700 mb-2" style={{ fontWeight: 700 }}>No care path yet</p>
                <p className="text-xs text-slate-400 mb-5">Take a PHQ-9 or GAD-7 assessment first, then generate your personalized care path recommendation.</p>
                <div className="flex flex-col gap-3 items-center">
                  <Link href="/assessment">
                    <Button className="h-9 rounded-xl px-6 text-sm gradient-brand border-0 shadow-brand hover:opacity-90" style={{ fontWeight: 700 }}>
                      Take Assessment First
                    </Button>
                  </Link>
                  <Button variant="outline" onClick={generate} disabled={generating}
                    className="h-9 rounded-xl px-6 text-sm border-slate-200" style={{ fontWeight: 600 }}>
                    {generating ? "Analyzing..." : "Generate Based on Mood Data"}
                  </Button>
                </div>
              </div>
            ) : (
              <>
                {/* Care Path Insights */}
                <CarePathInsights />

                {/* Main recommendation card */}
                <div className={`card p-6 border-2 ${cfg?.border}`}>
                  <div className={`mb-4 inline-flex items-center gap-2 rounded-full border px-3 py-1.5 ${cfg?.bg} ${cfg?.border}`}>
                    {cfg?.icon}
                    <span className={`text-sm ${cfg?.color}`} style={{ fontWeight: 700 }}>
                      {cfg?.label} — {REC_LABEL[rec.recommendationType]}
                    </span>
                  </div>

                  <p className="text-sm text-slate-700 leading-relaxed mb-4">{rec.aiReason}</p>

                  {/* Urgency badge */}
                  <div className="flex items-center gap-2 mb-5">
                    <Clock className="h-3.5 w-3.5 text-slate-400" />
                    <span className="text-xs text-slate-500">
                      Urgency: <span className="capitalize" style={{ fontWeight: 600 }}>{rec.urgencyBand}</span>
                    </span>
                    <span className="text-xs text-slate-400">·</span>
                    <span className="text-xs text-slate-400">
                      Generated {new Date(rec.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                    </span>
                  </div>

                  {/* Next step CTA */}
                  <Link href={rec.nextStepUrl.startsWith("/") ? rec.nextStepUrl : "/doctors"}>
                    <Button className="w-full h-10 rounded-xl text-sm gradient-brand border-0 shadow-brand hover:opacity-90 gap-2" style={{ fontWeight: 700 }}>
                      {rec.nextStep} <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>

                  {/* Emergency resources for critical */}
                  {rec.severityBand === "critical" && (
                    <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4">
                      <p className="text-xs text-red-800 mb-2" style={{ fontWeight: 700 }}>Emergency Helplines (India)</p>
                      <div className="space-y-1">
                        {[
                          { name: "iCall", number: "9152987821" },
                          { name: "Vandrevala Foundation", number: "1860-2662-345" },
                          { name: "Emergency", number: "112" },
                        ].map(h => (
                          <a key={h.name} href={`tel:${h.number}`} className="flex items-center justify-between text-xs text-red-700 hover:text-red-900">
                            <span>{h.name}</span>
                            <span style={{ fontWeight: 700 }}>{h.number}</span>
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Progress Tracker */}
                <ProgressTracker
                  recommendationType={rec.recommendationType}
                  progress={rec.progress || []}
                  onUpdate={load}
                />

                {/* Input scores summary */}
                <div className="card p-5">
                  <p className="text-sm text-slate-900 mb-3" style={{ fontWeight: 700 }}>Based on your data</p>
                  <div className="grid grid-cols-3 gap-3">
                    {[
                      { label: "PHQ-9", value: rec.inputScores.phq9, max: 27, color: "text-violet-600" },
                      { label: "GAD-7", value: rec.inputScores.gad7, max: 21, color: "text-blue-600" },
                      { label: "Mood Avg", value: rec.inputScores.moodAvg, max: 10, color: "text-emerald-600" },
                    ].map(s => (
                      <div key={s.label} className="rounded-xl bg-slate-50 border border-slate-100 p-3 text-center">
                        <p className="text-[10px] text-slate-400 uppercase tracking-wide mb-1" style={{ fontWeight: 600 }}>{s.label}</p>
                        <p className={`text-xl ${s.color}`} style={{ fontWeight: 900 }}>
                          {s.value}<span className="text-xs text-slate-400">/{s.max}</span>
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Care path options */}
                <div className="card p-5">
                  <p className="text-sm text-slate-900 mb-3" style={{ fontWeight: 700 }}>All support options</p>
                  <div className="space-y-2">
                    {[
                      { type: "ai_self_help", label: "AI Self-Help", desc: "Free · Unlimited AI chat, mood tracking", href: "/chat", icon: <Zap className="h-4 w-4 text-violet-500" /> },
                      { type: "counselor", label: "Book a Counselor", desc: "₹299–499/session · Mild concerns", href: "/doctors?category=counselor", icon: <Heart className="h-4 w-4 text-emerald-500" /> },
                      { type: "psychologist", label: "Book a Psychologist", desc: "₹499–799/session · Moderate concerns", href: "/doctors?category=psychologist", icon: <Brain className="h-4 w-4 text-blue-500" /> },
                      { type: "clinical_psychologist", label: "Clinical Psychologist", desc: "₹799–1499/session · Complex conditions", href: "/doctors?category=clinical_psychologist", icon: <Shield className="h-4 w-4 text-amber-500" /> },
                      { type: "urgent_support", label: "Urgent Support", desc: "Crisis helplines · Immediate help", href: "/therapist", icon: <AlertTriangle className="h-4 w-4 text-red-500" /> },
                    ].map(opt => {
                      const isRec = opt.type === rec.recommendationType;
                      return (
                        <Link key={opt.type} href={opt.href}>
                          <div className={`flex items-center gap-3 rounded-xl border p-3 transition-all hover:shadow-sm cursor-pointer ${isRec ? "border-primary/30 bg-primary/5" : "border-slate-100 bg-slate-50 hover:border-slate-200"}`}>
                            <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${isRec ? "bg-white" : "bg-white border border-slate-200"}`}>
                              {opt.icon}
                            </div>
                            <div className="flex-1">
                              <div className="flex items-center gap-2">
                                <p className="text-xs text-slate-900" style={{ fontWeight: 700 }}>{opt.label}</p>
                                {isRec && <span className="rounded-full bg-primary px-1.5 py-0.5 text-[9px] text-white" style={{ fontWeight: 700 }}>Recommended</span>}
                              </div>
                              <p className="text-[10px] text-slate-500">{opt.desc}</p>
                            </div>
                            <ArrowRight className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </div>

                <p className="text-center text-[10px] text-slate-400 leading-relaxed">
                  This is a support recommendation, not a medical diagnosis. Always consult a qualified professional for clinical concerns.
                </p>
              </>
            )}
          </div>
        </PageContainer>
      </main>
    </AuthGuard>
  );
}
