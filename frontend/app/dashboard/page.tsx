"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Navbar from "@/components/layout/Navbar";
import PageContainer from "@/components/layout/PageContainer";
import MoodLogCard from "@/components/dashboard/MoodLogCard";
import InsightCard from "@/components/dashboard/InsightCard";
import TrendPreview from "@/components/dashboard/TrendPreview";
import AIInsights from "@/components/dashboard/AIInsights";
import QuickActions from "@/components/dashboard/QuickActions";
import AuthGuard from "@/components/auth/AuthGuard";
import api from "@/lib/api";
import { getToken, getStoredUser } from "@/lib/storage";
import { Button } from "@/components/ui/button";
import { MessageSquare, BookOpen, Flame, ShieldCheck, TrendingUp, Brain, Sparkles, ArrowRight, Clock } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import ErrorBoundary from "@/components/common/ErrorBoundary";
import SessionReminderCard from "@/components/dashboard/SessionReminderCard";
import NextActionCard from "@/components/common/NextActionCard";
import ContextualRecommendation from "@/components/dashboard/ContextualRecommendation";

// ─── Care Path Widget ─────────────────────────────────────────────────────────
function CarePathWidget() {
  const [rec, setRec] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    api.get("/care-path/latest")
      .then(r => setRec(r.data.data.recommendation))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);
  if (loading) return <div className="card h-24 skeleton" />;
  if (!rec) return null;
  const SEVERITY_COLOR: Record<string, string> = {
    minimal: "bg-emerald-50 border-emerald-200 text-emerald-700",
    mild: "bg-amber-50 border-amber-200 text-amber-700",
    moderate: "bg-orange-50 border-orange-200 text-orange-700",
    severe: "bg-red-50 border-red-200 text-red-700",
    critical: "bg-red-100 border-red-400 text-red-900",
  };
  return (
    <div className="card p-5">
      <div className="flex items-center gap-2 mb-3">
        <Brain className="h-4 w-4 text-violet-500" />
        <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>Your Care Path</p>
      </div>
      <div className={`rounded-xl border px-3 py-2.5 mb-3 ${SEVERITY_COLOR[rec.severityBand] || SEVERITY_COLOR.minimal}`}>
        <p className="text-xs capitalize" style={{ fontWeight: 700 }}>{rec.severityBand} — {rec.recommendationType?.replace(/_/g, " ")}</p>
        <p className="text-[10px] mt-0.5 leading-relaxed opacity-80">{rec.aiReason}</p>
      </div>
      <Link href="/care-path">
        <Button size="sm" variant="outline" className="w-full h-8 rounded-xl text-xs border-slate-200 gap-1.5" style={{ fontWeight: 600 }}>
          View Full Recommendation <ArrowRight className="h-3 w-3" />
        </Button>
      </Link>
    </div>
  );
}

// ─── Active Program Widget ────────────────────────────────────────────────────
function ActiveProgramWidget() {
  const [prog, setProg] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    api.get("/programs/my")
      .then(r => {
        const active = (r.data.data.programs || []).find((p: any) => p.status === "active");
        if (active) setProg(active);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);
  if (loading) return <div className="card h-24 skeleton" />;
  if (!prog) return null;
  const p = prog.programId;
  if (!p) return null;
  return (
    <div className="card p-5">
      <div className="flex items-center gap-2 mb-3">
        <Sparkles className="h-4 w-4 text-amber-500" />
        <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>Active Program</p>
      </div>
      <div className="flex items-center gap-3 mb-3">
        <span className="text-2xl">{p.emoji}</span>
        <div className="flex-1">
          <p className="text-xs text-slate-900" style={{ fontWeight: 700 }}>{p.title}</p>
          <p className="text-[10px] text-slate-400">Day {prog.currentDay} of {p.durationDays}</p>
        </div>
        <span className="text-sm text-primary" style={{ fontWeight: 900 }}>{prog.progressScore}%</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 mb-3">
        <div className="h-full rounded-full gradient-brand transition-all" style={{ width: `${prog.progressScore}%` }} />
      </div>
      <Link href={`/programs/${p._id}`}>
        <Button size="sm" className="w-full h-8 rounded-xl text-xs gradient-brand border-0 shadow-brand hover:opacity-90" style={{ fontWeight: 700 }}>
          Continue Day {prog.currentDay}
        </Button>
      </Link>
    </div>
  );
}

// Lazy upgrade prompt for free users
function UpgradePrompt() {
  const [plan, setPlan] = useState<string | null>(null);
  useEffect(() => {
    import("@/lib/api").then(({ default: api }) => {
      api.get("/subscription/my").then(r => setPlan(r.data.data.subscription.plan)).catch(() => {});
    });
  }, []);
  if (!plan || plan !== "free") return null;
  return (
    <div className="rounded-xl border border-violet-200 bg-violet-50 p-4">
      <p className="text-xs text-violet-900 mb-1" style={{ fontWeight: 700 }}>You're on the Free plan</p>
      <p className="text-[10px] text-violet-600 mb-3">20 AI chats/day · Upgrade for unlimited access + therapy sessions</p>
      <Link href="/upgrade">
        <Button size="sm" className="h-7 rounded-lg px-3 text-[10px] gradient-brand border-0 shadow-brand hover:opacity-90" style={{ fontWeight: 700 }}>
          Upgrade to Plus →
        </Button>
      </Link>
    </div>
  );
}

type DashboardData = {
  user: { displayName: string; avatar: string; wellnessScore: number; currentRiskLevel: string; streakDays: number; badges: string[] };
  hasLoggedToday: boolean;
  weeklyMoods: { date: string; mood: string; score: number; sleepHours: number; energyLevel: number }[];
  latestAssessment: { PHQ9: null | { score: number; severity: string }; GAD7: null | { score: number; severity: string } };
  stats: { totalChats: number; totalJournals: number; totalMoodLogs: number; emotionDistribution: Record<string, number> };
};

const RISK_STYLE: Record<string, string> = {
  low:      "bg-emerald-50 text-emerald-700 border-emerald-200",
  moderate: "bg-amber-50 text-amber-700 border-amber-200",
  high:     "bg-orange-50 text-orange-700 border-orange-200",
  critical: "bg-red-50 text-red-700 border-red-200",
};

const BADGE_EMOJI: Record<string, string> = {
  first_step: "🌱", open_heart: "💙", storyteller: "📝",
  community_love: "🤝", week_warrior: "🔥", champion: "🏆", assessment_complete: "✅",
};

export default function DashboardPage() {
  const router = useRouter();
  const { t } = useLanguage();
  const [data, setData] = useState<DashboardData | null>(null);
  const [aiAnalysis, setAiAnalysis] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [greeting, setGreeting] = useState("Good day");
  const [upcomingSession, setUpcomingSession] = useState<any>(null);
  const [lastTherapist, setLastTherapist] = useState<any>(null);

  useEffect(() => {
    const h = new Date().getHours();
    setGreeting(h < 12 ? t("dash.greeting.morning") : h < 17 ? t("dash.greeting.afternoon") : t("dash.greeting.evening"));
  }, [t]);

  const loadDashboard = useCallback(async () => {
    try {
      if (!getToken()) { router.push("/login"); return; }
      // Redirect doctors to their own dashboard
      const storedUser = getStoredUser();
      if (storedUser?.role === "doctor") { router.replace("/doctor-dashboard"); return; }
      if (storedUser?.role === "developer") { router.replace("/developer"); return; }
      setLoading(true);
      const res = await api.get("/analytics/dashboard");
      setData(res.data.data);
      setError("");
    } catch (e: any) {
      if (e?.response?.status === 401) router.push("/login");
      else setError("Failed to load dashboard. Please refresh.");
    } finally { setLoading(false); }
  }, [router]);

  const loadAnalysis = useCallback(async () => {
    try {
      const res = await api.get("/chat/analysis");
      setAiAnalysis(res.data.data || null);
    } catch { setAiAnalysis(null); }
  }, []);

  const loadUpcomingSession = useCallback(async () => {
    try {
      const res = await api.get("/bookings/my?status=upcoming");
      const sessions = res.data.data.bookings || [];
      if (sessions.length > 0) setUpcomingSession(sessions[0]);
      // Load last therapist from completed sessions
      const completedRes = await api.get("/bookings/my?status=completed");
      const completed = completedRes.data.data.bookings || [];
      if (completed.length > 0 && completed[0].doctorId) setLastTherapist(completed[0].doctorId);
    } catch { /* silent */ }
  }, []);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { loadDashboard(); loadAnalysis(); loadUpcomingSession(); }, []);

  const trendData = data?.weeklyMoods?.length
    ? data.weeklyMoods.map(m => ({ day: new Date(m.date).toLocaleDateString("en-US", { weekday: "short" }), score: m.score }))
    : [{ day: "Mon", score: 5 }, { day: "Tue", score: 6 }, { day: "Wed", score: 4 }, { day: "Thu", score: 5 }, { day: "Fri", score: 6 }, { day: "Sat", score: 7 }, { day: "Sun", score: 6 }];

  const score = data?.user?.wellnessScore ?? 50;
  const risk = data?.user?.currentRiskLevel ?? "low";
  const streak = data?.user?.streakDays ?? 0;

  return (
    <AuthGuard>
      <main className="min-h-screen bg-slate-50/50" data-testid="dashboard-page">
        <Navbar />
        <PageContainer>
          <div className="py-6 space-y-4">

            {error && (
              <div data-testid="dashboard-error" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-600 flex items-center justify-between">
                <span>{error}</span>
                <button onClick={loadDashboard} className="text-red-500 hover:text-red-700 underline ml-3" style={{ fontWeight: 600 }}>Retry</button>
              </div>
            )}

            {/* Header */}
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p data-testid="dashboard-greeting" className="text-xs text-slate-400 uppercase tracking-widest" style={{ fontWeight: 600 }}>{greeting}</p>
                <h1 className="text-xl text-slate-900 flex items-center gap-2" style={{ fontWeight: 800 }}>
                  {data?.user?.avatar && (data.user.avatar.startsWith("http://") || data.user.avatar.startsWith("https://")) ? (
                    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full overflow-hidden bg-slate-100">
                      <img src={data.user.avatar} alt="" className="h-full w-full object-cover" />
                    </span>
                  ) : (
                    <span>{data?.user?.avatar || "🦋"}</span>
                  )}
                  {data?.user?.displayName || "Anonymous"}
                </h1>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className={`rounded-full border px-2.5 py-1 text-xs capitalize ${RISK_STYLE[risk]}`} style={{ fontWeight: 600 }}>
                  {risk} risk
                </span>
                <span className="flex items-center gap-1 rounded-full bg-orange-50 border border-orange-200 px-2.5 py-1 text-xs text-orange-600" style={{ fontWeight: 600 }}>
                  <Flame className="h-3 w-3" /> {streak}d streak
                </span>
                <Link href="/profile">
                  <span className="flex items-center gap-1 rounded-full bg-slate-100 border border-slate-200 px-2.5 py-1 text-xs text-slate-600 hover:bg-slate-200 transition-colors cursor-pointer" style={{ fontWeight: 500 }}>
                    ⚙️ Profile
                  </span>
                </Link>
              </div>
            </div>

            {/* Action Center */}
            <div data-testid="dashboard-quick-actions" className="rounded-2xl border border-slate-200 bg-white p-5">
              <p className="mb-3 text-xs text-slate-400 uppercase tracking-wider" style={{ fontWeight: 600 }}>What would you like to do?</p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[
                  { href: "/chat", label: "Talk to AI", emoji: "💬", desc: "Chat now", color: "bg-violet-50 border-violet-100 hover:border-violet-200" },
                  { href: "/assessment", label: "Assessment", emoji: "🧠", desc: "PHQ-9 & GAD-7", color: "bg-sky-50 border-sky-100 hover:border-sky-200" },
                  { href: "/doctors", label: "Book Therapist", emoji: "🩺", desc: "Verified doctors", color: "bg-emerald-50 border-emerald-100 hover:border-emerald-200" },
                  { href: "/progress", label: "My Progress", emoji: "📈", desc: "Trends & reports", color: "bg-amber-50 border-amber-100 hover:border-amber-200" },
                ].map(a => (
                  <Link key={a.href} href={a.href}>
                    <div className={`flex flex-col gap-1 rounded-xl border p-3 transition-all cursor-pointer ${a.color}`}>
                      <span className="text-xl">{a.emoji}</span>
                      <p className="text-xs text-slate-900" style={{ fontWeight: 700 }}>{a.label}</p>
                      <p className="text-[10px] text-slate-500">{a.desc}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>

            {/* Stat cards */}
            <div data-testid="dashboard-stat-cards" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {loading ? (
                [1,2,3,4].map(i => <div key={i} className="card h-24 skeleton" />)
              ) : [
                { label: "Wellness", value: `${score}`, sub: "/100", icon: ShieldCheck, color: "text-violet-600 bg-violet-50" },
                { label: "Chats", value: `${data?.stats?.totalChats ?? 0}`, sub: "msgs", icon: MessageSquare, color: "text-indigo-600 bg-indigo-50" },
                { label: "Journals", value: `${data?.stats?.totalJournals ?? 0}`, sub: "entries", icon: BookOpen, color: "text-sky-600 bg-sky-50" },
                { label: "Mood Logs", value: `${data?.stats?.totalMoodLogs ?? 0}`, sub: "total", icon: TrendingUp, color: "text-emerald-600 bg-emerald-50" },
              ].map((s, i) => {
                const Icon = s.icon;
                return (
                  <div key={i} className="card p-4">
                    <div className={`mb-2 inline-flex h-7 w-7 items-center justify-center rounded-lg ${s.color}`}>
                      <Icon className="h-3.5 w-3.5" />
                    </div>
                    <p className="text-xs text-slate-400" style={{ fontWeight: 500 }}>{s.label}</p>
                    <p className="mt-0.5 text-xl text-slate-900" style={{ fontWeight: 900 }}>
                      {s.value}<span className="ml-0.5 text-xs text-slate-400" style={{ fontWeight: 400 }}>{s.sub}</span>
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Session reminder — shown at top when session within 24h */}
            {upcomingSession && (() => {
              try {
                const sessionDateTime = new Date(`${upcomingSession.date}T${upcomingSession.time}:00`);
                const diffHours = (sessionDateTime.getTime() - Date.now()) / (1000 * 60 * 60);
                if (diffHours >= 0 && diffHours <= 24) {
                  return <SessionReminderCard session={upcomingSession} />;
                }
              } catch { /* ignore parse errors */ }
              return null;
            })()}

            {/* Main grid */}
            <div className="grid gap-4 lg:grid-cols-3">
              {/* Left 2 cols */}
              <div className="space-y-4 lg:col-span-2">
                {/* Next Recommended Action */}
                {!loading && (
                  <NextActionCard
                    phq9Severity={data?.latestAssessment?.PHQ9?.severity}
                    gad7Severity={data?.latestAssessment?.GAD7?.severity}
                    hasUpcomingSession={!!upcomingSession}
                    data-testid="dashboard-next-action"
                  />
                )}
                {loading && <div className="card h-28 skeleton" />}

                {/* Wellness bar */}
                {loading ? (
                  <div className="card h-20 skeleton" />
                ) : (
                <div data-testid="wellness-score-bar" className="card p-5">
                  <p className="mb-2 flex items-center justify-between">
                    <span className="text-sm text-slate-700" style={{ fontWeight: 700 }}>{t("dash.wellness")}</span>
                    <span className="text-sm text-primary" style={{ fontWeight: 800 }}>{score}/100</span>
                  </p>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full gradient-brand transition-all duration-1000" style={{ width: `${score}%` }} />
                  </div>
                  <div className="mt-1.5 flex justify-between text-[10px] text-slate-400">
                    <span>Critical</span><span>Moderate</span><span>Good</span><span>Excellent</span>
                  </div>
                </div>
                )}

                {/* Trend chart */}
                <TrendPreview data={trendData} isLoading={loading} />

                {/* AI Insights */}
                <AIInsights analysis={aiAnalysis} loading={loading} />
              </div>

              {/* Right 1 col */}
              <div className="space-y-4">
                {/* Upcoming session card in sidebar — only when NOT within 24h (non-imminent) */}
                {upcomingSession && (() => {
                  try {
                    const dt = new Date(`${upcomingSession.date}T${upcomingSession.time}:00`);
                    const diffHours = (dt.getTime() - Date.now()) / (1000 * 60 * 60);
                    if (diffHours > 24) return <SessionReminderCard session={upcomingSession} />;
                  } catch { /* ignore */ }
                  return null;
                })()}

                <MoodLogCard hasLoggedToday={data?.hasLoggedToday ?? false} onMoodLogged={loadDashboard} />

                {/* Contextual recommendation — when no upcoming session */}
                {!upcomingSession && !loading && (
                  <ErrorBoundary>
                    <ContextualRecommendation
                      phq9Severity={data?.latestAssessment?.PHQ9?.severity}
                      gad7Severity={data?.latestAssessment?.GAD7?.severity}
                    />
                  </ErrorBoundary>
                )}

                {/* My Therapist */}
                {lastTherapist && !upcomingSession && (
                  <div className="card p-5">
                    <p className="text-sm text-slate-900 mb-3" style={{ fontWeight: 700 }}>My Therapist</p>
                    <div className="flex items-center gap-3 mb-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl gradient-brand text-white text-sm overflow-hidden" style={{ fontWeight: 800 }}>
                        {lastTherapist.photo && (lastTherapist.photo.startsWith("http://") || lastTherapist.photo.startsWith("https://")) ? (
                          <img src={lastTherapist.photo} alt={lastTherapist.name} className="h-full w-full object-cover" />
                        ) : lastTherapist.name?.charAt(0)}
                      </div>
                      <div>
                        <p className="text-xs text-slate-900" style={{ fontWeight: 700 }}>{lastTherapist.name}</p>
                        <p className="text-[10px] text-slate-400 capitalize">{lastTherapist.category?.replace("_", " ")}</p>
                      </div>
                    </div>
                    <Link href={`/doctors/${lastTherapist._id}/book`}>
                      <Button size="sm" className="w-full h-8 rounded-xl text-xs gradient-brand border-0 shadow-brand hover:opacity-90" style={{ fontWeight: 700 }}>
                        Book Again
                      </Button>
                    </Link>
                  </div>
                )}
                <QuickActions />
                <InsightCard phq9={data?.latestAssessment?.PHQ9} gad7={data?.latestAssessment?.GAD7} />

                {/* Care Path + Programs — new features */}
                <ErrorBoundary>
                  <CarePathWidget />
                </ErrorBoundary>
                <ErrorBoundary>
                  <ActiveProgramWidget />
                </ErrorBoundary>

                {/* Quick Support */}
                <div className="card p-5">
                  <p className="mb-3 text-sm text-slate-900" style={{ fontWeight: 700 }}>Quick Support</p>
                  <div className="space-y-2">
                    {[
                      { href: "/resources", emoji: "🆘", label: "Crisis Helplines", desc: "iCall, Vandrevala, 112", color: "border-red-100 hover:border-red-200 hover:bg-red-50/50" },
                      { href: "/meditation", emoji: "🧘", label: "Breathe & Calm", desc: "Pranayama, Yoga Nidra", color: "border-sky-100 hover:border-sky-200 hover:bg-sky-50/50" },
                      { href: "/programs", emoji: "🌱", label: "Recovery Programs", desc: "Structured 7-day plans", color: "border-emerald-100 hover:border-emerald-200 hover:bg-emerald-50/50" },
                    ].map(item => (
                      <Link key={item.href} href={item.href}>
                        <div className={`flex items-center gap-3 rounded-xl border p-3 transition-all cursor-pointer ${item.color}`}>
                          <span className="text-xl">{item.emoji}</span>
                          <div>
                            <p className="text-xs text-slate-900" style={{ fontWeight: 700 }}>{item.label}</p>
                            <p className="text-[10px] text-slate-400">{item.desc}</p>
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>

                {/* Badges */}
                <div className="card p-5">
                  <div className="mb-3 flex items-center justify-between">
                    <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>Achievements</p>
                    <span className="text-xs text-slate-400">{(data?.user?.badges ?? ["first_step"]).length} earned</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {Array.from(new Set(data?.user?.badges ?? ["first_step"])).map((b, idx) => (
                      <div key={`badge_${idx}_${b}`} title={b.replace(/_/g, " ")}
                        className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-50 border border-slate-100 text-lg hover:scale-110 transition-transform cursor-default">
                        {BADGE_EMOJI[b] ?? "🏅"}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Daily tip */}
                <div className="rounded-xl gradient-brand p-4 text-white">
                  <div className="flex items-center gap-1.5 mb-2">
                    <Clock className="h-3.5 w-3.5 opacity-80" />
                    <p className="text-xs uppercase tracking-wider opacity-80" style={{ fontWeight: 600 }}>Daily Reminder</p>
                  </div>
                  <p className="text-xs leading-relaxed opacity-90">
                    Your feelings are valid. Taking 5 minutes to check in with yourself today can make a real difference. 💙
                  </p>
                  <Link href="/chat" className="mt-2.5 inline-flex items-center gap-1 text-xs opacity-90 hover:opacity-100" style={{ fontWeight: 600 }}>
                    Talk to AI →
                  </Link>
                </div>

                {/* Upgrade prompt for free users */}
                <UpgradePrompt />
              </div>
            </div>
          </div>
        </PageContainer>
      </main>
    </AuthGuard>
  );
}
