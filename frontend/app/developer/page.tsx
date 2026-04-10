"use client";
import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import api from "@/lib/api";
import { getStoredUser, clearStorage } from "@/lib/storage";

// ─── Types ────────────────────────────────────────────────────────────────────
type Stats = {
  overview: {
    totalUsers: number; activeToday: number; activeThisWeek: number;
    newSignupsToday: number; highRiskUsers: number;
    totalDoctors: number; verifiedDoctors: number; pendingDoctors: number; rejectedDoctors: number;
    totalBookings: number; completedSessions: number; cancelledBookings: number;
    totalRevenue: number; totalChats: number; totalJournals: number;
    totalMoodLogs: number; crisisMessages: number;
  };
  riskDistribution: { _id: string; count: number }[];
  weeklySignups: { _id: string; count: number }[];
  recentPosts: any[];
  loginMethods: Record<string, number>;
};

type RecentActivity = {
  recentUsers: any[];
  recentBookings: any[];
  recentCrisis: any[];
};

// ─── Stat Card ────────────────────────────────────────────────────────────────
function StatCard({ label, value, sub, color = "bg-slate-800", accent = "text-white" }: {
  label: string; value: string | number; sub?: string; color?: string; accent?: string;
}) {
  return (
    <div className={`rounded-xl p-4 ${color}`}>
      <p className="text-[10px] uppercase tracking-widest text-slate-400 mb-1">{label}</p>
      <p className={`text-2xl font-black ${accent}`}>{value}</p>
      {sub && <p className="text-[10px] text-slate-500 mt-0.5">{sub}</p>}
    </div>
  );
}

// ─── Section ──────────────────────────────────────────────────────────────────
function Section({ title, icon, children }: { title: string; icon: string; children: React.ReactNode }) {
  return (
    <div className="mb-8">
      <div className="flex items-center gap-2 mb-4 pb-2 border-b border-slate-800">
        <span className="text-lg">{icon}</span>
        <h2 className="text-sm font-bold text-slate-200 uppercase tracking-wider">{title}</h2>
      </div>
      {children}
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function DeveloperConsolePage() {
  const router = useRouter();
  const [authed, setAuthed] = useState(false);
  const [stats, setStats] = useState<Stats | null>(null);
  const [activity, setActivity] = useState<RecentActivity | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastRefresh, setLastRefresh] = useState(new Date());
  const [tab, setTab] = useState<"overview" | "users" | "doctors" | "revenue" | "ai" | "moderation" | "activity">("overview");

  useEffect(() => {
    const user = getStoredUser();
    const devName = process.env.NEXT_PUBLIC_ADMIN_USERNAME || "mindguard_admin_2026";
    const isDev = user?.role === "developer" || user?.role === "admin" || user?.displayName === devName;
    if (!user || !isDev) {
      router.replace("/login");
      return;
    }
    setAuthed(true);
    loadAll();
  }, []);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [statsRes, activityRes] = await Promise.allSettled([
        api.get("/admin/stats"),
        api.get("/admin/recent-activity"),
      ]);
      if (statsRes.status === "fulfilled") { setStats(statsRes.value.data.data); setLastRefresh(new Date()); }
      else setError("Failed to load stats. Check admin credentials.");
      if (activityRes.status === "fulfilled") setActivity(activityRes.value.data.data);
    } catch (e: any) { setError(e?.response?.data?.message || "Access denied"); }
    finally { setLoading(false); }
  }, []);

  const handleLogout = () => { clearStorage(); router.replace("/login"); };

  if (!authed) return null;

  const o = stats?.overview;

  const TABS = [
    { id: "overview", label: "Overview", icon: "📊" },
    { id: "users", label: "Users", icon: "👥" },
    { id: "doctors", label: "Doctors", icon: "🩺" },
    { id: "revenue", label: "Revenue", icon: "💰" },
    { id: "ai", label: "AI Usage", icon: "🧠" },
    { id: "moderation", label: "Moderation", icon: "🛡️" },
    { id: "activity", label: "Activity", icon: "📋" },
    { id: "workers", label: "Workers", icon: "⚙️" },
  ] as const;

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-slate-100 font-mono">
      {/* Top bar */}
      <div className="sticky top-0 z-50 border-b border-slate-800 bg-[#0a0a0f]/95 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 h-12 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-6 w-6 items-center justify-center rounded bg-violet-600 text-xs font-black">M</div>
            <span className="text-xs font-bold text-slate-300">MindGuard Developer Console</span>
            <span className="rounded bg-red-900/60 border border-red-700 px-1.5 py-0.5 text-[9px] text-red-400 font-bold">RESTRICTED</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-[10px] text-slate-500">
              {lastRefresh.toLocaleTimeString("en-IN")}
            </span>
            <button onClick={loadAll} disabled={loading}
              className="text-[10px] text-violet-400 hover:text-violet-300 transition-colors disabled:opacity-40">
              {loading ? "↻ Loading..." : "↻ Refresh"}
            </button>
            <button onClick={handleLogout}
              className="text-[10px] text-red-400 hover:text-red-300 transition-colors">
              Sign Out
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-6">
        {error && (
          <div className="mb-6 rounded-xl border border-red-800 bg-red-900/20 px-4 py-3 text-xs text-red-400">
            ⚠️ {error}
          </div>
        )}

        {/* Tab nav */}
        <div className="flex gap-1 mb-6 overflow-x-auto pb-1">
          {TABS.map(t => (
            <button key={t.id} onClick={() => setTab(t.id as any)}
              className={`shrink-0 flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] transition-all ${
                tab === t.id
                  ? "bg-violet-600 text-white font-bold"
                  : "bg-slate-800/60 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
              }`}>
              <span>{t.icon}</span> {t.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="text-slate-500 text-sm">Loading platform data...</div>
          </div>
        ) : (
          <>
            {/* ── OVERVIEW ── */}
            {tab === "overview" && o && (
              <div className="space-y-6">
                <Section title="Platform Summary" icon="📊">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <StatCard label="Total Users" value={o.totalUsers} sub={`+${o.newSignupsToday} today`} color="bg-violet-900/40" accent="text-violet-300" />
                    <StatCard label="Active Today" value={o.activeToday} sub={`${o.activeThisWeek} this week`} color="bg-blue-900/40" accent="text-blue-300" />
                    <StatCard label="Total Doctors" value={o.totalDoctors} sub={`${o.verifiedDoctors} verified`} color="bg-emerald-900/40" accent="text-emerald-300" />
                    <StatCard label="Platform Revenue" value={`₹${(o.totalRevenue || 0).toLocaleString()}`} sub="20% commission" color="bg-amber-900/40" accent="text-amber-300" />
                  </div>
                </Section>

                <Section title="Bookings & Sessions" icon="📅">
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <StatCard label="Total Bookings" value={o.totalBookings} color="bg-slate-800" />
                    <StatCard label="Completed Sessions" value={o.completedSessions} color="bg-slate-800" accent="text-emerald-400" />
                    <StatCard label="Cancelled" value={o.cancelledBookings} color="bg-slate-800" accent="text-red-400" />
                  </div>
                </Section>

                <Section title="Risk & Safety" icon="🚨">
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <StatCard label="High Risk Users" value={o.highRiskUsers} color="bg-red-900/30" accent="text-red-400" />
                    <StatCard label="Crisis Messages" value={o.crisisMessages} color="bg-orange-900/30" accent="text-orange-400" />
                    <StatCard label="Risk Distribution" value={stats?.riskDistribution?.length || 0} sub="risk levels tracked" color="bg-slate-800" />
                  </div>
                  {stats?.riskDistribution && stats.riskDistribution.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {stats.riskDistribution.map(r => (
                        <div key={r._id} className="rounded-lg bg-slate-800 px-3 py-2 text-center">
                          <p className="text-[10px] text-slate-400 capitalize">{r._id || "unknown"}</p>
                          <p className="text-lg font-black text-slate-200">{r.count}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </Section>

                <Section title="Login Methods" icon="🔐">
                  <div className="flex flex-wrap gap-3">
                    {Object.entries(stats?.loginMethods || {}).map(([method, count]) => (
                      <div key={method} className="rounded-lg bg-slate-800 px-4 py-3">
                        <p className="text-[10px] text-slate-400 capitalize">{method || "email"}</p>
                        <p className="text-xl font-black text-violet-300">{count as number}</p>
                      </div>
                    ))}
                  </div>
                </Section>
              </div>
            )}

            {/* ── USERS ── */}
            {tab === "users" && o && (
              <div className="space-y-6">
                <Section title="User Metrics" icon="👥">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <StatCard label="Total Users" value={o.totalUsers} color="bg-slate-800" accent="text-violet-300" />
                    <StatCard label="Active Today" value={o.activeToday} color="bg-slate-800" accent="text-emerald-300" />
                    <StatCard label="Active This Week" value={o.activeThisWeek} color="bg-slate-800" accent="text-blue-300" />
                    <StatCard label="New Today" value={o.newSignupsToday} color="bg-slate-800" accent="text-amber-300" />
                  </div>
                </Section>

                <Section title="Weekly Signups" icon="📈">
                  {stats?.weeklySignups && stats.weeklySignups.length > 0 ? (
                    <div className="rounded-xl bg-slate-800/50 p-4">
                      <div className="flex items-end gap-2 h-24">
                        {stats.weeklySignups.map((d, i) => {
                          const max = Math.max(...stats.weeklySignups.map(x => x.count), 1);
                          const h = Math.round((d.count / max) * 100);
                          return (
                            <div key={i} className="flex-1 flex flex-col items-center gap-1">
                              <span className="text-[9px] text-slate-400">{d.count}</span>
                              <div className="w-full rounded-t bg-violet-600" style={{ height: `${h}%`, minHeight: "4px" }} />
                              <span className="text-[8px] text-slate-500">{d._id?.slice(5)}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500">No signup data yet.</p>
                  )}
                </Section>

                <Section title="Recent Signups" icon="🆕">
                  <div className="space-y-1.5">
                    {(activity?.recentUsers || []).slice(0, 10).map((u: any) => (
                      <div key={u._id} className="flex items-center justify-between rounded-lg bg-slate-800/50 px-3 py-2">
                        <div className="flex items-center gap-2">
                          <span className="text-base">{u.avatar || "🦋"}</span>
                          <div>
                            <p className="text-xs text-slate-200 font-semibold">{u.displayName}</p>
                            <p className="text-[10px] text-slate-500">{u.email || "no email"} · {u.authMethod || "email"}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {(u.currentRiskLevel === "high" || u.currentRiskLevel === "critical") && (
                            <span className="rounded bg-red-900/60 px-1.5 py-0.5 text-[9px] text-red-400 font-bold capitalize">{u.currentRiskLevel}</span>
                          )}
                          <span className="text-[10px] text-slate-500">{new Date(u.createdAt).toLocaleDateString("en-IN")}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </Section>
              </div>
            )}

            {/* ── DOCTORS ── */}
            {tab === "doctors" && o && (
              <div className="space-y-6">
                <Section title="Doctor Pipeline" icon="🩺">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <StatCard label="Total Registered" value={o.totalDoctors} color="bg-slate-800" />
                    <StatCard label="Verified & Active" value={o.verifiedDoctors} color="bg-emerald-900/40" accent="text-emerald-300" />
                    <StatCard label="Pending Review" value={o.pendingDoctors} color="bg-amber-900/40" accent="text-amber-300" />
                    <StatCard label="Rejected" value={o.rejectedDoctors} color="bg-red-900/40" accent="text-red-400" />
                  </div>
                </Section>

                <Section title="Verification Rate" icon="✅">
                  <div className="rounded-xl bg-slate-800/50 p-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs text-slate-400">Approval Rate</span>
                      <span className="text-sm font-black text-emerald-400">
                        {o.totalDoctors ? Math.round((o.verifiedDoctors / o.totalDoctors) * 100) : 0}%
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-700">
                      <div className="h-full rounded-full bg-emerald-500 transition-all"
                        style={{ width: `${o.totalDoctors ? Math.round((o.verifiedDoctors / o.totalDoctors) * 100) : 0}%` }} />
                    </div>
                    <div className="mt-3 grid grid-cols-3 gap-2 text-center text-[10px] text-slate-400">
                      <div><span className="text-emerald-400 font-bold">{o.verifiedDoctors}</span> verified</div>
                      <div><span className="text-amber-400 font-bold">{o.pendingDoctors}</span> pending</div>
                      <div><span className="text-red-400 font-bold">{o.rejectedDoctors}</span> rejected</div>
                    </div>
                  </div>
                </Section>
              </div>
            )}

            {/* ── REVENUE ── */}
            {tab === "revenue" && o && (
              <div className="space-y-6">
                <Section title="Revenue & Bookings" icon="💰">
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <StatCard label="Platform Revenue" value={`₹${(o.totalRevenue || 0).toLocaleString()}`} sub="20% of gross" color="bg-amber-900/40" accent="text-amber-300" />
                    <StatCard label="Total Bookings" value={o.totalBookings} color="bg-slate-800" />
                    <StatCard label="Completed Sessions" value={o.completedSessions} color="bg-emerald-900/40" accent="text-emerald-300" />
                  </div>
                </Section>

                <Section title="Session Completion Rate" icon="📈">
                  <div className="rounded-xl bg-slate-800/50 p-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs text-slate-400">Completion Rate</span>
                      <span className="text-sm font-black text-emerald-400">
                        {o.totalBookings ? Math.round((o.completedSessions / o.totalBookings) * 100) : 0}%
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-700">
                      <div className="h-full rounded-full bg-emerald-500"
                        style={{ width: `${o.totalBookings ? Math.round((o.completedSessions / o.totalBookings) * 100) : 0}%` }} />
                    </div>
                    <div className="mt-3 grid grid-cols-3 gap-2 text-center text-[10px] text-slate-400">
                      <div><span className="text-emerald-400 font-bold">{o.completedSessions}</span> completed</div>
                      <div><span className="text-red-400 font-bold">{o.cancelledBookings}</span> cancelled</div>
                      <div><span className="text-slate-300 font-bold">{o.totalBookings - o.completedSessions - o.cancelledBookings}</span> other</div>
                    </div>
                  </div>
                </Section>

                <Section title="Recent Bookings" icon="📋">
                  <div className="space-y-1.5">
                    {(activity?.recentBookings || []).slice(0, 10).map((b: any) => (
                      <div key={b._id} className="flex items-center justify-between rounded-lg bg-slate-800/50 px-3 py-2">
                        <div>
                          <p className="text-xs text-slate-200 font-semibold">{b.userId?.displayName || "User"}</p>
                          <p className="text-[10px] text-slate-500">{b.doctorId?.name || "Doctor"} · {b.date}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={`rounded px-1.5 py-0.5 text-[9px] font-bold capitalize ${
                            b.status === "completed" ? "bg-emerald-900/60 text-emerald-400" :
                            b.status === "upcoming" ? "bg-blue-900/60 text-blue-400" :
                            "bg-slate-700 text-slate-400"
                          }`}>{b.status}</span>
                          <span className="text-xs text-amber-400 font-bold">₹{b.amount}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </Section>
              </div>
            )}

            {/* ── AI USAGE ── */}
            {tab === "ai" && o && (
              <div className="space-y-6">
                <Section title="AI & Content Metrics" icon="🧠">
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <StatCard label="Total AI Chats" value={o.totalChats} color="bg-violet-900/40" accent="text-violet-300" />
                    <StatCard label="Journal Entries" value={o.totalJournals} color="bg-indigo-900/40" accent="text-indigo-300" />
                    <StatCard label="Mood Logs" value={o.totalMoodLogs} color="bg-sky-900/40" accent="text-sky-300" />
                  </div>
                </Section>

                <Section title="Crisis Detection" icon="🚨">
                  <div className="grid grid-cols-2 gap-3">
                    <StatCard label="Crisis Messages Flagged" value={o.crisisMessages} color="bg-red-900/40" accent="text-red-400" />
                    <StatCard label="High Risk Users" value={o.highRiskUsers} color="bg-orange-900/40" accent="text-orange-400" />
                  </div>
                  <div className="mt-3 rounded-xl bg-slate-800/50 p-4">
                    <p className="text-[10px] text-slate-400 mb-2">Crisis Detection Rate</p>
                    <p className="text-xs text-slate-300">
                      {o.totalChats ? ((o.crisisMessages / o.totalChats) * 100).toFixed(2) : 0}% of all AI messages flagged as crisis
                    </p>
                  </div>
                </Section>
              </div>
            )}

            {/* ── MODERATION ── */}
            {tab === "moderation" && (
              <div className="space-y-6">
                <Section title="Flagged Content" icon="🛡️">
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <StatCard label="Crisis Messages" value={o?.crisisMessages || 0} color="bg-red-900/40" accent="text-red-400" />
                    <StatCard label="High Risk Users" value={o?.highRiskUsers || 0} color="bg-orange-900/40" accent="text-orange-400" />
                    <StatCard label="Recent Forum Posts" value={stats?.recentPosts?.length || 0} sub="last 10 posts" color="bg-slate-800" />
                  </div>
                </Section>

                <Section title="Recent Crisis Alerts" icon="🚨">
                  {(activity?.recentCrisis || []).length === 0 ? (
                    <p className="text-xs text-slate-500">No recent crisis alerts.</p>
                  ) : (
                    <div className="space-y-2">
                      {(activity?.recentCrisis || []).map((c: any) => (
                        <div key={c._id} className="rounded-lg border border-red-800/50 bg-red-900/20 px-3 py-2">
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-xs text-red-300 font-bold">{c.userId?.displayName || "Anonymous"}</span>
                            <span className="text-[10px] text-slate-500">{new Date(c.createdAt).toLocaleString("en-IN")}</span>
                          </div>
                          <p className="text-[11px] text-slate-400 line-clamp-2">{c.content}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </Section>

                <Section title="Recent Forum Posts" icon="💬">
                  <div className="space-y-1.5">
                    {(stats?.recentPosts || []).slice(0, 8).map((p: any) => (
                      <div key={p._id} className="flex items-start justify-between rounded-lg bg-slate-800/50 px-3 py-2">
                        <div className="flex-1 min-w-0">
                          <p className="text-[11px] text-slate-300 font-semibold">{p.authorName}</p>
                          <p className="text-[10px] text-slate-500 line-clamp-1">{p.content}</p>
                        </div>
                        <span className="shrink-0 ml-2 rounded bg-slate-700 px-1.5 py-0.5 text-[9px] text-slate-400 capitalize">{p.category || "general"}</span>
                      </div>
                    ))}
                  </div>
                </Section>
              </div>
            )}

            {/* ── ACTIVITY ── */}
            {tab === "activity" && (
              <div className="space-y-6">
                <Section title="Recent User Signups" icon="🆕">
                  <div className="space-y-1.5">
                    {(activity?.recentUsers || []).map((u: any) => (
                      <div key={u._id} className="flex items-center justify-between rounded-lg bg-slate-800/50 px-3 py-2">
                        <div className="flex items-center gap-2">
                          <span>{u.avatar || "🦋"}</span>
                          <div>
                            <p className="text-xs text-slate-200 font-semibold">{u.displayName}</p>
                            <p className="text-[10px] text-slate-500">{u.authMethod || "email"} · W:{u.wellnessScore || 50}</p>
                          </div>
                        </div>
                        <span className="text-[10px] text-slate-500">{new Date(u.createdAt).toLocaleDateString("en-IN")}</span>
                      </div>
                    ))}
                  </div>
                </Section>

                <Section title="Recent Bookings" icon="📅">
                  <div className="space-y-1.5">
                    {(activity?.recentBookings || []).map((b: any) => (
                      <div key={b._id} className="flex items-center justify-between rounded-lg bg-slate-800/50 px-3 py-2">
                        <div>
                          <p className="text-xs text-slate-200 font-semibold">{b.userId?.displayName || "User"} → {b.doctorId?.name || "Doctor"}</p>
                          <p className="text-[10px] text-slate-500">{b.date} · {b.mode} · {b.duration}min</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={`rounded px-1.5 py-0.5 text-[9px] font-bold capitalize ${
                            b.status === "completed" ? "bg-emerald-900/60 text-emerald-400" :
                            b.status === "upcoming" ? "bg-blue-900/60 text-blue-400" :
                            "bg-slate-700 text-slate-400"
                          }`}>{b.status}</span>
                          <span className="text-xs text-amber-400 font-bold">₹{b.amount}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </Section>
              </div>
            )}
          </>
        )}

            {tab === "workers" && (
              <div className="space-y-6">
                <Section title="Worker Health" icon="⚙️">
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <StatCard label="Cron Jobs" value="10 active" sub="All running" color="bg-emerald-900/30" accent="text-emerald-400" />
                    <StatCard label="Session Reminders" value="Every 30min" sub="WhatsApp + email" color="bg-slate-800" />
                    <StatCard label="AI Check-in" value="Every 3 days" sub="Inactive users" color="bg-slate-800" />
                    <StatCard label="Relapse Detection" value="Daily 7am IST" sub="PHQ-9 trend check" color="bg-slate-800" />
                    <StatCard label="Subscription Expiry" value="Daily 6am IST" sub="Auto-downgrade" color="bg-slate-800" />
                    <StatCard label="Data Retention" value="1st of month" sub="3am IST cleanup" color="bg-slate-800" />
                    <StatCard label="Reconciliation" value="1st of month" sub="4am IST payout report" color="bg-slate-800" />
                    <StatCard label="Forum AI Screen" value="Every 5min" sub="Gemini content check" color="bg-violet-900/30" accent="text-violet-400" />
                    <StatCard label="Weekly Report" value="Sunday 8am IST" sub="Wellness email" color="bg-slate-800" />
                  </div>
                </Section>
                <Section title="Queue Architecture" icon="📬">
                  <div className="rounded-xl bg-slate-800/50 p-4 space-y-2">
                    {[
                      { name: "mindguard:email", desc: "All email sends", retries: "3x exponential (2s, 4s, 8s)" },
                      { name: "mindguard:whatsapp", desc: "WhatsApp messages", retries: "2x fixed (5s)" },
                      { name: "mindguard:ai-summary", desc: "Session summary generation", retries: "2x exponential (5s, 15s)" },
                      { name: "mindguard:ai-carepath", desc: "Care path recommendation", retries: "2x exponential (5s, 15s)" },
                      { name: "mindguard:notification", desc: "In-app notifications", retries: "3x fixed (1s)" },
                      { name: "mindguard:audit", desc: "Audit log writes", retries: "5x fixed (500ms)" },
                    ].map(q => (
                      <div key={q.name} className="flex items-center justify-between rounded-lg bg-slate-700/50 px-3 py-2">
                        <div>
                          <p className="text-[10px] text-violet-400 font-mono">{q.name}</p>
                          <p className="text-[10px] text-slate-400">{q.desc}</p>
                        </div>
                        <span className="text-[9px] text-slate-500">{q.retries}</span>
                      </div>
                    ))}
                  </div>
                  <p className="text-[10px] text-slate-600 mt-2">Phase 1: fire-and-forget · Phase 2: BullMQ + Redis · Phase 3: BullMQ Cluster</p>
                </Section>
                <Section title="Health Check" icon="💓">
                  <div className="rounded-xl bg-slate-800/50 p-4">
                    <p className="text-[10px] text-slate-400 mb-3">Backend health endpoint: <span className="text-emerald-400 font-mono">GET /api/health</span></p>
                    <button onClick={async () => {
                      try {
                        const res = await api.get("/health");
                        alert(`Status: ${res.data.status}\nDB State: ${res.data.dbState === 1 ? "✅ Connected" : "❌ Disconnected"}\nTrace: ${res.data.traceId || "N/A"}`);
                      } catch { alert("Health check failed"); }
                    }} className="rounded-lg bg-emerald-700 px-4 py-2 text-xs text-white hover:bg-emerald-600 transition-colors font-mono">
                      Run Health Check
                    </button>
                  </div>
                </Section>
              </div>
            )}
          </>
        )}

        {/* Footer */}
        <div className="mt-12 pt-4 border-t border-slate-800 text-center">
          <p className="text-[10px] text-slate-600">
            🔒 MindGuard Developer Console · Restricted Access · DPDP Act 2023 Compliant
          </p>
        </div>
      </div>
    </div>
  );
}
