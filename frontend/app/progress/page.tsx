"use client";

import { useEffect, useState } from "react";
import Navbar from "@/components/layout/Navbar";
import PageContainer from "@/components/layout/PageContainer";
import AuthGuard from "@/components/auth/AuthGuard";
import { Button } from "@/components/ui/button";
import api from "@/lib/api";
import Link from "next/link";
import {
  TrendingUp, Brain, Heart, Target, Calendar,
  ChevronRight, Sparkles, AlertTriangle, CheckCircle2, Activity, Download
} from "lucide-react";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, AreaChart, Area, Legend, BarChart, Bar
} from "recharts";
import NextActionCard from "@/components/common/NextActionCard";
import EmptyState from "@/components/common/EmptyState";

type Summary = {
  _id: string; summary: string; emotionalThemes: string[];
  riskLevel: string; overallSentiment: string; followUpInterval: string;
  createdAt: string;
  doctorId?: { name: string; category: string };
  bookingId?: { _id: string; date: string; time: string; duration: number };
};

const RISK_NUM: Record<string, number> = { low: 1, moderate: 2, high: 3, critical: 4 };
const SENTIMENT_NUM: Record<string, number> = { positive: 4, neutral: 3, mixed: 2, negative: 1 };
const RISK_STYLE: Record<string, string> = {
  low:      "bg-emerald-50 text-emerald-700 border-emerald-200",
  moderate: "bg-amber-50 text-amber-700 border-amber-200",
  high:     "bg-orange-50 text-orange-700 border-orange-200",
  critical: "bg-red-50 text-red-700 border-red-200",
};

const TABS = ["overview", "assessments", "sessions", "mood"] as const;
type Tab = typeof TABS[number];

export default function ProgressPage() {
  const [tab, setTab] = useState<Tab>("overview");
  const [summaries, setSummaries] = useState<Summary[]>([]);
  const [assessmentTrends, setAssessmentTrends] = useState<any[]>([]);
  const [moodTrends, setMoodTrends] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [latestAssessment, setLatestAssessment] = useState<{ PHQ9: any; GAD7: any } | null>(null);
  const [exportLoading, setExportLoading] = useState(false);
  const [exportError, setExportError] = useState("");
  const [wellnessTrend, setWellnessTrend] = useState<any[]>([]);
  const [moodPeriod, setMoodPeriod] = useState<"7d" | "30d" | "90d">("30d");
  const [journalActivity, setJournalActivity] = useState<any[]>([]);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {        const [sessRes, assessRes, moodRes, latestRes, wellnessRes] = await Promise.allSettled([
          api.get("/sessions/my-history"),
          api.get("/analytics/assessment-trends"),
          api.get(`/analytics/mood-trends?period=${moodPeriod === "7d" ? "week" : moodPeriod === "90d" ? "quarter" : "month"}`),
          api.get("/assessment/latest"),
          api.get("/analytics/wellness-trend"),
        ]);
        if (sessRes.status === "fulfilled") setSummaries(sessRes.value.data.data.summaries || []);
        if (assessRes.status === "fulfilled") setAssessmentTrends(assessRes.value.data.data.trends || []);
        if (moodRes.status === "fulfilled") setMoodTrends(moodRes.value.data.data.trends || []);
        if (latestRes.status === "fulfilled") setLatestAssessment(latestRes.value.data.data || null);
        if (wellnessRes.status === "fulfilled") setWellnessTrend(wellnessRes.value.data.data.trend || []);

        // Build journal activity from mood trends (proxy — weekly entry counts)
        if (moodRes.status === "fulfilled") {
          const trends = moodRes.value.data.data.trends || [];
          setJournalActivity(trends.slice(-8).map((t: any) => ({
            date: t.date,
            entries: t.entries || 0,
          })));
        }
      } catch { /* silent */ }
      finally { setLoading(false); }
    };
    load();
  }, [moodPeriod]);

  // Derived stats
  const sessionChartData = [...summaries].reverse().map((s, i) => ({
    session: `S${i + 1}`,
    risk: RISK_NUM[s.riskLevel] ?? 1,
    sentiment: SENTIMENT_NUM[s.overallSentiment] ?? 3,
  }));

  const themeCount: Record<string, number> = {};
  summaries.forEach(s => s.emotionalThemes?.forEach(t => { themeCount[t] = (themeCount[t] || 0) + 1; }));
  const topThemes = Object.entries(themeCount).sort((a, b) => b[1] - a[1]).slice(0, 6);

  const latestRisk = summaries[0]?.riskLevel ?? "low";
  const latestPHQ9 = assessmentTrends[assessmentTrends.length - 1]?.phq9;
  const latestGAD7 = assessmentTrends[assessmentTrends.length - 1]?.gad7;

  // Therapy adherence: recommended 1 session/2 weeks, track actual
  const recommendedSessions = 2; // per month
  const completedThisMonth = summaries.filter(s => {
    const d = new Date(s.createdAt);
    const now = new Date();
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  }).length;
  const adherencePct = Math.min(100, Math.round((completedThisMonth / recommendedSessions) * 100));

  return (
    <AuthGuard>
      <main className="min-h-screen bg-slate-50/50 pb-16" data-testid="progress-page">
        <Navbar />
        <PageContainer>
          <div className="py-6 space-y-5">
            {/* Header */}
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-lg text-slate-900" style={{ fontWeight: 800 }}>My Journey</h1>
                <p className="text-xs text-slate-500">Progress across assessments, sessions, and mood</p>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                {exportError && (
                  <span className="text-xs text-red-500">{exportError}</span>
                )}
                <button
                  onClick={async () => {
                    setExportLoading(true);
                    setExportError("");
                    try {
                      const res = await api.get("/export/my-data", { responseType: "blob" });
                      const url = URL.createObjectURL(res.data);
                      const a = document.createElement("a");
                      a.href = url;
                      a.download = `mindguard-data-${Date.now()}.json`;
                      a.click();
                      // Defer revocation — immediate revoke can cancel the download on some browsers
                      setTimeout(() => URL.revokeObjectURL(url), 10000);
                    } catch (e: any) {
                      const msg = e?.response?.data?.message || "Export failed. Try again later.";
                      setExportError(msg);
                    } finally {
                      setExportLoading(false);
                    }
                  }}
                  disabled={exportLoading}
                  className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-50 transition-colors disabled:opacity-50"
                  style={{ fontWeight: 600 }}
                >
                  <Download className="h-3.5 w-3.5" />
                  {exportLoading ? "Exporting..." : "Export Data"}
                </button>
                <Link href="/assessment">
                  <Button size="sm" variant="outline" className="h-8 rounded-xl px-3 text-xs border-slate-200" style={{ fontWeight: 600 }}>
                    New Assessment
                  </Button>
                </Link>
                <Link href="/doctors">
                  <Button size="sm" className="h-8 rounded-xl px-4 text-xs gradient-brand border-0 shadow-brand hover:opacity-90" style={{ fontWeight: 700 }}>
                    Book Follow-up
                  </Button>
                </Link>
              </div>
            </div>

            {/* Tabs */}
            <div className="flex gap-2 overflow-x-auto pb-1">
              {TABS.map(t => (
                <button key={t} onClick={() => setTab(t)}
                  className={`shrink-0 rounded-full px-4 py-1.5 text-xs capitalize transition-all ${tab === t ? "bg-primary text-white" : "bg-white border border-slate-200 text-slate-600 hover:border-slate-300"}`}
                  style={{ fontWeight: tab === t ? 700 : 500 }}>
                  {t}
                </button>
              ))}
            </div>

            {loading ? (
              <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="card h-32 skeleton" />)}</div>
            ) : (
              <>
                {/* OVERVIEW TAB */}
                {tab === "overview" && (
                  <div className="space-y-4">
                    {/* Next Recommended Action — top priority per design spec §10 */}
                    <NextActionCard
                      phq9Severity={latestAssessment?.PHQ9?.severity}
                      gad7Severity={latestAssessment?.GAD7?.severity}
                      hasUpcomingSession={false}
                      lastSessionDaysAgo={
                        summaries.length > 0
                          ? Math.floor((Date.now() - new Date(summaries[0].createdAt).getTime()) / (1000 * 60 * 60 * 24))
                          : null
                      }
                      data-testid="progress-next-action"
                    />

                    {/* Zero-state: no sessions, no assessments, no mood data */}
                    {summaries.length === 0 && assessmentTrends.length === 0 && moodTrends.length === 0 && (
                      <EmptyState
                        data-testid="progress-empty-state"
                        emoji="📈"
                        title="Your journey starts here"
                        description="Take an assessment, log your mood, or book a session to start tracking your progress."
                        action={{ label: "Take Assessment", href: "/assessment" }}
                      />
                    )}
                    {/* Summary stats */}
                    <div data-testid="progress-overview-stats" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                      {[
                        { label: "Sessions", value: summaries.length, icon: Calendar, color: "text-indigo-600 bg-indigo-50" },
                        { label: "Current Risk", value: latestRisk, icon: AlertTriangle, color: latestRisk === "low" ? "text-emerald-600 bg-emerald-50" : "text-amber-600 bg-amber-50" },
                        { label: "PHQ-9", value: latestPHQ9 != null ? `${latestPHQ9}/27` : "—", icon: Brain, color: "text-violet-600 bg-violet-50" },
                        { label: "GAD-7", value: latestGAD7 != null ? `${latestGAD7}/21` : "—", icon: Activity, color: "text-sky-600 bg-sky-50" },
                      ].map((s, i) => {
                        const Icon = s.icon;
                        return (
                          <div key={i} className="card p-4">
                            <div className={`mb-2 inline-flex h-7 w-7 items-center justify-center rounded-lg ${s.color}`}>
                              <Icon className="h-3.5 w-3.5" />
                            </div>
                            <p className="text-[10px] text-slate-400 uppercase tracking-wide" style={{ fontWeight: 600 }}>{s.label}</p>
                            <p className="mt-0.5 text-sm text-slate-900 capitalize truncate" style={{ fontWeight: 800 }}>{s.value}</p>
                          </div>
                        );
                      })}
                    </div>

                    {/* Therapy adherence */}
                    <div className="card p-5">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                          <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>Therapy Adherence</p>
                        </div>
                        <span className="text-xs text-slate-500">{completedThisMonth}/{recommendedSessions} sessions this month</span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                        <div className="h-full rounded-full gradient-brand transition-all duration-1000" style={{ width: `${adherencePct}%` }} />
                      </div>
                      <div className="mt-2 flex justify-between text-[10px] text-slate-400">
                        <span>{adherencePct}% of recommended sessions completed</span>
                        <span>Goal: {recommendedSessions}/month</span>
                      </div>
                    </div>

                    {/* Wellness score trend — per design spec §11 */}
                    {wellnessTrend.length >= 2 && (
                      <div className="card p-5">
                        <div className="flex items-center gap-2 mb-4">
                          <TrendingUp className="h-4 w-4 text-violet-500" />
                          <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>Wellness Score Trend</p>
                          <span className="text-[10px] text-slate-400">(higher is better)</span>
                        </div>
                        <div className="overflow-x-auto">
                          <ResponsiveContainer width="100%" height={160}>
                            <AreaChart data={wellnessTrend}>
                              <defs>
                                <linearGradient id="wellnessGrad" x1="0" y1="0" x2="0" y2="1">
                                  <stop offset="5%" stopColor="#6c63ff" stopOpacity={0.18} />
                                  <stop offset="95%" stopColor="#6c63ff" stopOpacity={0} />
                                </linearGradient>
                              </defs>
                              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                              <XAxis dataKey="index" tickFormatter={v => `#${v}`} tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                              <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                              <Tooltip
                                contentStyle={{ fontSize: 11, borderRadius: 8, border: "1px solid #e2e8f0" }}
                                formatter={(v: any) => [`${v}/100`, "Wellness"]}
                                labelFormatter={v => `Assessment #${v}`}
                              />
                              <Area type="monotone" dataKey="wellness" stroke="#6c63ff" strokeWidth={2} fill="url(#wellnessGrad)" dot={{ r: 3, fill: "#6c63ff" }} />
                            </AreaChart>
                          </ResponsiveContainer>
                        </div>
                      </div>
                    )}

                    {/* Journal activity bar chart — per design spec §11 */}
                    {journalActivity.length > 0 && (
                      <div className="card p-5">
                        <div className="flex items-center gap-2 mb-4">
                          <Activity className="h-4 w-4 text-sky-500" />
                          <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>Mood Log Activity</p>
                        </div>
                        <div className="overflow-x-auto">
                          <ResponsiveContainer width="100%" height={120}>
                            <BarChart data={journalActivity} barSize={16}>
                              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                              <XAxis dataKey="date" tickFormatter={d => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short" })} tick={{ fontSize: 9, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                              <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                              <Tooltip contentStyle={{ fontSize: 11, borderRadius: 8, border: "1px solid #e2e8f0" }} formatter={(v: any) => [v, "Entries"]} />
                              <Bar dataKey="entries" fill="#6c63ff" radius={[4, 4, 0, 0]} opacity={0.8} />
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                      </div>
                    )}

                    {/* Emotional themes */}
                    {topThemes.length > 0 && (
                      <div className="card p-5">
                        <div className="flex items-center gap-2 mb-3">
                          <Sparkles className="h-4 w-4 text-amber-500" />
                          <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>Recurring Themes</p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {topThemes.map(([theme, count]) => (
                            <span key={theme} className="flex items-center gap-1.5 rounded-full border border-violet-100 bg-violet-50 px-3 py-1 text-xs text-violet-700 capitalize" style={{ fontWeight: 500 }}>
                              {theme}
                              <span className="rounded-full bg-violet-200 px-1.5 py-0.5 text-[9px] text-violet-800" style={{ fontWeight: 700 }}>{count}</span>
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Follow-up CTA */}
                    <div className="rounded-xl gradient-brand p-5 text-white">
                      <div className="flex items-center gap-2 mb-2">
                        <Target className="h-4 w-4 opacity-80" />
                        <p className="text-sm opacity-90" style={{ fontWeight: 700 }}>Keep the momentum going</p>
                      </div>
                      <p className="text-xs opacity-80 mb-4 leading-relaxed">
                        Regular sessions lead to better outcomes. Recommended follow-up: {summaries[0]?.followUpInterval || "2 weeks"}.
                      </p>
                      <Link href="/doctors">
                        <button className="rounded-xl bg-white/20 border border-white/30 px-4 py-2 text-xs text-white hover:bg-white/30 transition-colors" style={{ fontWeight: 700 }}>
                          Book Follow-up →
                        </button>
                      </Link>
                    </div>
                  </div>
                )}

                {/* ASSESSMENTS TAB */}
                {tab === "assessments" && (
                  <div className="space-y-4">
                    {assessmentTrends.length < 2 ? (
                      <EmptyState
                        emoji="🧠"
                        title="Not enough data yet"
                        description="Take at least 2 assessments to see trends over time."
                        action={{ label: "Take Assessment", href: "/assessment" }}
                      />
                    ) : (
                      <>
                        {/* PHQ-9 + GAD-7 combined trend */}
                        <div className="card p-5">
                          <div className="flex items-center gap-2 mb-4">
                            <TrendingUp className="h-4 w-4 text-violet-500" />
                            <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>PHQ-9 & GAD-7 Trends</p>
                            <span className="text-[10px] text-slate-400">(lower is better)</span>
                          </div>
                          <ResponsiveContainer width="100%" height={200}>
                            <LineChart data={assessmentTrends}>
                              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                              <XAxis dataKey="index" tickFormatter={v => `#${v}`} tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                              <YAxis domain={[0, 27]} tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                              <Tooltip contentStyle={{ fontSize: 11, borderRadius: 8, border: "1px solid #e2e8f0" }} />
                              <Legend wrapperStyle={{ fontSize: 11 }} />
                              <Line type="monotone" dataKey="phq9" stroke="#6c63ff" strokeWidth={2} dot={{ r: 3 }} name="PHQ-9 (Depression)" connectNulls />
                              <Line type="monotone" dataKey="gad7" stroke="#f43f5e" strokeWidth={2} dot={{ r: 3 }} name="GAD-7 (Anxiety)" connectNulls />
                            </LineChart>
                          </ResponsiveContainer>
                        </div>

                        {/* Score history table */}
                        <div className="card p-5">
                          <p className="text-sm text-slate-900 mb-3" style={{ fontWeight: 700 }}>Assessment History</p>
                          <div className="space-y-2">
                            {[...assessmentTrends].reverse().map((t, i) => (
                              <div key={i} className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-4 py-3">
                                <span className="text-xs text-slate-500">
                                  {t.date ? new Date(t.date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : `Assessment #${t.index}`}
                                </span>
                                <div className="flex items-center gap-4">
                                  {t.phq9 != null && (
                                    <div className="text-center">
                                      <p className="text-[10px] text-slate-400">PHQ-9</p>
                                      <p className="text-sm text-violet-600" style={{ fontWeight: 800 }}>{t.phq9}</p>
                                    </div>
                                  )}
                                  {t.gad7 != null && (
                                    <div className="text-center">
                                      <p className="text-[10px] text-slate-400">GAD-7</p>
                                      <p className="text-sm text-rose-500" style={{ fontWeight: 800 }}>{t.gad7}</p>
                                    </div>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </>
                    )}
                    <Link href="/assessment">
                      <Button variant="outline" className="w-full h-9 rounded-xl text-sm border-slate-200" style={{ fontWeight: 600 }}>
                        Take New Assessment
                      </Button>
                    </Link>
                  </div>
                )}

                {/* SESSIONS TAB */}
                {tab === "sessions" && (
                  <div className="space-y-4">
                    {summaries.length === 0 ? (
                      <EmptyState
                        emoji="📅"
                        title="No session history yet"
                        description="Book a session with a verified therapist to start tracking your therapy journey."
                        action={{ label: "Find a Therapist", href: "/doctors" }}
                      />
                    ) : (
                      <>
                        {/* Session risk/sentiment chart */}
                        {sessionChartData.length >= 2 && (
                          <div className="grid gap-4 lg:grid-cols-2">
                            <div className="card p-5">
                              <p className="text-sm text-slate-900 mb-4" style={{ fontWeight: 700 }}>Risk Level Trend</p>
                              <ResponsiveContainer width="100%" height={150}>
                                <AreaChart data={sessionChartData}>
                                  <defs>
                                    <linearGradient id="riskGrad" x1="0" y1="0" x2="0" y2="1">
                                      <stop offset="5%" stopColor="#6c63ff" stopOpacity={0.15} />
                                      <stop offset="95%" stopColor="#6c63ff" stopOpacity={0} />
                                    </linearGradient>
                                  </defs>
                                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                                  <XAxis dataKey="session" tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                                  <YAxis domain={[0, 4]} ticks={[1,2,3,4]} tickFormatter={v => ["","Low","Mod","High","Crit"][v] || ""} tick={{ fontSize: 9, fill: "#94a3b8" }} axisLine={false} tickLine={false} width={36} />
                                  <Tooltip formatter={(v: any) => [["","Low","Moderate","High","Critical"][v as number] || v, "Risk"]} contentStyle={{ fontSize: 11, borderRadius: 8, border: "1px solid #e2e8f0" }} />
                                  <Area type="monotone" dataKey="risk" stroke="#6c63ff" strokeWidth={2} fill="url(#riskGrad)" dot={{ r: 3, fill: "#6c63ff" }} />
                                </AreaChart>
                              </ResponsiveContainer>
                            </div>
                            <div className="card p-5">
                              <p className="text-sm text-slate-900 mb-4" style={{ fontWeight: 700 }}>Sentiment Trend</p>
                              <ResponsiveContainer width="100%" height={150}>
                                <LineChart data={sessionChartData}>
                                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                                  <XAxis dataKey="session" tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                                  <YAxis domain={[0, 4]} ticks={[1,2,3,4]} tickFormatter={v => ["","Neg","Mixed","Neutral","Pos"][v] || ""} tick={{ fontSize: 9, fill: "#94a3b8" }} axisLine={false} tickLine={false} width={40} />
                                  <Tooltip formatter={(v: any) => [["","Negative","Mixed","Neutral","Positive"][v as number] || v, "Sentiment"]} contentStyle={{ fontSize: 11, borderRadius: 8, border: "1px solid #e2e8f0" }} />
                                  <Line type="monotone" dataKey="sentiment" stroke="#f43f5e" strokeWidth={2} dot={{ r: 3, fill: "#f43f5e" }} />
                                </LineChart>
                              </ResponsiveContainer>
                            </div>
                          </div>
                        )}

                        {/* Session list */}
                        <div className="space-y-3">
                          {summaries.map((s, i) => (
                            <div key={s._id} className="card p-5">
                              <div className="flex items-start justify-between gap-4">
                                <div className="flex-1">
                                  <div className="mb-2 flex items-center gap-2 flex-wrap">
                                    <span className="text-xs text-slate-500">Session {summaries.length - i}</span>
                                    {s.doctorId && <span className="text-xs text-slate-700" style={{ fontWeight: 600 }}>{s.doctorId.name}</span>}
                                    <span className={`rounded-full border px-2 py-0.5 text-[10px] capitalize ${RISK_STYLE[s.riskLevel] || RISK_STYLE.low}`} style={{ fontWeight: 600 }}>
                                      {s.riskLevel} risk
                                    </span>
                                    <span className="text-[10px] text-slate-400">
                                      {new Date(s.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                                    </span>
                                  </div>
                                  <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">{s.summary}</p>
                                  {s.emotionalThemes?.length > 0 && (
                                    <div className="mt-2 flex flex-wrap gap-1">
                                      {s.emotionalThemes.slice(0, 3).map((t, ti) => (
                                        <span key={ti} className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] text-slate-500 capitalize">{t}</span>
                                      ))}
                                    </div>
                                  )}
                                </div>
                                {(s.bookingId?._id) && (
                                  <Link href={`/bookings/${s.bookingId._id}/summary`}>
                                    <button className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-400 hover:text-slate-600 hover:bg-slate-50 transition-colors">
                                      <ChevronRight className="h-4 w-4" />
                                    </button>
                                  </Link>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                )}

                {/* MOOD TAB */}
                {tab === "mood" && (
                  <div className="space-y-4">
                    {moodTrends.length === 0 ? (
                      <EmptyState
                        emoji="💙"
                        title="No mood data yet"
                        description="Start logging your mood daily from the dashboard to see trends here."
                        action={{ label: "Log Mood", href: "/dashboard" }}
                      />
                    ) : (
                      <>
                        {/* Range selector — 7d / 30d / 90d */}
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-slate-400" style={{ fontWeight: 500 }}>Range:</span>
                          {(["7d", "30d", "90d"] as const).map(p => (
                            <button key={p} onClick={() => setMoodPeriod(p)}
                              className={`rounded-full px-3 py-1 text-xs transition-all ${moodPeriod === p ? "bg-primary text-white" : "bg-white border border-slate-200 text-slate-600 hover:border-slate-300"}`}
                              style={{ fontWeight: moodPeriod === p ? 700 : 500 }}>
                              {p}
                            </button>
                          ))}
                        </div>
                        <div className="card p-5">
                          <div className="flex items-center gap-2 mb-4">
                            <Heart className="h-4 w-4 text-rose-500" />
                            <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>Mood Trend (Last {moodPeriod === "7d" ? "7 Days" : moodPeriod === "90d" ? "90 Days" : "30 Days"})</p>
                          </div>
                          <ResponsiveContainer width="100%" height={200}>
                            <AreaChart data={moodTrends}>
                              <defs>
                                <linearGradient id="moodGrad" x1="0" y1="0" x2="0" y2="1">
                                  <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.15} />
                                  <stop offset="95%" stopColor="#f43f5e" stopOpacity={0} />
                                </linearGradient>
                              </defs>
                              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                              <XAxis dataKey="date" tickFormatter={d => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short" })} tick={{ fontSize: 9, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                              <YAxis domain={[0, 10]} tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                              <Tooltip contentStyle={{ fontSize: 11, borderRadius: 8, border: "1px solid #e2e8f0" }} labelFormatter={d => new Date(d).toLocaleDateString("en-IN")} />
                              <Area type="monotone" dataKey="avgMoodScore" stroke="#f43f5e" strokeWidth={2} fill="url(#moodGrad)" name="Mood Score" dot={false} />
                            </AreaChart>
                          </ResponsiveContainer>
                        </div>

                        <div className="card p-5">
                          <p className="text-sm text-slate-900 mb-3" style={{ fontWeight: 700 }}>Sleep & Energy</p>
                          <ResponsiveContainer width="100%" height={160}>
                            <LineChart data={moodTrends}>
                              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                              <XAxis dataKey="date" tickFormatter={d => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short" })} tick={{ fontSize: 9, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                              <YAxis tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                              <Tooltip contentStyle={{ fontSize: 11, borderRadius: 8, border: "1px solid #e2e8f0" }} />
                              <Legend wrapperStyle={{ fontSize: 11 }} />
                              <Line type="monotone" dataKey="avgSleep" stroke="#6c63ff" strokeWidth={2} dot={false} name="Sleep (hrs)" />
                              <Line type="monotone" dataKey="avgEnergy" stroke="#f59e0b" strokeWidth={2} dot={false} name="Energy (1-10)" />
                            </LineChart>
                          </ResponsiveContainer>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </PageContainer>
      </main>
    </AuthGuard>
  );
}
