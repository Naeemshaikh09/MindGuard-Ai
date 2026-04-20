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
import ContextualRecommendation from "@/components/dashboard/ContextualRecommendation";
import UsageLimits from "@/components/dashboard/UsageLimits";
import NextActionCard from "@/components/dashboard/NextActionCard";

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
  subscription: {
    plan: string;
    status: string;
    usageLimits: {
      dailyMessages: { used: number; limit: number; percentage: number };
      monthlyJournals: { used: number; limit: number; percentage: number };
    };
  };
  nextAction: {
    type: string;
    title: string;
    description: string;
    url: string;
    priority: string;
  } | null;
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
  const [refreshing, setRefreshing] = useState(false);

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

  // Pull to refresh handler
  const handleRefresh = async () => {
    setRefreshing(true);
    await Promise.all([loadDashboard(), loadAnalysis(), loadUpcomingSession()]);
    setRefreshing(false);
  };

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
      <main className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-purple-50/20" data-testid="dashboard-page">
        <Navbar />
        
        <PageContainer>
          <div className="py-8 space-y-6">

            {error && (
              <div data-testid="dashboard-error" className="rounded-2xl border-2 border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700 flex items-center justify-between shadow-sm animate-fade-in">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-red-100">
                    <span className="text-xl">⚠️</span>
                  </div>
                  <span style={{ fontWeight: 600 }}>{error}</span>
                </div>
                <button onClick={loadDashboard} className="px-4 py-2 rounded-xl bg-red-600 text-white hover:bg-red-700 transition-colors text-sm" style={{ fontWeight: 700 }}>
                  Retry
                </button>
              </div>
            )}

            {/* Hero Header - Redesigned with emotional connection */}
            <div className="relative overflow-hidden rounded-3xl border-2 border-slate-200/60 bg-gradient-to-br from-white via-purple-50/30 to-blue-50/30 p-8 shadow-xl">
              {/* Decorative elements */}
              <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-purple-200/20 to-blue-200/20 rounded-full blur-3xl" />
              <div className="absolute bottom-0 left-0 w-48 h-48 bg-gradient-to-tr from-violet-200/20 to-pink-200/20 rounded-full blur-2xl" />
              
              <div className="relative">
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
                  {/* Left: Greeting */}
                  <div className="flex-1">
                    <p data-testid="dashboard-greeting" className="text-sm text-slate-500 mb-2 flex items-center gap-2" style={{ fontWeight: 600 }}>
                      <span className="h-1 w-8 rounded-full bg-gradient-to-r from-primary to-purple-500" />
                      {greeting}
                    </p>
                    <div className="flex items-center gap-4 mb-4">
                      {data?.user?.avatar && (data.user.avatar.startsWith("http://") || data.user.avatar.startsWith("https://")) ? (
                        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl overflow-hidden bg-gradient-to-br from-primary/10 to-purple-500/10 ring-4 ring-white shadow-lg">
                          <img src={data.user.avatar} alt="" className="h-full w-full object-cover" />
                        </div>
                      ) : (
                        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/10 to-purple-500/10 ring-4 ring-white shadow-lg text-3xl">
                          {data?.user?.avatar || "🦋"}
                        </div>
                      )}
                      <div>
                        <h1 className="text-3xl text-slate-900 mb-1" style={{ fontWeight: 900 }}>
                          Welcome back, {data?.user?.displayName || "Friend"}
                        </h1>
                        <p className="text-base text-slate-600" style={{ fontWeight: 500 }}>
                          How are you feeling today?
                        </p>
                      </div>
                    </div>

                    {/* Quick mood log - Prominent */}
                    <div className="flex flex-wrap items-center gap-3">
                      <p className="text-sm text-slate-700" style={{ fontWeight: 600 }}>Quick mood check:</p>
                      {["😊", "😌", "😐", "😔", "😢"].map((emoji, idx) => (
                        <button
                          key={idx}
                          className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/80 backdrop-blur-sm border-2 border-slate-200/60 hover:border-primary hover:scale-110 hover:shadow-lg transition-all duration-300 text-2xl"
                          title={["Great", "Good", "Okay", "Not great", "Struggling"][idx]}
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Right: Stats badges */}
                  <div className="flex flex-col gap-3">
                    <div className="flex items-center gap-3">
                      <div className={`rounded-2xl border-2 px-5 py-3 backdrop-blur-sm bg-white/80 shadow-sm ${RISK_STYLE[risk]}`}>
                        <p className="text-xs opacity-75 mb-1" style={{ fontWeight: 600 }}>Risk Level</p>
                        <p className="text-lg capitalize" style={{ fontWeight: 800 }}>{risk}</p>
                      </div>
                      <div className="rounded-2xl border-2 border-orange-200 bg-orange-50/80 backdrop-blur-sm px-5 py-3 shadow-sm">
                        <p className="text-xs text-orange-600 mb-1" style={{ fontWeight: 600 }}>Streak</p>
                        <p className="text-lg text-orange-700 flex items-center gap-2" style={{ fontWeight: 800 }}>
                          <Flame className="h-5 w-5" />
                          {streak} days
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={handleRefresh}
                      disabled={refreshing}
                      className="flex items-center justify-center gap-2 rounded-2xl border-2 border-slate-200 bg-white/80 backdrop-blur-sm px-5 py-3 hover:border-primary hover:shadow-lg transition-all duration-300 disabled:opacity-50"
                    >
                      <ArrowRight className={`h-4 w-4 text-primary ${refreshing ? 'animate-spin' : ''}`} />
                      <span className="text-sm text-slate-700" style={{ fontWeight: 700 }}>
                        {refreshing ? 'Refreshing...' : 'Refresh'}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Action Center - Redesigned with larger cards and better visual hierarchy */}
            <div data-testid="dashboard-quick-actions" className="relative overflow-hidden rounded-3xl border-2 border-slate-200/60 bg-white p-8 shadow-lg">
              {/* Background decoration */}
              <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-purple-100/40 to-blue-100/40 rounded-full blur-2xl" />
              
              <div className="relative">
                <div className="mb-6 flex items-center justify-between">
                  <div>
                    <p className="text-lg text-slate-900 mb-1" style={{ fontWeight: 800 }}>Quick Actions</p>
                    <p className="text-sm text-slate-500">What would you like to do today?</p>
                  </div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/10 to-purple-500/10">
                    <ArrowRight className="h-5 w-5 text-primary" />
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                  {[
                    { href: "/chat", label: "Talk to AI", emoji: "💬", desc: "24/7 support", color: "bg-violet-50 border-violet-200 hover:border-violet-300 hover:bg-violet-100", iconBg: "bg-violet-100", iconColor: "text-violet-600" },
                    { href: "/assessment", label: "Assessment", emoji: "🧠", desc: "PHQ-9 & GAD-7", color: "bg-sky-50 border-sky-200 hover:border-sky-300 hover:bg-sky-100", iconBg: "bg-sky-100", iconColor: "text-sky-600" },
                    { href: "/doctors", label: "Book Therapist", emoji: "🩺", desc: "Verified professionals", color: "bg-emerald-50 border-emerald-200 hover:border-emerald-300 hover:bg-emerald-100", iconBg: "bg-emerald-100", iconColor: "text-emerald-600" },
                    { href: "/progress", label: "My Progress", emoji: "📈", desc: "Trends & insights", color: "bg-amber-50 border-amber-200 hover:border-amber-300 hover:bg-amber-100", iconBg: "bg-amber-100", iconColor: "text-amber-600" },
                  ].map(a => (
                    <Link key={a.href} href={a.href}>
                      <div className={`group relative flex flex-col gap-3 rounded-2xl border-2 p-5 transition-all duration-300 cursor-pointer hover:shadow-lg hover:-translate-y-1 ${a.color}`}>
                        <div className={`flex h-12 w-12 items-center justify-center rounded-2xl ${a.iconBg} group-hover:scale-110 transition-transform duration-300`}>
                          <span className="text-2xl">{a.emoji}</span>
                        </div>
                        <div>
                          <p className="text-sm text-slate-900 mb-1" style={{ fontWeight: 700 }}>{a.label}</p>
                          <p className="text-xs text-slate-500">{a.desc}</p>
                        </div>
                        <ArrowRight className="absolute top-4 right-4 h-4 w-4 text-slate-400 opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all duration-300" />
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            </div>

            {/* Stat cards - Redesigned with hover effects and better visual hierarchy */}
            <div data-testid="dashboard-stat-cards" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {loading ? (
                [1,2,3,4].map(i => <div key={i} className="card h-32 skeleton" />)
              ) : [
                { label: "Wellness Score", value: `${score}`, sub: "/100", icon: ShieldCheck, color: "text-violet-600 bg-violet-50", gradient: "from-violet-500 to-purple-600" },
                { label: "AI Conversations", value: `${data?.stats?.totalChats ?? 0}`, sub: "chats", icon: MessageSquare, color: "text-indigo-600 bg-indigo-50", gradient: "from-indigo-500 to-blue-600" },
                { label: "Journal Entries", value: `${data?.stats?.totalJournals ?? 0}`, sub: "entries", icon: BookOpen, color: "text-sky-600 bg-sky-50", gradient: "from-sky-500 to-cyan-600" },
                { label: "Mood Logs", value: `${data?.stats?.totalMoodLogs ?? 0}`, sub: "logs", icon: TrendingUp, color: "text-emerald-600 bg-emerald-50", gradient: "from-emerald-500 to-green-600" },
              ].map((s, i) => {
                const Icon = s.icon;
                return (
                  <div key={i} className="group relative overflow-hidden rounded-2xl border-2 border-slate-200/60 bg-white p-6 hover:border-primary/30 hover:shadow-xl hover:-translate-y-2 transition-all duration-300">
                    {/* Gradient overlay on hover */}
                    <div className={`absolute inset-0 bg-gradient-to-br ${s.gradient} opacity-0 group-hover:opacity-5 transition-opacity duration-300`} />
                    
                    <div className="relative">
                      <div className="flex items-center justify-between mb-4">
                        <div className={`flex h-12 w-12 items-center justify-center rounded-2xl ${s.color} group-hover:scale-110 transition-transform duration-300 shadow-sm`}>
                          <Icon className="h-6 w-6" />
                        </div>
                        <div className="text-right">
                          <p className="text-3xl text-slate-900 mb-1" style={{ fontWeight: 900 }}>
                            {s.value}
                          </p>
                          <span className="text-sm text-slate-400" style={{ fontWeight: 500 }}>{s.sub}</span>
                        </div>
                      </div>
                      <p className="text-sm text-slate-600" style={{ fontWeight: 600 }}>{s.label}</p>
                      
                      {/* Progress indicator for wellness score */}
                      {i === 0 && (
                        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                          <div 
                            className={`h-full rounded-full bg-gradient-to-r ${s.gradient} transition-all duration-1000`} 
                            style={{ width: `${score}%` }} 
                          />
                        </div>
                      )}
                    </div>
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
                {!loading && data?.nextAction && (
                  <NextActionCard nextAction={data.nextAction} data-testid="dashboard-next-action" />
                )}
                {loading && <div className="card h-28 skeleton" />}

                {/* Wellness bar - Enhanced with better visualization */}
                {loading ? (
                  <div className="card h-28 skeleton" />
                ) : (
                <div data-testid="wellness-score-bar" className="relative overflow-hidden rounded-2xl border-2 border-slate-200/60 bg-white p-6 shadow-lg">
                  {/* Background decoration */}
                  <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-primary/10 to-purple-500/10 rounded-full blur-xl" />
                  
                  <div className="relative">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/10 to-purple-500/10">
                          <ShieldCheck className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                          <p className="text-lg text-slate-900" style={{ fontWeight: 800 }}>{t("dash.wellness")}</p>
                          <p className="text-sm text-slate-500">Your overall mental wellness</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-3xl text-primary mb-1" style={{ fontWeight: 900 }}>{score}</p>
                        <p className="text-sm text-slate-400">/100</p>
                      </div>
                    </div>
                    
                    {/* Enhanced progress bar */}
                    <div className="relative h-3 w-full overflow-hidden rounded-full bg-slate-100 mb-3">
                      <div 
                        className="h-full rounded-full bg-gradient-to-r from-primary via-purple-500 to-blue-500 transition-all duration-1000 shadow-sm" 
                        style={{ width: `${score}%` }} 
                      />
                      {/* Glow effect */}
                      <div 
                        className="absolute top-0 h-full rounded-full bg-gradient-to-r from-primary/50 to-purple-500/50 blur-sm transition-all duration-1000" 
                        style={{ width: `${score}%` }} 
                      />
                    </div>
                    
                    <div className="flex justify-between text-xs text-slate-400">
                      <span>Critical</span>
                      <span>Moderate</span>
                      <span>Good</span>
                      <span>Excellent</span>
                    </div>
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
                {/* Usage Limits for Free Users */}
                {data?.subscription && (
                  <UsageLimits subscription={data.subscription} />
                )}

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

                {/* Quick Support - Enhanced design */}
                <div className="relative overflow-hidden rounded-2xl border-2 border-slate-200/60 bg-white p-6 shadow-lg">
                  {/* Background decoration */}
                  <div className="absolute top-0 right-0 w-20 h-20 bg-gradient-to-br from-red-100/40 to-orange-100/40 rounded-full blur-xl" />
                  
                  <div className="relative">
                    <div className="flex items-center gap-3 mb-5">
                      <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-red-50 to-orange-50 border border-red-100">
                        <span className="text-xl">🆘</span>
                      </div>
                      <div>
                        <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>Quick Support</p>
                        <p className="text-xs text-slate-500">Always here for you</p>
                      </div>
                    </div>
                    
                    <div className="space-y-3">
                      {[
                        { href: "/resources", emoji: "🆘", label: "Crisis Helplines", desc: "iCall, Vandrevala, 112", color: "border-red-200 hover:border-red-300 hover:bg-red-50/50", bgColor: "bg-red-50" },
                        { href: "/meditation", emoji: "🧘", label: "Breathe & Calm", desc: "Pranayama, Yoga Nidra", color: "border-sky-200 hover:border-sky-300 hover:bg-sky-50/50", bgColor: "bg-sky-50" },
                        { href: "/programs", emoji: "🌱", label: "Recovery Programs", desc: "Structured 7-day plans", color: "border-emerald-200 hover:border-emerald-300 hover:bg-emerald-50/50", bgColor: "bg-emerald-50" },
                      ].map(item => (
                        <Link key={item.href} href={item.href}>
                          <div className={`group flex items-center gap-4 rounded-2xl border-2 p-4 transition-all duration-300 cursor-pointer hover:shadow-md hover:-translate-y-1 ${item.color}`}>
                            <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${item.bgColor} group-hover:scale-110 transition-transform duration-300`}>
                              <span className="text-lg">{item.emoji}</span>
                            </div>
                            <div className="flex-1">
                              <p className="text-sm text-slate-900 mb-1" style={{ fontWeight: 700 }}>{item.label}</p>
                              <p className="text-xs text-slate-500">{item.desc}</p>
                            </div>
                            <ArrowRight className="h-4 w-4 text-slate-400 opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all duration-300" />
                          </div>
                        </Link>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Achievements - Enhanced design */}
                <div className="relative overflow-hidden rounded-2xl border-2 border-slate-200/60 bg-white p-6 shadow-lg">
                  {/* Background decoration */}
                  <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-amber-100/40 to-yellow-100/40 rounded-full blur-xl" />
                  
                  <div className="relative">
                    <div className="flex items-center justify-between mb-5">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-50 to-yellow-50 border border-amber-100">
                          <span className="text-xl">🏆</span>
                        </div>
                        <div>
                          <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>Achievements</p>
                          <p className="text-xs text-slate-500">{(data?.user?.badges ?? ["first_step"]).length} earned</p>
                        </div>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-4 gap-3">
                      {Array.from(new Set(data?.user?.badges ?? ["first_step"])).map((b, idx) => (
                        <div 
                          key={`badge_${idx}_${b}`} 
                          title={b.replace(/_/g, " ")}
                          className="group flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-slate-50 to-slate-100 border-2 border-slate-200 hover:border-amber-300 hover:from-amber-50 hover:to-yellow-50 hover:scale-110 transition-all duration-300 cursor-default shadow-sm"
                        >
                          <span className="text-lg group-hover:scale-110 transition-transform duration-300">
                            {BADGE_EMOJI[b] ?? "🏅"}
                          </span>
                        </div>
                      ))}
                      
                      {/* Placeholder badges for motivation */}
                      {Array.from({ length: Math.max(0, 8 - (data?.user?.badges ?? ["first_step"]).length) }).map((_, idx) => (
                        <div 
                          key={`placeholder_${idx}`}
                          className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 border-2 border-dashed border-slate-300 opacity-40"
                        >
                          <span className="text-lg">🔒</span>
                        </div>
                      ))}
                    </div>
                    
                    <div className="mt-4 text-center">
                      <p className="text-xs text-slate-500">Keep going to unlock more badges!</p>
                    </div>
                  </div>
                </div>

                {/* Daily tip - Enhanced with better visual design */}
                <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary via-purple-500 to-blue-500 p-6 text-white shadow-xl">
                  {/* Background pattern */}
                  <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmZmZmYiIGZpbGwtb3BhY2l0eT0iMC4xIj48Y2lyY2xlIGN4PSIzMCIgY3k9IjMwIiByPSIyIi8+PC9nPjwvZz48L3N2Zz4=')] opacity-20" />
                  <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-2xl" />
                  
                  <div className="relative">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-sm">
                        <Clock className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-sm uppercase tracking-wider opacity-90" style={{ fontWeight: 700 }}>Daily Reminder</p>
                        <p className="text-xs opacity-75">Just for you</p>
                      </div>
                    </div>
                    
                    <p className="text-sm leading-relaxed mb-4 opacity-95" style={{ fontWeight: 500 }}>
                      Your feelings are valid. Taking 5 minutes to check in with yourself today can make a real difference. 💙
                    </p>
                    
                    <Link href="/chat" className="inline-flex items-center gap-2 px-4 py-2 bg-white/20 backdrop-blur-sm rounded-xl text-sm hover:bg-white/30 transition-all duration-300 group" style={{ fontWeight: 600 }}>
                      <MessageSquare className="h-4 w-4" />
                      Talk to AI
                      <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                    </Link>
                  </div>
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
