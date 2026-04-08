"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/layout/Navbar";
import PageContainer from "@/components/layout/PageContainer";
import api from "@/lib/api";
import { getStoredUser } from "@/lib/storage";
import {
  Users, MessageSquare, IndianRupee, TrendingUp, Activity,
  AlertTriangle, CheckCircle2, Clock, BarChart2, Shield,
  Stethoscope, BookOpen, Heart, RefreshCw, Eye
} from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from "recharts";

const DEV_EMAILS = ["naeemshaikh09sss@gmail.com"];
const DEV_USERNAMES = ["mindguard_admin_2026", process.env.NEXT_PUBLIC_ADMIN_USERNAME].filter(Boolean);

type PlatformStats = {
  overview: {
    totalUsers: number; activeToday: number; activeThisWeek: number;
    totalDoctors: number; verifiedDoctors: number; pendingDoctors: number;
    totalBookings: number; completedSessions: number; totalRevenue: number;
    totalChats: number; totalJournals: number; totalMoodLogs: number;
    crisisMessages: number; highRiskUsers: number;
  };
  riskDistribution: { _id: string; count: number }[];
  weeklySignups: { _id: string; count: number }[];
  recentPosts: any[];
};

const COLORS = ["#6c63ff", "#10b981", "#f59e0b", "#ef4444", "#3b82f6"];

export default function DeveloperPage() {
  const router = useRouter();
  const [stats, setStats] = useState<PlatformStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastRefresh, setLastRefresh] = useState(new Date());

  useEffect(() => {
    const user = getStoredUser();
    const adminName = process.env.NEXT_PUBLIC_ADMIN_USERNAME || "mindguard_admin_2026";
    // Only developer role OR the specific admin username can access
    const isDeveloper = user?.role === "developer" || user?.role === "admin" || user?.displayName === adminName;
    if (!user || !isDeveloper) {
      router.push("/");
      return;
    }
    loadStats();
  }, []);

  const loadStats = async () => {
    setLoading(true);
    try {
      const [statsRes, activityRes] = await Promise.allSettled([
        api.get("/admin/stats"),
        api.get("/admin/recent-activity"),
      ]);
      if (statsRes.status === "fulfilled") { setStats(statsRes.value.data.data); setLastRefresh(new Date()); }
      if (activityRes.status === "fulfilled") setRecentActivity(activityRes.value.data.data);
    } catch (e: any) {
      setError(e?.response?.data?.message || "Failed to load stats");
    } finally { setLoading(false); }
  };

  if (loading) return (
    <main className="min-h-screen bg-slate-50/50">
      <Navbar />
      <PageContainer>
        <div className="flex h-96 items-center justify-center">
          <div className="flex flex-col items-center gap-3">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" />
            <p className="text-sm text-slate-500">Loading platform analytics...</p>
          </div>
        </div>
      </PageContainer>
    </main>
  );

  if (error) return (
    <main className="min-h-screen bg-slate-50/50">
      <Navbar />
      <PageContainer>
        <div className="py-16 text-center">
          <p className="text-sm text-red-500 mb-4">{error}</p>
          <button onClick={loadStats} className="text-xs text-primary hover:underline">Retry</button>
        </div>
      </PageContainer>
    </main>
  );

  const o = stats?.overview;
  const riskData = stats?.riskDistribution || [];
  const signupData = stats?.weeklySignups || [];
  const loginMethods = (stats as any)?.loginMethods || {};
  const [recentActivity, setRecentActivity] = useState<any>(null);

  // Revenue calculation (20% commission on completed sessions)
  const estimatedRevenue = o?.totalRevenue || 0;

  return (
    <main className="min-h-screen bg-slate-50/50 pb-16">
      <Navbar />
      <PageContainer>
        <div className="py-6 space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl gradient-brand">
                  <BarChart2 className="h-4 w-4 text-white" />
                </div>
                <h1 className="text-xl text-slate-900" style={{ fontWeight: 900 }}>Developer Analytics</h1>
                <span className="rounded-full bg-red-100 border border-red-200 px-2 py-0.5 text-[10px] text-red-700" style={{ fontWeight: 700 }}>PRIVATE</span>
              </div>
              <p className="text-xs text-slate-500">
                Last updated: {lastRefresh.toLocaleTimeString("en-IN")} · Platform-wide metrics
              </p>
              <a href="/admin" className="text-xs text-primary hover:underline" style={{ fontWeight: 600 }}>← Admin Panel</a>
            </div>
            <button onClick={loadStats}
              className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-600 hover:bg-slate-50 transition-colors"
              style={{ fontWeight: 600 }}>
              <RefreshCw className="h-3.5 w-3.5" /> Refresh
            </button>
          </div>

          {/* Key metrics grid */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: "Total Users", value: o?.totalUsers || 0, icon: Users, color: "bg-violet-50 text-violet-600", sub: `${o?.activeToday || 0} active today` },
              { label: "Verified Doctors", value: o?.verifiedDoctors || 0, icon: Stethoscope, color: "bg-emerald-50 text-emerald-600", sub: `${o?.pendingDoctors || 0} pending review` },
              { label: "Total Sessions", value: o?.completedSessions || 0, icon: CheckCircle2, color: "bg-blue-50 text-blue-600", sub: `${o?.totalBookings || 0} total bookings` },
              { label: "Platform Revenue", value: `₹${(estimatedRevenue).toLocaleString()}`, icon: IndianRupee, color: "bg-amber-50 text-amber-600", sub: "20% commission earned" },
            ].map((s, i) => {
              const Icon = s.icon;
              return (
                <div key={i} className="card p-5">
                  <div className={`mb-3 inline-flex h-9 w-9 items-center justify-center rounded-xl ${s.color}`}>
                    <Icon className="h-4.5 w-4.5" />
                  </div>
                  <p className="text-xs text-slate-400 mb-0.5" style={{ fontWeight: 500 }}>{s.label}</p>
                  <p className="text-2xl text-slate-900" style={{ fontWeight: 900 }}>{s.value}</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">{s.sub}</p>
                </div>
              );
            })}
          </div>

          {/* Secondary metrics */}
          <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {[
              { label: "AI Chats", value: o?.totalChats || 0, icon: MessageSquare, color: "text-violet-600" },
              { label: "Journals", value: o?.totalJournals || 0, icon: BookOpen, color: "text-indigo-600" },
              { label: "Mood Logs", value: o?.totalMoodLogs || 0, icon: Heart, color: "text-rose-600" },
              { label: "Crisis Msgs", value: o?.crisisMessages || 0, icon: AlertTriangle, color: "text-red-600" },
              { label: "High Risk", value: o?.highRiskUsers || 0, icon: Shield, color: "text-orange-600" },
              { label: "Active Week", value: o?.activeThisWeek || 0, icon: Activity, color: "text-emerald-600" },
            ].map((s, i) => {
              const Icon = s.icon;
              return (
                <div key={i} className="card p-4 text-center">
                  <Icon className={`h-5 w-5 mx-auto mb-2 ${s.color}`} />
                  <p className="text-xl text-slate-900" style={{ fontWeight: 900 }}>{s.value}</p>
                  <p className="text-[10px] text-slate-400" style={{ fontWeight: 500 }}>{s.label}</p>
                </div>
              );
            })}
          </div>

          {/* Charts row */}
          <div className="grid gap-5 lg:grid-cols-2">
            {/* Weekly signups */}
            <div className="card p-5">
              <div className="flex items-center gap-2 mb-4">
                <TrendingUp className="h-4 w-4 text-primary" />
                <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>New Users — Last 7 Days</p>
              </div>
              {signupData.length > 0 ? (
                <ResponsiveContainer width="100%" height={180}>
                  <BarChart data={signupData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="_id" tickFormatter={d => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short" })} tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={{ fontSize: 11, borderRadius: 8, border: "1px solid #e2e8f0" }} />
                    <Bar dataKey="count" fill="#6c63ff" radius={[4, 4, 0, 0]} name="New Users" />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-44 items-center justify-center">
                  <p className="text-xs text-slate-400">No signup data yet</p>
                </div>
              )}
            </div>

            {/* Risk distribution */}
            <div className="card p-5">
              <div className="flex items-center gap-2 mb-4">
                <Shield className="h-4 w-4 text-primary" />
                <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>User Risk Distribution</p>
              </div>
              {riskData.length > 0 ? (
                <div className="flex items-center gap-6">
                  <ResponsiveContainer width="50%" height={160}>
                    <PieChart>
                      <Pie data={riskData} dataKey="count" nameKey="_id" cx="50%" cy="50%" outerRadius={65} innerRadius={35}>
                        {riskData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                      </Pie>
                      <Tooltip contentStyle={{ fontSize: 11, borderRadius: 8 }} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="space-y-2">
                    {riskData.map((r, i) => (
                      <div key={r._id} className="flex items-center gap-2">
                        <div className="h-3 w-3 rounded-full shrink-0" style={{ background: COLORS[i % COLORS.length] }} />
                        <span className="text-xs text-slate-600 capitalize" style={{ fontWeight: 600 }}>{r._id}</span>
                        <span className="text-xs text-slate-400">{r.count}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="flex h-44 items-center justify-center">
                  <p className="text-xs text-slate-400">No risk data yet</p>
                </div>
              )}
            </div>
          </div>

          {/* Detailed breakdown */}
          <div className="grid gap-5 lg:grid-cols-3">
            {/* Today's activity */}
            <div className="card p-5">
              <p className="text-sm text-slate-900 mb-4" style={{ fontWeight: 700 }}>Today's Activity</p>
              <div className="space-y-3">
                {[
                  { label: "New Signups", value: (o as any)?.newSignupsToday || 0, color: "text-violet-600" },
                  { label: "Active Users", value: o?.activeToday || 0, color: "text-emerald-600" },
                  { label: "AI Chats Today", value: "—", color: "text-blue-600" },
                  { label: "Crisis Flags", value: o?.crisisMessages || 0, color: "text-red-600" },
                ].map(item => (
                  <div key={item.label} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2">
                    <span className="text-xs text-slate-600" style={{ fontWeight: 500 }}>{item.label}</span>
                    <span className={`text-sm ${item.color}`} style={{ fontWeight: 800 }}>{item.value}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Doctor pipeline */}
            <div className="card p-5">
              <p className="text-sm text-slate-900 mb-4" style={{ fontWeight: 700 }}>Doctor Pipeline</p>
              <div className="space-y-3">
                {[
                  { label: "Total Registered", value: o?.totalDoctors || 0, color: "text-slate-700" },
                  { label: "Verified & Active", value: o?.verifiedDoctors || 0, color: "text-emerald-600" },
                  { label: "Pending Review", value: o?.pendingDoctors || 0, color: "text-amber-600" },
                  { label: "Rejected", value: (o as any)?.rejectedDoctors || 0, color: "text-red-600" },
                ].map(item => (
                  <div key={item.label} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2">
                    <span className="text-xs text-slate-600" style={{ fontWeight: 500 }}>{item.label}</span>
                    <span className={`text-sm ${item.color}`} style={{ fontWeight: 800 }}>{item.value}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Login method split */}
            <div className="card p-5">
              <p className="text-sm text-slate-900 mb-4" style={{ fontWeight: 700 }}>Login Method Split</p>
              <div className="space-y-3">
                {[
                  { label: "Email / Password", key: "email", emoji: "📧" },
                  { label: "Google OAuth", key: "google", emoji: "🔵" },
                  { label: "Phone OTP", key: "phone", emoji: "📱" },
                ].map(item => {
                  const count = loginMethods[item.key] || 0;
                  const total = Object.values(loginMethods).reduce((a: any, b: any) => a + b, 0) as number;
                  const pct = total > 0 ? Math.round((count / total) * 100) : 0;
                  return (
                    <div key={item.key} className="space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-slate-600" style={{ fontWeight: 500 }}>{item.emoji} {item.label}</span>
                        <span className="text-xs text-slate-700" style={{ fontWeight: 700 }}>{count} ({pct}%)</span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-slate-100">
                        <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Platform health */}
          <div className="card p-5">
            <div className="flex items-center gap-2 mb-4">
              <Activity className="h-4 w-4 text-primary" />
              <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>Platform Health</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { label: "Doctor Approval Rate", value: o?.totalDoctors ? `${Math.round(((o.verifiedDoctors || 0) / o.totalDoctors) * 100)}%` : "—", status: "good" },
                { label: "Session Completion Rate", value: o?.totalBookings ? `${Math.round(((o.completedSessions || 0) / o.totalBookings) * 100)}%` : "—", status: "good" },
                { label: "Crisis Detection Rate", value: o?.totalChats ? `${((o.crisisMessages || 0) / o.totalChats * 100).toFixed(1)}%` : "—", status: "info" },
                { label: "High Risk Users", value: o?.totalUsers ? `${((o.highRiskUsers || 0) / o.totalUsers * 100).toFixed(1)}%` : "—", status: o?.highRiskUsers && o.highRiskUsers > 10 ? "warn" : "good" },
              ].map((m, i) => (
                <div key={i} className={`rounded-xl border p-4 ${
                  m.status === "good" ? "border-emerald-200 bg-emerald-50" :
                  m.status === "warn" ? "border-amber-200 bg-amber-50" :
                  "border-blue-200 bg-blue-50"
                }`}>
                  <p className="text-xs text-slate-500 mb-1" style={{ fontWeight: 500 }}>{m.label}</p>
                  <p className={`text-xl ${m.status === "good" ? "text-emerald-700" : m.status === "warn" ? "text-amber-700" : "text-blue-700"}`} style={{ fontWeight: 900 }}>{m.value}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Recent forum posts — moderation feed */}
          {stats?.recentPosts && stats.recentPosts.length > 0 && (
            <div className="card p-5">
              <div className="flex items-center justify-between mb-4">
                <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>Recent Community Posts</p>
                <a href="/admin?tab=overview" className="text-xs text-primary hover:underline" style={{ fontWeight: 600 }}>View all →</a>
              </div>
              <div className="space-y-2">
                {stats.recentPosts.slice(0, 5).map((post: any) => (
                  <div key={post._id} className="flex items-start justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3">
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-slate-700" style={{ fontWeight: 600 }}>{post.authorName}</p>
                      <p className="text-xs text-slate-500 line-clamp-1 mt-0.5">{post.content}</p>
                      <p className="text-[10px] text-slate-400 mt-0.5">{new Date(post.createdAt).toLocaleString("en-IN")}</p>
                    </div>
                    <span className="shrink-0 rounded-full bg-slate-200 px-2 py-0.5 text-[10px] text-slate-500 capitalize" style={{ fontWeight: 500 }}>
                      {post.category || "general"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Recent activity feed */}
          {recentActivity && (
            <div className="grid gap-5 lg:grid-cols-2">
              {/* Recent signups */}
              <div className="card p-5">
                <p className="text-sm text-slate-900 mb-4" style={{ fontWeight: 700 }}>Recent Signups</p>
                <div className="space-y-2">
                  {(recentActivity.recentUsers || []).slice(0, 8).map((u: any) => (
                    <div key={u._id} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2">
                      <div className="flex items-center gap-2">
                        <span className="text-base">{u.avatar || "🦋"}</span>
                        <div>
                          <p className="text-xs text-slate-700" style={{ fontWeight: 600 }}>{u.displayName}</p>
                          <p className="text-[10px] text-slate-400 capitalize">{u.authMethod || "email"}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {(u.currentRiskLevel === "high" || u.currentRiskLevel === "critical") && (
                          <span className="rounded-full bg-red-100 border border-red-200 px-1.5 py-0.5 text-[9px] text-red-700 capitalize" style={{ fontWeight: 600 }}>{u.currentRiskLevel}</span>
                        )}
                        <span className="text-[10px] text-slate-400">{new Date(u.createdAt).toLocaleDateString("en-IN")}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Recent bookings */}
              <div className="card p-5">
                <p className="text-sm text-slate-900 mb-4" style={{ fontWeight: 700 }}>Recent Bookings</p>
                <div className="space-y-2">
                  {(recentActivity.recentBookings || []).slice(0, 8).map((b: any) => (
                    <div key={b._id} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2">
                      <div>
                        <p className="text-xs text-slate-700" style={{ fontWeight: 600 }}>{b.userId?.displayName || "User"}</p>
                        <p className="text-[10px] text-slate-400">{b.doctorId?.name || "Doctor"} · {b.date}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`rounded-full border px-2 py-0.5 text-[9px] capitalize ${
                          b.status === "completed" ? "bg-emerald-50 border-emerald-200 text-emerald-700" :
                          b.status === "upcoming" ? "bg-blue-50 border-blue-200 text-blue-700" :
                          "bg-slate-100 border-slate-200 text-slate-500"
                        }`} style={{ fontWeight: 600 }}>{b.status}</span>
                        <span className="text-xs text-slate-700" style={{ fontWeight: 700 }}>₹{b.amount}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Quick actions */}
          <div className="card p-5">
            <p className="text-sm text-slate-900 mb-4" style={{ fontWeight: 700 }}>Quick Actions</p>
            <div className="flex flex-wrap gap-3">
              {[
                { label: "Admin Panel", href: "/admin", icon: Shield },
                { label: "View All Users", href: "/admin?tab=users", icon: Users },
                { label: "Doctor Approvals", href: "/admin?tab=doctors", icon: Stethoscope },
                { label: "Crisis Alerts", href: "/admin?tab=crisis", icon: AlertTriangle },
                { label: "Manage Coupons", href: "/admin?tab=coupons", icon: IndianRupee },
              ].map(a => {
                const Icon = a.icon;
                return (
                  <a key={a.label} href={a.href}
                    className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs text-slate-700 hover:border-primary/30 hover:bg-primary/5 transition-all"
                    style={{ fontWeight: 600 }}>
                    <Icon className="h-3.5 w-3.5 text-primary" />
                    {a.label}
                  </a>
                );
              })}
            </div>
          </div>

          <p className="text-center text-[10px] text-slate-400">
            🔒 This page is only accessible to platform administrators. All data is encrypted and DPDP Act 2023 compliant.
          </p>
        </div>
      </PageContainer>
    </main>
  );
}
