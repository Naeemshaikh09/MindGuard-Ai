"use client";

import { useEffect, useState, Suspense } from "react";
import Navbar from "@/components/layout/Navbar";
import PageContainer from "@/components/layout/PageContainer";
import AuthGuard from "@/components/auth/AuthGuard";
import { Button } from "@/components/ui/button";
import api from "@/lib/api";
import Link from "next/link";
import { toast } from "@/lib/toast";
import {
  Brain, Heart, AlertTriangle, CheckCircle2, ArrowRight,
  Star, MessageSquare, Sparkles, TrendingUp, Shield
} from "lucide-react";
import NextActionCard from "@/components/common/NextActionCard";
import CrisisBanner from "@/components/common/CrisisBanner";
import ProgressChart from "@/components/assessment/ProgressChart";

type Doctor = {
  _id: string; name: string; category: string; degree: string;
  specializations: string[]; languages: string[]; rating: number;
  reviewCount: number; sessionFees: { thirtyMin: number };
  verificationStatus: string; yearsOfExperience: number;
};

const CARE_PATHS = [
  { id: "ai_support", label: "Continue with AI Support", icon: Brain, color: "text-violet-600 bg-violet-50 border-violet-200", desc: "Free · Unlimited AI chat, mood tracking, assessments", href: "/chat" },
  { id: "counselor", label: "Book a Counselor", icon: Heart, color: "text-emerald-600 bg-emerald-50 border-emerald-200", desc: "₹299–499/session · Mild to moderate concerns", href: "/doctors?category=counselor" },
  { id: "psychologist", label: "Book a Psychologist", icon: TrendingUp, color: "text-blue-600 bg-blue-50 border-blue-200", desc: "₹499–799/session · Moderate to severe concerns", href: "/doctors?category=psychologist" },
  { id: "clinical", label: "Clinical Psychologist", icon: Shield, color: "text-amber-600 bg-amber-50 border-amber-200", desc: "₹799–1499/session · Complex or chronic conditions", href: "/doctors?category=clinical_psychologist" },
  { id: "urgent", label: "Urgent Support", icon: AlertTriangle, color: "text-red-600 bg-red-50 border-red-200", desc: "Crisis helplines · Immediate help available", href: "/resources" },
];

const SEVERITY_COLOR: Record<string, string> = {
  minimal: "text-emerald-600 bg-emerald-50 border-emerald-200",
  mild: "text-amber-600 bg-amber-50 border-amber-200",
  moderate: "text-orange-600 bg-orange-50 border-orange-200",
  moderately_severe: "text-red-600 bg-red-50 border-red-200",
  severe: "text-red-700 bg-red-100 border-red-300",
};

function getRecommendedPath(phqSeverity: string, gadSeverity: string): string {
  const severities = [phqSeverity, gadSeverity];
  if (severities.includes("severe") || severities.includes("moderately_severe")) return "clinical";
  if (severities.includes("moderate")) return "psychologist";
  if (severities.includes("mild")) return "counselor";
  return "ai_support";
}

export default function AssessmentResultsPage() {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div>}>
      <AssessmentResultsContent />
    </Suspense>
  );
}

function AssessmentResultsContent() {
  const [phq9, setPhq9] = useState<any>(null);
  const [gad7, setGad7] = useState<any>(null);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [loading, setLoading] = useState(true);
  // Supplementary scores from localStorage (stress/sleep/burnout)
  const [supplementary, setSupplementary] = useState<{ stress: number; sleep: number; burnout: number } | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("mg_supplementary_scores");
      if (raw) {
        const parsed = JSON.parse(raw);
        // Only show if taken within the last 2 hours (same session)
        const age = Date.now() - new Date(parsed.takenAt).getTime();
        if (age < 2 * 60 * 60 * 1000) setSupplementary(parsed);
      }
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    const load = async () => {
      try {
        const [assessRes, doctorRes] = await Promise.allSettled([
          api.get("/assessment/latest"),
          api.get("/doctors/match"),
        ]);

        if (assessRes.status === "fulfilled") {
          setPhq9(assessRes.value.data.data.PHQ9);
          setGad7(assessRes.value.data.data.GAD7);
        }
        if (doctorRes.status === "fulfilled") {
          setDoctors(doctorRes.value.data.data.doctors?.slice(0, 3) || []);
        }

        // Auto-generate care path recommendation after assessment (fire-and-forget)
        api.post("/care-path/generate").catch(() => {});
      } catch { /* silent */ }
      finally { setLoading(false); }
    };
    load();
  }, []);

  const recommendedPath = getRecommendedPath(phq9?.severity || "minimal", gad7?.severity || "minimal");
  const phqScore = phq9?.totalScore ?? 0;
  const gadScore = gad7?.totalScore ?? 0;
  // Clamp wellness between 0–100 and handle NaN
  const rawWellness = 100 - (phqScore / 27) * 50 - (gadScore / 21) * 50;
  const wellness = Math.max(0, Math.min(100, isNaN(rawWellness) ? 50 : rawWellness));

  return (
    <AuthGuard>
      <main className="min-h-screen bg-slate-50/50 pb-16" data-testid="assessment-results-page">
        <Navbar />
        <PageContainer>
          <div className="py-6">
            <div className="mb-5 text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50">
                <CheckCircle2 className="h-6 w-6 text-emerald-500" />
              </div>
              <h1 className="text-xl text-slate-900 mb-1" style={{ fontWeight: 800 }}>Your Assessment Results</h1>
              <p className="text-sm text-slate-500">Based on your responses, here's your personalized care path.</p>
              <div className="mt-2 flex items-center justify-center gap-3 text-[10px] text-slate-400">
                <span>🔒 Private & encrypted</span>
                <span>·</span>
                <span>🧠 Clinically validated</span>
                <span>·</span>
                <span>📋 PHQ-9 + GAD-7</span>
              </div>
              <div className="mt-3 flex items-center justify-center gap-2">
                <button onClick={async () => {
                  try {
                    await api.put("/auth/privacy", { reportSharingEnabled: true });
                    toast.success("Results will be shared with your assigned therapist.");
                  } catch { toast.error("Failed to update sharing preference."); }
                }} className="flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs text-emerald-700 hover:bg-emerald-100 transition-colors" style={{ fontWeight: 600 }}>
                  🩺 Share with my therapist
                </button>
                <a href="/progress" className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-50 transition-colors" style={{ fontWeight: 600 }}>
                  📈 View history
                </a>
              </div>
            </div>

            {loading ? (
              <div data-testid="results-loading" className="space-y-3">{[1,2,3].map(i => <div key={i} className="card h-24 skeleton" />)}</div>
            ) : !phq9 && !gad7 ? (
              <div data-testid="results-empty" className="card p-10 text-center max-w-sm mx-auto">
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100">
                  <Brain className="h-7 w-7 text-slate-400" />
                </div>
                <h2 className="text-base text-slate-900 mb-2" style={{ fontWeight: 700 }}>No assessment results yet</h2>
                <p className="text-xs text-slate-500 mb-5">Complete a PHQ-9 and GAD-7 assessment to see your personalized results and care path.</p>
                <Link href="/assessment">
                  <Button className="w-full h-10 rounded-xl text-sm gradient-brand border-0 shadow-brand hover:opacity-90" style={{ fontWeight: 700 }}>
                    Take Assessment <ArrowRight className="ml-1.5 h-4 w-4" />
                  </Button>
                </Link>
              </div>
            ) : (
              <div data-testid="results-content" className="space-y-5">
                {/* Crisis escalation — show prominently when severe scores detected */}
                {(phq9?.severity === "severe" || phq9?.severity === "moderately_severe" ||
                  gad7?.severity === "severe" || gad7?.severity === "moderately_severe") && (
                  <CrisisBanner variant="emergency" />
                )}

                {/* Next Recommended Action — top priority per design spec §10 */}
                <NextActionCard
                  phq9Severity={phq9?.severity}
                  gad7Severity={gad7?.severity}
                  hasUpcomingSession={false}
                  data-testid="results-next-action"
                />

                <div className="grid gap-5 lg:grid-cols-2">
                {/* Left: Scores */}
                <div className="space-y-4">
                  {/* Score cards — all 5 assessments */}
                  <div className="grid grid-cols-3 gap-3">
                    {[
                      { label: "PHQ-9", score: phqScore, max: 27, severity: phq9?.severity || "minimal", desc: "Depression" },
                      { label: "GAD-7", score: gadScore, max: 21, severity: gad7?.severity || "minimal", desc: "Anxiety" },
                      { label: "Wellness", score: Math.round(wellness), max: 100, severity: wellness >= 75 ? "minimal" : wellness >= 50 ? "mild" : "moderate", desc: "Overall" },
                    ].map(r => (
                      <div key={r.label} className="card p-4 text-center">
                        <p className="text-[10px] text-slate-400 uppercase tracking-wide mb-1" style={{ fontWeight: 600 }}>{r.label}</p>
                        <p className="text-xs text-slate-400 mb-1">{r.desc}</p>
                        <p className="text-2xl text-slate-900" style={{ fontWeight: 900 }}>
                          {r.score}<span className="text-xs text-slate-400">/{r.max}</span>
                        </p>
                        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                          <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${(r.score / r.max) * 100}%` }} />
                        </div>
                        <span className={`mt-2 inline-block rounded-full border px-2 py-0.5 text-[10px] capitalize ${SEVERITY_COLOR[r.severity] || SEVERITY_COLOR.minimal}`} style={{ fontWeight: 600 }}>
                          {r.severity?.replace("_", " ")}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Wellness score bar */}
                  <div className="card p-4">
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-xs text-slate-700" style={{ fontWeight: 700 }}>Overall Wellness Score</p>
                      <span className="text-sm text-primary" style={{ fontWeight: 800 }}>{Math.round(wellness)}/100</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div className="h-full rounded-full gradient-brand transition-all duration-1000" style={{ width: `${wellness}%` }} />
                    </div>
                    <div className="mt-1.5 flex justify-between text-[10px] text-slate-400">
                      <span>Needs Attention</span><span>Moderate</span><span>Good</span><span>Excellent</span>
                    </div>
                  </div>

                  {/* Supplementary scores — stress/sleep/burnout from this session */}
                  {supplementary && (
                    <div className="card p-4">
                      <p className="text-xs text-slate-700 mb-3" style={{ fontWeight: 700 }}>Supplementary Scores</p>
                      <div className="grid grid-cols-3 gap-2">
                        {[
                          { label: "Stress", score: supplementary.stress, max: 12, barColor: "bg-amber-400" },
                          { label: "Sleep",  score: supplementary.sleep,  max: 12, barColor: "bg-sky-400" },
                          { label: "Burnout",score: supplementary.burnout,max: 12, barColor: "bg-rose-400" },
                        ].map(s => (
                          <div key={s.label} className="rounded-xl bg-slate-50 border border-slate-100 p-3 text-center">
                            <p className="text-[10px] text-slate-400 uppercase tracking-wide mb-1" style={{ fontWeight: 600 }}>{s.label}</p>
                            <p className="text-lg text-slate-800" style={{ fontWeight: 900 }}>
                              {s.score}<span className="text-[10px] text-slate-400">/{s.max}</span>
                            </p>
                            <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-slate-200">
                              <div className={`h-full rounded-full transition-all ${s.barColor}`} style={{ width: `${(s.score / s.max) * 100}%` }} />
                            </div>
                          </div>
                        ))}
                      </div>
                      <p className="mt-2 text-[10px] text-slate-400">Supplementary context only — not clinically scored</p>
                    </div>
                  )}

                  {/* Recommendations from assessment */}
                  {(phq9?.recommendations?.length > 0 || gad7?.recommendations?.length > 0) && (
                    <div className="card p-5">
                      <div className="flex items-center gap-2 mb-3">
                        <Sparkles className="h-4 w-4 text-amber-500" />
                        <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>Recommendations</p>
                      </div>
                      <ul className="space-y-2">
                        {[...(phq9?.recommendations || []), ...(gad7?.recommendations || [])].slice(0, 5).map((r: string, i: number) => (
                          <li key={i} className="flex items-start gap-2 text-xs text-slate-600">
                            <CheckCircle2 className="h-3.5 w-3.5 mt-0.5 text-emerald-500 shrink-0" />
                            {r}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Quick actions */}
                  <div className="flex gap-2 flex-wrap">
                    <Link href="/chat" className="flex-1">
                      <Button className="w-full h-9 rounded-xl text-xs gradient-brand border-0 shadow-brand hover:opacity-90" style={{ fontWeight: 700 }}>
                        <MessageSquare className="mr-1.5 h-3.5 w-3.5" /> Talk to AI
                      </Button>
                    </Link>
                    <Link href="/assessment">
                      <Button variant="outline" className="h-9 rounded-xl px-3 text-xs border-slate-200" style={{ fontWeight: 600 }}>
                        Retake
                      </Button>
                    </Link>
                    <Link href="/dashboard">
                      <Button variant="outline" className="h-9 rounded-xl px-3 text-xs border-slate-200" style={{ fontWeight: 600 }}>
                        Dashboard
                      </Button>
                    </Link>
                  </div>
                </div>

                {/* Right: Care path + matched doctors */}
                <div className="space-y-4">
                  {/* Progress Chart */}
                  <ProgressChart />

                  {/* Suggested care path */}
                  <div className="card p-5">
                    <div className="flex items-center gap-2 mb-3">
                      <Brain className="h-4 w-4 text-violet-500" />
                      <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>Suggested Care Path</p>
                    </div>
                    <div className="space-y-2">
                      {CARE_PATHS.map(path => {
                        const Icon = path.icon;
                        const isRecommended = path.id === recommendedPath;
                        return (
                          <Link key={path.id} href={path.href}>
                            <div className={`flex items-center gap-3 rounded-xl border p-3 transition-all hover:shadow-sm cursor-pointer ${isRecommended ? path.color : "border-slate-100 bg-slate-50 hover:border-slate-200"}`}>
                              <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${isRecommended ? "bg-white/60" : "bg-white border border-slate-200"}`}>
                                <Icon className={`h-4 w-4 ${isRecommended ? path.color.split(" ")[0] : "text-slate-400"}`} />
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2">
                                  <p className="text-xs text-slate-900 truncate" style={{ fontWeight: 700 }}>{path.label}</p>
                                  {isRecommended && (
                                    <span className="shrink-0 rounded-full bg-primary px-1.5 py-0.5 text-[9px] text-white" style={{ fontWeight: 700 }}>Recommended</span>
                                  )}
                                </div>
                                <p className="text-[10px] text-slate-500 truncate">{path.desc}</p>
                              </div>
                              <ArrowRight className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  </div>

                  {/* Matched doctors */}
                  {doctors.length > 0 && (
                    <div className="card p-5">
                      <div className="flex items-center justify-between mb-3">
                        <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>Matched Therapists</p>
                        <Link href="/doctors" className="text-xs text-primary hover:underline" style={{ fontWeight: 600 }}>See all</Link>
                      </div>
                      <div className="space-y-3">
                        {doctors.map(doc => (
                          <Link key={doc._id} href={`/doctors/${doc._id}`}>
                            <div className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3 hover:border-slate-200 hover:bg-white transition-all cursor-pointer">
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl gradient-brand text-white text-sm" style={{ fontWeight: 800 }}>
                                {doc.name.charAt(0)}
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-xs text-slate-900 truncate" style={{ fontWeight: 700 }}>Dr. {doc.name}</p>
                                <p className="text-[10px] text-slate-500 capitalize truncate">{doc.category?.replace("_", " ")} · {doc.yearsOfExperience}yr exp</p>
                                <div className="flex items-center gap-2 mt-0.5">
                                  <span className="flex items-center gap-0.5 text-[10px] text-amber-600">
                                    <Star className="h-2.5 w-2.5 fill-amber-400 stroke-amber-400" /> {doc.rating}
                                  </span>
                                  <span className="text-[10px] text-slate-400">·</span>
                                  <span className="text-[10px] text-emerald-600" style={{ fontWeight: 600 }}>₹{doc.sessionFees?.thirtyMin}/30min</span>
                                </div>
                              </div>
                              <Button size="sm" className="h-7 shrink-0 rounded-lg px-3 text-[10px] gradient-brand border-0" style={{ fontWeight: 700 }}>
                                Book
                              </Button>
                            </div>
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
              </div>
            )}
          </div>
        </PageContainer>
      </main>
    </AuthGuard>
  );
}
