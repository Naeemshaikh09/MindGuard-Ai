"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/layout/Navbar";
import PageContainer from "@/components/layout/PageContainer";
import AuthGuard from "@/components/auth/AuthGuard";
import api from "@/lib/api";
import { getStoredUser } from "@/lib/storage";
import {
  Users, MessageSquare, AlertTriangle, BookOpen, Trash2,
  ShieldAlert, CheckCircle2, XCircle, Flag, Stethoscope,
  ChevronDown, ChevronUp, FileText, Shield, Award
} from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { Button } from "@/components/ui/button";
import { toast } from "@/lib/toast";

type Stats = {
  overview: { totalUsers: number; activeToday: number; highRiskUsers: number; totalChats: number; totalJournals: number; crisisMessages: number };
  riskDistribution: { _id: string; count: number }[];
  weeklySignups: { _id: string; count: number }[];
  recentPosts: { _id: string; content: string; authorName: string; createdAt: string }[];
};
type PendingDoctor = {
  _id: string; name: string; category: string; degree: string; email: string;
  yearsOfExperience: number; createdAt: string; verificationStatus: string;
  registrationNumber: string; issuingAuthority: string; phone: string;
  identityVerification?: { identityStatus: string; identityNotes: string; aadhaarSubmitted: boolean; panSubmitted: boolean; selfieSubmitted: boolean; phoneVerified: boolean; emailVerified: boolean };
  credentialVerification?: { credentialStatus: string; credentialNotes: string; degreeVerified: boolean; registrationVerified: boolean; institutionVerified: boolean };
  platformApproval?: { adminReviewed: boolean; approvalNotes: string };
  documents?: { degreeCertificate: string; registrationProof: string; governmentId: string; panCard: string };
  verificationHistory?: { status: string; adminId?: string; timestamp: string; notes: string }[];
};
type Report = { _id: string; reportType: string; description: string; status: string; createdAt: string; reportedBy?: { displayName: string }; reportedUser?: { displayName: string }; reportedDoctor?: { name: string } };

const RISK_COLOR: Record<string, string> = {
  critical: "bg-red-50 text-red-700", high: "bg-orange-50 text-orange-700",
  moderate: "bg-amber-50 text-amber-700", low: "bg-emerald-50 text-emerald-700",
};
const TABS = ["overview", "doctors", "bookings", "reports", "crisis", "moderation", "coupons", "users"] as const;
type Tab = typeof TABS[number];

export default function AdminPage() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("overview");
  const [stats, setStats] = useState<Stats | null>(null);
  const [pendingDoctors, setPendingDoctors] = useState<PendingDoctor[]>([]);
  const [reports, setReports] = useState<Report[]>([]);
  const [crisisAlerts, setCrisisAlerts] = useState<any[]>([]);
  const [crisisSpike, setCrisisSpike] = useState<{ count: number; isSpike: boolean } | null>(null);
  const [moderationPosts, setModerationPosts] = useState<any[]>([]);
  const [coupons, setCoupons] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [adminBookings, setAdminBookings] = useState<any[]>([]);
  const [adminBookingsTotal, setAdminBookingsTotal] = useState(0);
  const [adminBookingsFilter, setAdminBookingsFilter] = useState("all");
  const [adminBookingsPage, setAdminBookingsPage] = useState(1);
  const [adminBookingsTotalPages, setAdminBookingsTotalPages] = useState(1);
  const [adminBookingsSearch, setAdminBookingsSearch] = useState("");
  const [adminBookingStats, setAdminBookingStats] = useState<Record<string, number>>({});
  const [userSearch, setUserSearch] = useState("");
  const [userRisk, setUserRisk] = useState("");
  const [newCoupon, setNewCoupon] = useState({ code: "", discountType: "percent", discountValue: "10", maxUses: "100", description: "", expiresAt: "" });
  const [savingCoupon, setSavingCoupon] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const user = getStoredUser();
    const adminName = process.env.NEXT_PUBLIC_ADMIN_USERNAME || "admin";
    if (!user || (user.role !== "admin" && user.role !== "developer" && user.displayName !== adminName)) {
      router.push("/dashboard");
      return;
    }
    loadStats();
  }, []);

  useEffect(() => {
    if (tab === "doctors") loadPendingDoctors();
    if (tab === "reports") loadReports();
    if (tab === "crisis") loadCrisisAlerts();
    if (tab === "moderation") api.get("/admin/forum/moderation-queue?status=auto_hidden").then(r => setModerationPosts(r.data.data.posts || [])).catch(() => {});
    if (tab === "coupons") api.get("/coupons").then(r => setCoupons(r.data.data.coupons || [])).catch(() => {});
    if (tab === "bookings") { setAdminBookingsPage(1); loadAdminBookings(adminBookingsFilter, 1, adminBookingsSearch); }
    if (tab === "users") {
      // Auto-load first page on tab switch
      api.get("/admin/users").then(r => setUsers(r.data.data.users || [])).catch(() => {});
    }
    if (tab === "overview") {
      // Fetch booking stats for overview summary card
      api.get("/admin/bookings/stats").then(r => setAdminBookingStats(r.data.data.stats || {})).catch(() => {});
    }
  }, [tab]);

  const loadStats = async () => {
    try {
      const [statsRes] = await Promise.all([
        api.get("/admin/stats"),
        api.get("/admin/bookings/stats").then(r => setAdminBookingStats(r.data.data.stats || {})).catch(() => {}),
      ]);
      setStats(statsRes.data.data);
    }
    catch (e: any) {
      if (e?.response?.status === 403) {
        router.push("/dashboard");
        return;
      }
      setError(e?.response?.data?.message || "Failed to load stats");
    }
    finally { setLoading(false); }
  };

  const loadPendingDoctors = async () => {
    try { const res = await api.get("/admin/doctors?status=pending"); setPendingDoctors(res.data.data.doctors || []); }
    catch { /* silent */ }
  };

  const loadAdminBookings = async (filter = adminBookingsFilter, page = adminBookingsPage, search = adminBookingsSearch) => {
    const params = new URLSearchParams({ page: String(page) });
    if (filter !== "all") params.set("status", filter);
    if (search.trim()) params.set("search", search.trim());
    try {
      const res = await api.get(`/admin/bookings?${params}`);
      setAdminBookings(res.data.data.bookings || []);
      setAdminBookingsTotal(res.data.data.total || 0);
      setAdminBookingsTotalPages(res.data.data.totalPages || 1);
    } catch { /* silent */ }
  };

  const loadReports = async () => {
    try { const res = await api.get("/doctor/reports?status=pending"); setReports(res.data.data.reports || []); }
    catch { /* silent */ }
  };

  const loadCrisisAlerts = async () => {
    try {
      const res = await api.get("/admin/crisis-alerts");
      setCrisisAlerts(res.data.data.alerts || []);
      // v2 arch: also fetch crisis spike indicator
      const spikeRes = await api.get("/admin/crisis-spike");
      setCrisisSpike(spikeRes.data.data);
    }
    catch { /* silent */ }
  };

  const verifyDoctor = async (id: string, status: "approved" | "rejected") => {
    try {
      await api.put(`/admin/doctors/${id}/verify`, { status, notes: status === "approved" ? "Verified by admin" : "Rejected by admin" });
      toast.success(`Doctor ${status} successfully.`);
      loadPendingDoctors();
    } catch { toast.error("Failed to update doctor status."); }
  };

  const resolveReport = async (id: string, status: "resolved" | "dismissed") => {
    try {
      await api.put(`/doctor/reports/${id}`, { status, adminNotes: `Marked as ${status} by admin` });
      toast.success(`Report ${status}.`);
      loadReports();
    } catch { toast.error("Failed to update report."); }
  };

  const deletePost = async (id: string) => {
    if (!window.confirm("Delete this post?")) return;
    try { await api.delete(`/admin/forum/${id}`); toast.success("Post deleted."); loadStats(); }
    catch { toast.error("Failed to delete post."); }
  };

  if (loading) return (
    <AuthGuard>
      <main className="min-h-screen bg-slate-50/50"><Navbar />
        <div className="flex h-96 items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div>
      </main>
    </AuthGuard>
  );

  return (
    <AuthGuard>
      <main className="min-h-screen bg-slate-50/50 pb-16">
        <Navbar />
        <PageContainer>
          <div className="py-6 space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-lg text-slate-900" style={{ fontWeight: 800 }}>Admin Dashboard</h1>
                <p className="text-xs text-slate-500">Platform overview, moderation, and doctor approvals</p>
              </div>
              <a href="/developer" className="flex items-center gap-1.5 rounded-xl border border-violet-200 bg-violet-50 px-3 py-1.5 text-xs text-violet-700 hover:bg-violet-100 transition-colors" style={{ fontWeight: 600 }}>
                📊 Developer Analytics
              </a>
            </div>

            {error === "2FA_REQUIRED" ? (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4" data-testid="admin-2fa-required">
                <p className="text-sm text-amber-800 mb-2" style={{ fontWeight: 700 }}>Two-Factor Authentication Required</p>
                <p className="text-xs text-amber-700 mb-3">This section requires 2FA. Set it up in Settings to access it.</p>
                <a href="/settings" className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 text-xs text-white hover:bg-amber-700 transition-colors" style={{ fontWeight: 700 }}>
                  Go to Settings → Enable 2FA
                </a>
              </div>
            ) : error ? (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-600" data-testid="admin-error">{error}</div>
            ) : null}

            {/* Tabs */}
            <div className="flex gap-2 flex-wrap" data-testid="admin-tabs">
              {TABS.map(t => (
                <button key={t} onClick={() => setTab(t)}
                  className={`rounded-full px-4 py-1.5 text-xs capitalize transition-all ${tab === t ? "bg-primary text-white" : "bg-white border border-slate-200 text-slate-600 hover:border-slate-300"}`}
                  style={{ fontWeight: tab === t ? 700 : 500 }}
                  data-testid={`admin-tab-${t}`}>
                  {t}
                </button>
              ))}
            </div>

            {/* OVERVIEW */}
            {tab === "overview" && stats && (
              <>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6" data-testid="admin-stats-grid">
                  {[
                    { label: "Total Users", value: stats.overview.totalUsers, icon: <Users className="h-4 w-4" />, color: "bg-indigo-50 text-indigo-600" },
                    { label: "Active Today", value: stats.overview.activeToday, icon: <Users className="h-4 w-4" />, color: "bg-emerald-50 text-emerald-600" },
                    { label: "High Risk", value: stats.overview.highRiskUsers, icon: <AlertTriangle className="h-4 w-4" />, color: "bg-rose-50 text-rose-600" },
                    { label: "Total Chats", value: stats.overview.totalChats, icon: <MessageSquare className="h-4 w-4" />, color: "bg-violet-50 text-violet-600" },
                    { label: "Journals", value: stats.overview.totalJournals, icon: <BookOpen className="h-4 w-4" />, color: "bg-amber-50 text-amber-600" },
                    { label: "Crisis Msgs", value: stats.overview.crisisMessages, icon: <ShieldAlert className="h-4 w-4" />, color: "bg-red-50 text-red-600" },
                  ].map((c, i) => (
                    <div key={i} className="card p-4">
                      <div className={`mb-2 flex h-8 w-8 items-center justify-center rounded-lg ${c.color}`}>{c.icon}</div>
                      <p className="text-xs text-slate-400" style={{ fontWeight: 500 }}>{c.label}</p>
                      <p className="text-2xl text-slate-900" style={{ fontWeight: 900 }}>{c.value}</p>
                    </div>
                  ))}
                </div>

                {/* Doctor pipeline quick view */}
                <div className="grid gap-3 sm:grid-cols-3">
                  {[
                    { label: "Verified Doctors", value: (stats.overview as any).verifiedDoctors || 0, color: "text-emerald-600", bg: "bg-emerald-50 border-emerald-200" },
                    { label: "Pending Review", value: (stats.overview as any).pendingDoctors || 0, color: "text-amber-600", bg: "bg-amber-50 border-amber-200" },
                    { label: "New Today", value: (stats.overview as any).newSignupsToday || 0, color: "text-violet-600", bg: "bg-violet-50 border-violet-200" },
                  ].map((s, i) => (
                    <div key={i} className={`rounded-xl border p-4 ${s.bg}`}>
                      <p className="text-xs text-slate-500 mb-1" style={{ fontWeight: 500 }}>{s.label}</p>
                      <p className={`text-2xl ${s.color}`} style={{ fontWeight: 900 }}>{s.value}</p>
                    </div>
                  ))}
                </div>

                {/* Revenue & bookings */}
                <div className="grid gap-3 sm:grid-cols-4">
                  {[
                    { label: "Platform Revenue", value: `₹${((stats.overview as any).totalRevenue || 0).toLocaleString()}`, sub: "20% commission", color: "text-emerald-600" },
                    { label: "Total Bookings", value: (stats.overview as any).totalBookings || 0, sub: "all time", color: "text-blue-600" },
                    { label: "Completed Sessions", value: (stats.overview as any).completedSessions || 0, sub: "paid out", color: "text-violet-600" },
                    { label: "Cancelled", value: (stats.overview as any).cancelledBookings || 0, sub: "refunded", color: "text-slate-500" },
                  ].map((s, i) => (
                    <div key={i} className="card p-4">
                      <p className="text-xs text-slate-400 mb-1" style={{ fontWeight: 500 }}>{s.label}</p>
                      <p className={`text-xl ${s.color}`} style={{ fontWeight: 900 }}>{s.value}</p>
                      <p className="text-[10px] text-slate-400 mt-0.5">{s.sub}</p>
                    </div>
                  ))}
                </div>

                {/* Booking status breakdown */}
                {Object.keys(adminBookingStats).length > 0 && (
                  <div className="card p-5" data-testid="admin-booking-stats-card">
                    <p className="mb-3 text-sm text-slate-900" style={{ fontWeight: 700 }}>Booking Status Breakdown</p>
                    <div className="flex flex-wrap gap-3">
                      {[
                        { key: "upcoming", label: "Upcoming", color: "bg-blue-50 border-blue-200 text-blue-700" },
                        { key: "completed", label: "Completed", color: "bg-emerald-50 border-emerald-200 text-emerald-700" },
                        { key: "cancelled", label: "Cancelled", color: "bg-red-50 border-red-200 text-red-600" },
                        { key: "in_progress", label: "In Progress", color: "bg-amber-50 border-amber-200 text-amber-700" },
                        { key: "no_show", label: "No Show", color: "bg-slate-50 border-slate-200 text-slate-500" },
                      ].map(s => adminBookingStats[s.key] ? (
                        <div key={s.key} className={`rounded-xl border px-4 py-3 text-center ${s.color}`}>
                          <p className="text-2xl" style={{ fontWeight: 900 }}>{adminBookingStats[s.key]}</p>
                          <p className="text-xs" style={{ fontWeight: 600 }}>{s.label}</p>
                        </div>
                      ) : null)}
                    </div>
                  </div>
                )}

                <div className="grid gap-4 lg:grid-cols-2">
                  <div className="card p-5">
                    <p className="mb-3 text-sm text-slate-900" style={{ fontWeight: 700 }}>Risk Distribution</p>
                    <div className="flex flex-wrap gap-3">
                      {stats.riskDistribution.map(r => (
                        <div key={r._id} className={`rounded-xl px-4 py-3 text-center ${RISK_COLOR[r._id] || "bg-slate-50 text-slate-600"}`}>
                          <p className="text-2xl" style={{ fontWeight: 900 }}>{r.count}</p>
                          <p className="text-xs capitalize" style={{ fontWeight: 600 }}>{r._id}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Weekly signups chart */}
                  <div className="card p-5">
                    <p className="mb-3 text-sm text-slate-900" style={{ fontWeight: 700 }}>New Users (Last 7 Days)</p>
                    {stats.weeklySignups?.length > 0 ? (
                      <ResponsiveContainer width="100%" height={120}>
                        <BarChart data={stats.weeklySignups}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                          <XAxis dataKey="_id" tickFormatter={d => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short" })} tick={{ fontSize: 9, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                          <YAxis tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                          <Tooltip contentStyle={{ fontSize: 11, borderRadius: 8, border: "1px solid #e2e8f0" }} />
                          <Bar dataKey="count" fill="#6c63ff" radius={[4, 4, 0, 0]} name="New Users" />
                        </BarChart>
                      </ResponsiveContainer>
                    ) : (
                      <p className="text-xs text-slate-400 py-4 text-center">No signups data yet.</p>
                    )}
                  </div>
                </div>

                {/* Recent forum posts */}
                <div className="card p-5">
                  <p className="mb-3 text-sm text-slate-900" style={{ fontWeight: 700 }}>Recent Forum Posts</p>
                  <div className="space-y-2">
                    {stats.recentPosts.slice(0, 5).map(post => (
                      <div key={post._id} className="flex items-start justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3">
                        <div className="flex-1 min-w-0">
                          <p className="text-xs text-slate-600" style={{ fontWeight: 700 }}>{post.authorName}</p>
                          <p className="mt-0.5 text-xs text-slate-500 line-clamp-1">{post.content}</p>
                        </div>
                        <Button variant="outline" size="sm" onClick={() => deletePost(post._id)}
                          className="shrink-0 h-7 rounded-lg border-red-200 text-red-500 hover:bg-red-50 text-xs px-2" style={{ fontWeight: 600 }}>
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* DOCTORS APPROVAL — 3-Layer Verification */}
            {tab === "doctors" && (
              <div data-testid="admin-doctors-panel">
                <DoctorVerificationPanel
                  pendingDoctors={pendingDoctors}
                  onRefresh={loadPendingDoctors}
                />
              </div>
            )}

            {/* BOOKINGS OVERVIEW */}
            {tab === "bookings" && (
              <div className="space-y-4" data-testid="admin-bookings-panel">
                {/* Search + filter row */}
                <div className="flex flex-wrap gap-2 items-center">
                  <input
                    value={adminBookingsSearch}
                    onChange={e => setAdminBookingsSearch(e.target.value)}
                    onKeyDown={e => { if (e.key === "Enter") { setAdminBookingsPage(1); loadAdminBookings(adminBookingsFilter, 1, adminBookingsSearch); } }}
                    placeholder="Search by user or doctor name..."
                    className="flex-1 min-w-[180px] h-9 rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-primary"
                  />
                  <Button size="sm" onClick={() => { setAdminBookingsPage(1); loadAdminBookings(adminBookingsFilter, 1, adminBookingsSearch); }}
                    className="h-9 rounded-xl px-4 text-xs gradient-brand border-0" style={{ fontWeight: 700 }}>
                    Search
                  </Button>
                </div>

                {/* Status filter chips */}
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <p className="text-xs text-slate-500">{adminBookingsTotal} bookings · page {adminBookingsPage} of {adminBookingsTotalPages}</p>
                  <div className="flex gap-2 flex-wrap">
                    {["all", "upcoming", "completed", "cancelled", "in_progress"].map(s => (
                      <button key={s} onClick={() => {
                        setAdminBookingsFilter(s);
                        setAdminBookingsPage(1);
                        loadAdminBookings(s, 1, adminBookingsSearch);
                      }}
                        className={`rounded-full px-3 py-1 text-xs capitalize transition-all ${adminBookingsFilter === s ? "bg-primary text-white" : "bg-white border border-slate-200 text-slate-600 hover:border-slate-300"}`}
                        style={{ fontWeight: adminBookingsFilter === s ? 700 : 500 }}
                        data-testid={`admin-bookings-filter-${s}`}>
                        {s.replace("_", " ")}
                      </button>
                    ))}
                  </div>
                </div>

                {adminBookings.length === 0 ? (
                  <div className="card p-10 text-center" data-testid="admin-bookings-empty">
                    <BookOpen className="h-10 w-10 text-slate-300 mx-auto mb-3" />
                    <p className="text-sm text-slate-400">No bookings found.</p>
                  </div>
                ) : (
                  <>
                    <div className="space-y-2" data-testid="admin-bookings-list">
                      {adminBookings.map((b: any) => (
                        <div key={b._id} className="card p-4 flex items-start justify-between gap-4" data-testid={`admin-booking-${b._id}`}>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap mb-1">
                              <p className="text-xs text-slate-900" style={{ fontWeight: 700 }}>
                                {b.userId?.displayName || "User"} → {b.doctorId?.name || "Doctor"}
                              </p>
                              <span className={`rounded-full border px-2 py-0.5 text-[10px] capitalize ${
                                b.status === "upcoming" ? "bg-blue-50 border-blue-200 text-blue-700" :
                                b.status === "completed" ? "bg-emerald-50 border-emerald-200 text-emerald-700" :
                                b.status === "cancelled" ? "bg-red-50 border-red-200 text-red-600" :
                                b.status === "in_progress" ? "bg-amber-50 border-amber-200 text-amber-700" :
                                "bg-slate-50 border-slate-200 text-slate-500"
                              }`} style={{ fontWeight: 600 }}>
                                {b.status.replace("_", " ")}
                              </span>
                              <span className={`rounded-full border px-2 py-0.5 text-[10px] ${
                                b.paymentStatus === "paid" ? "bg-emerald-50 border-emerald-200 text-emerald-700" :
                                b.paymentStatus === "pending" ? "bg-amber-50 border-amber-200 text-amber-700" :
                                "bg-red-50 border-red-200 text-red-600"
                              }`} style={{ fontWeight: 600 }}>
                                {b.paymentStatus}
                              </span>
                            </div>
                            <div className="flex flex-wrap gap-3 text-[10px] text-slate-400">
                              <span>{b.date} at {b.time}</span>
                              <span>·</span>
                              <span>{b.duration}min · {b.mode}</span>
                              <span>·</span>
                              <span className="text-slate-700" style={{ fontWeight: 600 }}>₹{b.amount}</span>
                              {b.invoiceId && <><span>·</span><span className="font-mono">{b.invoiceId}</span></>}
                            </div>
                          </div>
                          <p className="text-[10px] text-slate-400 shrink-0">{new Date(b.createdAt).toLocaleDateString("en-IN")}</p>
                        </div>
                      ))}
                    </div>

                    {/* Pagination */}
                    {adminBookingsTotalPages > 1 && (
                      <div className="flex items-center justify-center gap-2" data-testid="admin-bookings-pagination">
                        <Button variant="outline" size="sm" disabled={adminBookingsPage <= 1}
                          onClick={() => { const p = adminBookingsPage - 1; setAdminBookingsPage(p); loadAdminBookings(adminBookingsFilter, p, adminBookingsSearch); }}
                          className="h-8 rounded-xl text-xs border-slate-200" style={{ fontWeight: 600 }}>
                          Previous
                        </Button>
                        <span className="text-xs text-slate-500">Page {adminBookingsPage} of {adminBookingsTotalPages}</span>
                        <Button variant="outline" size="sm" disabled={adminBookingsPage >= adminBookingsTotalPages}
                          onClick={() => { const p = adminBookingsPage + 1; setAdminBookingsPage(p); loadAdminBookings(adminBookingsFilter, p, adminBookingsSearch); }}
                          className="h-8 rounded-xl text-xs border-slate-200" style={{ fontWeight: 600 }}>
                          Next
                        </Button>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {/* REPORTS */}
            {tab === "reports" && (
              <div className="space-y-3">
                <p className="text-xs text-slate-500">{reports.length} pending reports</p>
                {reports.length === 0 ? (
                  <div className="card p-10 text-center">
                    <Flag className="h-10 w-10 text-slate-300 mx-auto mb-3" />
                    <p className="text-sm text-slate-400">No pending reports.</p>
                  </div>
                ) : reports.map(r => (
                  <div key={r._id} className="card p-5">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <p className="text-xs text-slate-900 capitalize" style={{ fontWeight: 700 }}>{r.reportType?.replace("_", " ")}</p>
                          <span className="rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] text-amber-700" style={{ fontWeight: 600 }}>{r.status}</span>
                        </div>
                        <p className="text-xs text-slate-500 mb-1">{r.description}</p>
                        <div className="flex flex-wrap gap-2 text-[10px] text-slate-400">
                          {r.reportedBy && <span>By: {r.reportedBy.displayName}</span>}
                          {r.reportedUser && <span>· Against user: {r.reportedUser.displayName}</span>}
                          {r.reportedDoctor && <span>· Against doctor: {r.reportedDoctor.name}</span>}
                          <span>· {new Date(r.createdAt).toLocaleDateString("en-IN")}</span>
                        </div>
                      </div>
                      <div className="flex gap-2 shrink-0">
                        <Button size="sm" onClick={() => resolveReport(r._id, "resolved")}
                          className="h-7 rounded-lg px-3 text-[10px] bg-emerald-500 hover:bg-emerald-600 text-white border-0" style={{ fontWeight: 700 }}>
                          Resolve
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => resolveReport(r._id, "dismissed")}
                          className="h-7 rounded-lg px-3 text-[10px] border-slate-200 text-slate-500" style={{ fontWeight: 600 }}>
                          Dismiss
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* CRISIS ALERTS */}
            {tab === "crisis" && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-slate-500">{crisisAlerts.length} crisis alerts</p>
                  {crisisSpike && (
                    <div className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs ${crisisSpike.isSpike ? "bg-red-100 text-red-700 border border-red-300" : "bg-slate-100 text-slate-600"}`} style={{ fontWeight: 600 }}>
                      <ShieldAlert className="h-3 w-3" />
                      {crisisSpike.count} crisis flags in last 1hr
                      {crisisSpike.isSpike && " ⚠️ SPIKE"}
                    </div>
                  )}
                </div>
                {crisisAlerts.length === 0 ? (
                  <div className="card p-10 text-center">
                    <ShieldAlert className="h-10 w-10 text-slate-300 mx-auto mb-3" />
                    <p className="text-sm text-slate-400">No active crisis alerts.</p>
                    <p className="text-xs text-slate-400 mt-1">Crisis messages will appear here when detected.</p>
                  </div>
                ) : crisisAlerts.map((alert: any) => (
                  <div key={alert._id} className="card p-5 border-l-4 border-red-400">
                    <div className="flex items-start gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-100">
                        <AlertTriangle className="h-4 w-4 text-red-500" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                          <p className="text-xs text-slate-900" style={{ fontWeight: 700 }}>{alert.userId?.displayName || "Anonymous"}</p>
                          <span className={`rounded-full border px-2 py-0.5 text-[10px] capitalize ${RISK_COLOR[alert.crisisLevel] || RISK_COLOR.high}`} style={{ fontWeight: 600 }}>
                            {alert.crisisLevel} risk
                          </span>
                          <span className="text-[10px] text-slate-400">{new Date(alert.createdAt).toLocaleString("en-IN")}</span>
                        </div>
                        <p className="text-xs text-slate-600 mb-3 leading-relaxed line-clamp-3">{alert.content}</p>
                        <div className="flex gap-2">
                          <a href="/therapist" target="_blank" rel="noopener noreferrer">
                            <Button size="sm" variant="outline" className="h-7 rounded-lg px-3 text-[10px] border-red-200 text-red-600 hover:bg-red-50" style={{ fontWeight: 600 }}>
                              View Helplines
                            </Button>
                          </a>
                          {alert.userId?._id && (
                            <Button size="sm" variant="outline" onClick={async () => {
                              try {
                                await api.post("/notifications", {
                                  userId: alert.userId._id,
                                  type: 'system',
                                  title: 'Support team has been notified',
                                  message: 'Our team has reviewed your message. Please reach out to iCall: 9152987821 if you need immediate support. 💙',
                                });
                                toast.success('User notified');
                              } catch { toast.error('Failed to notify user'); }
                            }} className="h-7 rounded-lg px-3 text-[10px] border-slate-200" style={{ fontWeight: 600 }}>
                              Notify User
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* COUPONS TAB */}
            {tab === "coupons" && (
              <div className="space-y-4">
                {/* Create coupon */}
                <div className="card p-5">
                  <p className="text-sm text-slate-900 mb-4" style={{ fontWeight: 700 }}>Create Coupon</p>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-[10px] text-slate-500 uppercase tracking-wide" style={{ fontWeight: 600 }}>Code</label>
                      <input value={newCoupon.code} onChange={e => setNewCoupon(c => ({ ...c, code: e.target.value.toUpperCase() }))}
                        placeholder="STUDENT40" className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:border-primary uppercase" />
                    </div>
                    <div>
                      <label className="mb-1 block text-[10px] text-slate-500 uppercase tracking-wide" style={{ fontWeight: 600 }}>Type</label>
                      <select value={newCoupon.discountType} onChange={e => setNewCoupon(c => ({ ...c, discountType: e.target.value }))}
                        className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:border-primary">
                        <option value="percent">Percent (%)</option>
                        <option value="flat">Flat (₹)</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-[10px] text-slate-500 uppercase tracking-wide" style={{ fontWeight: 600 }}>Value</label>
                      <input type="number" value={newCoupon.discountValue} onChange={e => setNewCoupon(c => ({ ...c, discountValue: e.target.value }))}
                        placeholder="10" className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:border-primary" />
                    </div>
                    <div>
                      <label className="mb-1 block text-[10px] text-slate-500 uppercase tracking-wide" style={{ fontWeight: 600 }}>Max Uses</label>
                      <input type="number" value={newCoupon.maxUses} onChange={e => setNewCoupon(c => ({ ...c, maxUses: e.target.value }))}
                        placeholder="100" className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:border-primary" />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-[10px] text-slate-500 uppercase tracking-wide" style={{ fontWeight: 600 }}>Description</label>
                      <input value={newCoupon.description} onChange={e => setNewCoupon(c => ({ ...c, description: e.target.value }))}
                        placeholder="Student discount" className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:border-primary" />
                    </div>
                    <div>
                      <label className="mb-1 block text-[10px] text-slate-500 uppercase tracking-wide" style={{ fontWeight: 600 }}>Expiry Date <span className="normal-case text-slate-400">(optional)</span></label>
                      <input type="date" value={newCoupon.expiresAt} onChange={e => setNewCoupon(c => ({ ...c, expiresAt: e.target.value }))}
                        min={new Date().toISOString().split("T")[0]}
                        className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:border-primary" />
                    </div>
                  </div>
                  <Button onClick={async () => {
                    setSavingCoupon(true);
                    try {
                      await api.post("/coupons/create", {
                        code: newCoupon.code,
                        discountType: newCoupon.discountType,
                        discountValue: Number(newCoupon.discountValue),
                        maxUses: Number(newCoupon.maxUses),
                        description: newCoupon.description,
                        ...(newCoupon.expiresAt ? { expiresAt: new Date(newCoupon.expiresAt).toISOString() } : {}),
                      });
                      setNewCoupon({ code: "", discountType: "percent", discountValue: "10", maxUses: "100", description: "", expiresAt: "" });
                      const res = await api.get("/coupons");
                      setCoupons(res.data.data.coupons || []);
                    } catch (e: any) { toast.error(e?.response?.data?.message || "Failed to create coupon"); }
                    finally { setSavingCoupon(false); }
                  }} disabled={savingCoupon || !newCoupon.code}
                    className="mt-3 h-9 rounded-xl px-5 text-sm gradient-brand border-0 shadow-brand hover:opacity-90" style={{ fontWeight: 700 }}>
                    {savingCoupon ? "Creating..." : "Create Coupon"}
                  </Button>
                </div>

                {/* Coupon list */}
                <div className="space-y-2">
                  <p className="text-xs text-slate-500">{coupons.length} coupons</p>
                  {coupons.length === 0 ? (
                    <div className="card p-8 text-center"><p className="text-sm text-slate-400">No coupons yet.</p></div>
                  ) : coupons.map((c: any) => (
                    <div key={c._id} className="card p-4 flex items-center justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>{c.code}</p>
                          <span className={`rounded-full border px-2 py-0.5 text-[10px] ${c.isActive ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-red-200 bg-red-50 text-red-600"}`} style={{ fontWeight: 600 }}>
                            {c.isActive ? "Active" : "Inactive"}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500">
                          {c.discountType === "percent" ? `${c.discountValue}% off` : `₹${c.discountValue} off`}
                          {" · "}{c.usedCount}/{c.maxUses} used
                          {c.description && ` · ${c.description}`}
                          {c.expiresAt && ` · Expires ${new Date(c.expiresAt).toLocaleDateString("en-IN")}`}
                        </p>
                      </div>
                      <Button size="sm" variant="outline" onClick={async () => {
                        try {
                          await api.put(`/coupons/${c._id}`, { isActive: !c.isActive });
                          const res = await api.get("/coupons");
                          setCoupons(res.data.data.coupons || []);
                        } catch { /* silent */ }
                      }} className="h-7 rounded-lg px-3 text-[10px] border-slate-200" style={{ fontWeight: 600 }}>
                        {c.isActive ? "Deactivate" : "Activate"}
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* MODERATION QUEUE */}
            {tab === "moderation" && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-slate-500">{moderationPosts.length} posts pending review</p>
                  <Button size="sm" variant="outline" onClick={() => api.get("/admin/forum/moderation-queue?status=auto_hidden").then(r => setModerationPosts(r.data.data.posts || [])).catch(() => {})}
                    className="h-7 rounded-lg px-3 text-[10px] border-slate-200" style={{ fontWeight: 600 }}>Refresh</Button>
                </div>
                {moderationPosts.length === 0 ? (
                  <div className="card p-10 text-center">
                    <Shield className="h-10 w-10 text-slate-300 mx-auto mb-3" />
                    <p className="text-sm text-slate-400">No posts in moderation queue.</p>
                  </div>
                ) : moderationPosts.map((post: any) => (
                  <div key={post._id} className="card p-4 border-l-4 border-amber-400">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <p className="text-xs text-slate-900" style={{ fontWeight: 700 }}>{post.authorName}</p>
                          <span className="rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] text-amber-700" style={{ fontWeight: 600 }}>{post.moderationReason || "auto_hidden"}</span>
                          <span className="text-[10px] text-slate-400">{new Date(post.createdAt).toLocaleString("en-IN")}</span>
                        </div>
                        <p className="text-xs text-slate-600 leading-relaxed">{post.content?.slice(0, 200)}{post.content?.length > 200 ? "..." : ""}</p>
                      </div>
                      <div className="flex gap-1.5 shrink-0">
                        <Button size="sm" onClick={async () => {
                          try { await api.put(`/admin/forum/${post._id}/moderate`, { action: "approve" }); setModerationPosts(p => p.filter(x => x._id !== post._id)); toast.success("Post approved."); }
                          catch { toast.error("Failed."); }
                        }} className="h-7 rounded-lg px-2 text-[10px] bg-emerald-500 text-white border-0 hover:bg-emerald-600" style={{ fontWeight: 700 }}>Approve</Button>
                        <Button size="sm" variant="outline" onClick={async () => {
                          try { await api.put(`/admin/forum/${post._id}/moderate`, { action: "remove" }); setModerationPosts(p => p.filter(x => x._id !== post._id)); toast.success("Post removed."); }
                          catch { toast.error("Failed."); }
                        }} className="h-7 rounded-lg px-2 text-[10px] border-red-200 text-red-600 hover:bg-red-50" style={{ fontWeight: 600 }}>Remove</Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* USERS TAB */}
            {tab === "users" && (
              <div className="space-y-4">
                <div className="flex gap-2">
                  <input value={userSearch} onChange={e => setUserSearch(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === "Enter") {
                        const params = new URLSearchParams();
                        if (userSearch) params.set("search", userSearch);
                        if (userRisk) params.set("risk", userRisk);
                        api.get(`/admin/users?${params}`).then(r => setUsers(r.data.data.users || [])).catch(() => {});
                      }
                    }}
                    placeholder="Search by username..."
                    className="flex-1 h-9 rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-primary" />
                  <select value={userRisk} onChange={e => {
                    setUserRisk(e.target.value);
                    const params = new URLSearchParams();
                    if (userSearch) params.set("search", userSearch);
                    if (e.target.value) params.set("risk", e.target.value);
                    api.get(`/admin/users?${params}`).then(r => setUsers(r.data.data.users || [])).catch(() => {});
                  }}
                    className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs outline-none focus:border-primary" style={{ fontWeight: 500 }}>
                    <option value="">All Risk Levels</option>
                    <option value="low">Low</option>
                    <option value="moderate">Moderate</option>
                    <option value="high">High</option>
                    <option value="critical">Critical</option>
                  </select>
                  <Button size="sm" onClick={() => {
                    const params = new URLSearchParams();
                    if (userSearch) params.set("search", userSearch);
                    if (userRisk) params.set("risk", userRisk);
                    api.get(`/admin/users?${params}`).then(r => setUsers(r.data.data.users || [])).catch(() => {});
                  }} className="h-9 rounded-xl px-4 text-xs gradient-brand border-0" style={{ fontWeight: 700 }}>
                    Search
                  </Button>
                </div>
                <p className="text-xs text-slate-500">{users.length} users found</p>
                {users.length === 0 ? (
                  <div className="card p-10 text-center">
                    <Users className="h-10 w-10 text-slate-300 mx-auto mb-3" />
                    <p className="text-sm text-slate-400">No users found.</p>
                  </div>
                ) : (
                  <div className="space-y-2" data-testid="admin-users-list">
                    {users.map((u: any) => (
                      <div key={u._id} className="card p-4 flex items-center justify-between gap-4" data-testid={`admin-user-${u._id}`}>
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 overflow-hidden">
                            {u.avatar && (u.avatar.startsWith("http") || u.avatar.startsWith("data:")) ? (
                              <img src={u.avatar} alt="" className="h-full w-full object-cover" />
                            ) : (
                              <span className="text-base">{u.avatar || "🦋"}</span>
                            )}
                          </div>
                          <div>
                            <p className="text-xs text-slate-900" style={{ fontWeight: 700 }}>{u.displayName}</p>
                            <div className="flex items-center gap-2 text-[10px] text-slate-400">
                              <span className="capitalize">{u.authMethod || "email"}</span>
                              <span>·</span>
                              <span>{new Date(u.createdAt).toLocaleDateString("en-IN")}</span>
                              {u.email && <><span>·</span><span className="truncate max-w-[120px]">{u.email}</span></>}
                            </div>
                            {/* v2 arch: show lastLoginAt + lastLoginIP */}
                            {u.lastLoginAt && (
                              <div className="flex items-center gap-2 text-[10px] text-slate-400 mt-0.5">
                                <span>Last login: {new Date(u.lastLoginAt).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span>
                                {u.lastLoginIP && <><span>·</span><span>IP: {u.lastLoginIP}</span></>}
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className={`rounded-full border px-2 py-0.5 text-[10px] capitalize ${RISK_COLOR[u.currentRiskLevel] || RISK_COLOR.low}`} style={{ fontWeight: 600 }}>
                            {u.currentRiskLevel || "low"}
                          </span>
                          <span className="text-[10px] text-slate-400">W:{u.wellnessScore || 50}</span>
                          {u.role === "admin" && (
                            <span className="rounded-full bg-violet-50 border border-violet-200 px-2 py-0.5 text-[10px] text-violet-700" style={{ fontWeight: 600 }}>admin</span>
                          )}
                          {u.role === "developer" && (
                            <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] text-white" style={{ fontWeight: 600 }}>dev</span>
                          )}
                          {/* v2 arch: force logout button */}
                          <Button size="sm" variant="outline" onClick={async () => {
                            try {
                              await api.put(`/admin/users/${u._id}/force-logout`);
                              toast.success(`${u.displayName} logged out from all devices.`);
                            } catch { toast.error("Failed to force logout."); }
                          }} className="h-6 rounded-lg px-2 text-[10px] border-red-200 text-red-600 hover:bg-red-50" style={{ fontWeight: 600 }}>
                            Force Logout
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </PageContainer>
      </main>
    </AuthGuard>
  );
}

// ─── 3-Layer Doctor Verification Panel ───────────────────────────────────────
function DoctorVerificationPanel({ pendingDoctors, onRefresh }: { pendingDoctors: PendingDoctor[]; onRefresh: () => void }) {
  const [expanded, setExpanded] = useState<string | null>(null);
  const [layerNotes, setLayerNotes] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState("pending");
  const [allDoctors, setAllDoctors] = useState<PendingDoctor[]>([]);
  const [loadingAll, setLoadingAll] = useState(false);

  useEffect(() => {
    loadAll(filterStatus);
  }, [filterStatus]);

  const loadAll = async (status: string) => {
    setLoadingAll(true);
    try {
      const res = await api.get(`/admin/doctors?status=${status}`);
      setAllDoctors(res.data.data.doctors || []);
    } catch { /* silent */ }
    finally { setLoadingAll(false); }
  };

  const updateLayer = async (doctorId: string, layer: string, status: string) => {
    const key = `${doctorId}_${layer}`;
    setSaving(key);
    try {
      // Use named endpoints per spec tasks.md 8.2–8.6
      if (layer === "identity" && status === "verified") {
        await api.post(`/admin/doctors/${doctorId}/approve-layer1`, { notes: layerNotes[key] || "" });
      } else if (layer === "credential" && status === "verified") {
        await api.post(`/admin/doctors/${doctorId}/approve-layer2`, { notes: layerNotes[key] || "" });
      } else if (layer === "platform" && status === "verified") {
        await api.post(`/admin/doctors/${doctorId}/approve`, { notes: layerNotes[key] || "" });
      } else if (status === "rejected") {
        await api.post(`/admin/doctors/${doctorId}/reject`, { reason: layerNotes[key] || `Layer "${layer}" rejected.` });
      } else {
        // Fallback to legacy combined endpoint for other transitions
        await api.put(`/admin/doctors/${doctorId}/verification-layer`, {
          layer, status, notes: layerNotes[key] || "",
        });
      }
      toast.success(`Layer "${layer}" marked as ${status}`);
      loadAll(filterStatus);
      onRefresh();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "Failed to update layer");
    } finally {
      setSaving(null);
    }
  };

  const LAYER_STATUS_COLOR: Record<string, string> = {
    verified: "bg-emerald-50 border-emerald-200 text-emerald-700",
    rejected: "bg-red-50 border-red-200 text-red-600",
    pending: "bg-amber-50 border-amber-200 text-amber-700",
  };

  const OVERALL_STATUS_COLOR: Record<string, string> = {
    approved: "bg-emerald-50 border-emerald-200 text-emerald-700",
    rejected: "bg-red-50 border-red-200 text-red-600",
    pending: "bg-amber-50 border-amber-200 text-amber-700",
    under_review: "bg-blue-50 border-blue-200 text-blue-700",
    needs_correction: "bg-orange-50 border-orange-200 text-orange-700",
  };

  const doctors = allDoctors;

  return (
    <div className="space-y-4">
      {/* Filter tabs */}
      <div className="flex gap-2 flex-wrap">
        {["pending", "under_review", "approved", "rejected", "all"].map(s => (
          <button key={s} onClick={() => setFilterStatus(s)}
            className={`rounded-full px-3 py-1 text-xs capitalize transition-all ${filterStatus === s ? "bg-primary text-white" : "bg-white border border-slate-200 text-slate-600"}`}
            style={{ fontWeight: filterStatus === s ? 700 : 500 }}>
            {s.replace("_", " ")}
          </button>
        ))}
      </div>

      <p className="text-xs text-slate-500">{doctors.length} doctors</p>

      {loadingAll ? (
        <div className="space-y-3">{[1,2].map(i => <div key={i} className="card h-20 skeleton" />)}</div>
      ) : doctors.length === 0 ? (
        <div className="card p-10 text-center">
          <Stethoscope className="h-10 w-10 text-slate-300 mx-auto mb-3" />
          <p className="text-sm text-slate-400">No doctors with this status.</p>
        </div>
      ) : doctors.map(doc => {
        const isOpen = expanded === doc._id;
        const idStatus = doc.identityVerification?.identityStatus || "pending";
        const credStatus = doc.credentialVerification?.credentialStatus || "pending";
        const platformReviewed = doc.platformApproval?.adminReviewed;

        return (
          <div key={doc._id} className="card overflow-hidden">
            {/* Header row */}
            <div className="p-5 flex items-start justify-between gap-4 cursor-pointer" onClick={() => setExpanded(isOpen ? null : doc._id)}>
              <div className="flex-1">
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>{doc.name}</p>
                  <span className={`rounded-full border px-2 py-0.5 text-[10px] capitalize ${OVERALL_STATUS_COLOR[doc.verificationStatus] || OVERALL_STATUS_COLOR.pending}`} style={{ fontWeight: 600 }}>
                    {doc.verificationStatus?.replace("_", " ")}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2 text-xs text-slate-500">
                  <span className="capitalize">{doc.category?.replace("_", " ")}</span>
                  <span>·</span><span>{doc.degree}</span>
                  <span>·</span><span>{doc.email}</span>
                </div>
                {/* Layer status pills */}
                <div className="mt-2 flex gap-2 flex-wrap">
                  <span className={`flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] ${LAYER_STATUS_COLOR[idStatus]}`} style={{ fontWeight: 600 }}>
                    <Shield className="h-2.5 w-2.5" /> Identity: {idStatus}
                  </span>
                  <span className={`flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] ${LAYER_STATUS_COLOR[credStatus]}`} style={{ fontWeight: 600 }}>
                    <Award className="h-2.5 w-2.5" /> Credentials: {credStatus}
                  </span>
                  <span className={`flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] ${platformReviewed ? "bg-emerald-50 border-emerald-200 text-emerald-700" : "bg-slate-50 border-slate-200 text-slate-500"}`} style={{ fontWeight: 600 }}>
                    <CheckCircle2 className="h-2.5 w-2.5" /> Platform: {platformReviewed ? "reviewed" : "pending"}
                  </span>
                </div>
              </div>
              <div className="shrink-0 text-slate-400">
                {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </div>
            </div>

            {/* Expanded 3-layer review */}
            {isOpen && (
              <div className="border-t border-slate-100 p-5 space-y-5 bg-slate-50/50">
                {/* Doctor details */}
                <div className="grid gap-3 sm:grid-cols-2 text-xs text-slate-600">
                  <div><span className="text-slate-400">Registration No:</span> <span style={{ fontWeight: 600 }}>{doc.registrationNumber || "—"}</span></div>
                  <div><span className="text-slate-400">Issuing Authority:</span> <span style={{ fontWeight: 600 }}>{doc.issuingAuthority || "—"}</span></div>
                  <div><span className="text-slate-400">Phone:</span> <span style={{ fontWeight: 600 }}>{doc.phone || "—"}</span></div>
                  <div><span className="text-slate-400">Applied:</span> <span style={{ fontWeight: 600 }}>{new Date(doc.createdAt).toLocaleDateString("en-IN")}</span></div>
                </div>

                {/* Documents */}
                {doc.documents && (
                  <div>
                    <p className="text-xs text-slate-700 mb-2" style={{ fontWeight: 700 }}>Uploaded Documents</p>
                    <div className="flex flex-wrap gap-2">
                      {[
                        { label: "Degree Certificate", field: "degreeCertificate", url: doc.documents.degreeCertificate },
                        { label: "Registration Proof", field: "registrationProof", url: doc.documents.registrationProof },
                        { label: "Government ID", field: "governmentId", url: doc.documents.governmentId },
                        { label: "PAN Card", field: "panCard", url: doc.documents.panCard },
                      ].map(d => (
                        <SignedDocButton
                          key={d.field}
                          label={d.label}
                          fieldName={d.field}
                          doctorId={doc._id}
                          hasDoc={!!d.url}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {/* Layer 1 — Identity */}
                <VerificationLayerCard
                  title="Layer 1 — Identity Verification"
                  icon={<Shield className="h-4 w-4 text-blue-500" />}
                  status={idStatus}
                  layerKey="identity"
                  checks={[
                    { label: "Aadhaar / Govt ID submitted", done: doc.identityVerification?.aadhaarSubmitted },
                    { label: "PAN submitted", done: doc.identityVerification?.panSubmitted },
                    { label: "Selfie submitted", done: doc.identityVerification?.selfieSubmitted },
                    { label: "Phone verified", done: doc.identityVerification?.phoneVerified },
                  ]}
                  notes={layerNotes[`${doc._id}_identity`] || doc.identityVerification?.identityNotes || ""}
                  onNotesChange={v => setLayerNotes(n => ({ ...n, [`${doc._id}_identity`]: v }))}
                  onVerify={() => updateLayer(doc._id, "identity", "verified")}
                  onReject={() => updateLayer(doc._id, "identity", "rejected")}
                  saving={saving === `${doc._id}_identity`}
                />

                {/* Layer 2 — Credentials */}
                <VerificationLayerCard
                  title="Layer 2 — Credential Verification"
                  icon={<Award className="h-4 w-4 text-violet-500" />}
                  status={credStatus}
                  layerKey="credential"
                  checks={[
                    { label: "Degree certificate verified", done: doc.credentialVerification?.degreeVerified },
                    { label: "Registration number verified", done: doc.credentialVerification?.registrationVerified },
                    { label: "Institution verified", done: doc.credentialVerification?.institutionVerified },
                  ]}
                  notes={layerNotes[`${doc._id}_credential`] || doc.credentialVerification?.credentialNotes || ""}
                  onNotesChange={v => setLayerNotes(n => ({ ...n, [`${doc._id}_credential`]: v }))}
                  onVerify={() => updateLayer(doc._id, "credential", "verified")}
                  onReject={() => updateLayer(doc._id, "credential", "rejected")}
                  saving={saving === `${doc._id}_credential`}
                />

                {/* Layer 3 — Platform Approval */}
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    <p className="text-xs text-slate-900" style={{ fontWeight: 700 }}>Layer 3 — Platform Approval</p>
                    {platformReviewed && (
                      <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] text-emerald-700" style={{ fontWeight: 600 }}>Reviewed</span>
                    )}
                  </div>
                  <p className="text-[10px] text-slate-400 mb-3">
                    Both identity and credentials must be verified before platform approval. This issues the verified badge and makes the doctor publicly visible.
                  </p>
                  <textarea
                    rows={2}
                    placeholder="Platform approval notes (optional)..."
                    value={layerNotes[`${doc._id}_platform`] || doc.platformApproval?.approvalNotes || ""}
                    onChange={e => setLayerNotes(n => ({ ...n, [`${doc._id}_platform`]: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 outline-none focus:border-primary resize-none mb-3"
                  />
                  <div className="flex gap-2">
                    <Button size="sm"
                      disabled={idStatus !== "verified" || credStatus !== "verified" || saving === `${doc._id}_platform`}
                      onClick={() => updateLayer(doc._id, "platform", "verified")}
                      className="h-8 rounded-xl px-4 text-xs bg-emerald-500 hover:bg-emerald-600 text-white border-0 disabled:opacity-40" style={{ fontWeight: 700 }}
                      data-testid="verification-layer-3-approve">
                      {saving === `${doc._id}_platform` ? "Approving..." : "✓ Approve & Go Live"}
                    </Button>
                    <Button size="sm" variant="outline"
                      disabled={saving === `${doc._id}_platform`}
                      onClick={() => updateLayer(doc._id, "platform", "rejected")}
                      className="h-8 rounded-xl px-4 text-xs border-red-200 text-red-500 hover:bg-red-50" style={{ fontWeight: 600 }}
                      data-testid="verification-layer-3-reject">
                      Reject
                    </Button>
                    <Button size="sm" variant="outline"
                      disabled={saving === `${doc._id}_platform`}
                      onClick={async () => {
                        const correction = layerNotes[`${doc._id}_platform`] || "";
                        if (!correction.trim()) { toast.error("Add correction details in the notes field first."); return; }
                        setSaving(`${doc._id}_platform`);
                        try {
                          await api.post(`/admin/doctors/${doc._id}/request-correction`, { correctionRequest: correction });
                          toast.success("Correction request sent to doctor.");
                          loadAll(filterStatus);
                          onRefresh();
                        } catch (e: any) { toast.error(e?.response?.data?.message || "Failed"); }
                        finally { setSaving(null); }
                      }}
                      className="h-8 rounded-xl px-4 text-xs border-amber-200 text-amber-600 hover:bg-amber-50" style={{ fontWeight: 600 }}
                      data-testid="verification-layer-3-request-correction">
                      Request Correction
                    </Button>
                  </div>
                  {idStatus !== "verified" || credStatus !== "verified" ? (
                    <p className="text-[10px] text-amber-600 mt-2">⚠️ Complete identity and credential verification first.</p>
                  ) : null}
                </div>

                {/* Verification History Timeline */}
                {doc.verificationHistory && doc.verificationHistory.length > 0 && (
                  <div>
                    <p className="text-xs text-slate-700 mb-2" style={{ fontWeight: 700 }}>Verification History</p>
                    <div className="space-y-2" data-testid="verification-history-timeline">
                      {[...doc.verificationHistory].reverse().map((h, i) => (
                        <div key={i} className="flex items-start gap-2.5 text-[10px] text-slate-600">
                          <div className={`mt-0.5 h-2 w-2 shrink-0 rounded-full ${
                            h.status === "approved" ? "bg-emerald-500" :
                            h.status === "rejected" ? "bg-red-500" :
                            h.status === "needs_correction" ? "bg-amber-500" :
                            h.status === "under_review" ? "bg-blue-500" : "bg-slate-300"
                          }`} />
                          <div className="flex-1 min-w-0">
                            <span className="capitalize" style={{ fontWeight: 600 }}>{h.status.replace("_", " ")}</span>
                            {h.notes && <span className="text-slate-400"> — {h.notes}</span>}
                            <div className="text-slate-400 mt-0.5">{new Date(h.timestamp).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ─── SignedDocButton — fetches a 15-min signed URL on demand ─────────────────
// Never stores or displays raw Cloudinary URLs. Spec: tasks.md 9.2
function SignedDocButton({ label, fieldName, doctorId, hasDoc }: {
  label: string; fieldName: string; doctorId: string; hasDoc: boolean;
}) {
  const [loading, setLoading] = useState(false);

  const openDoc = async () => {
    if (!hasDoc) return;
    setLoading(true);
    try {
      const res = await api.get(`/admin/doctors/${doctorId}/documents/${fieldName}`);
      const { signedUrl } = res.data.data;
      window.open(signedUrl, '_blank', 'noopener,noreferrer');
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "Failed to load document. Please retry.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      onClick={openDoc}
      disabled={!hasDoc || loading}
      className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[10px] transition-colors ${
        hasDoc
          ? "border-primary/30 bg-primary/5 text-primary hover:bg-primary/10 cursor-pointer"
          : "border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed"
      }`}
      style={{ fontWeight: 600 }}
      data-testid={`doc-view-${fieldName}`}
    >
      <FileText className="h-3 w-3" />
      {loading ? "Loading..." : label}
      {!hasDoc && " (not uploaded)"}
    </button>
  );
}

function VerificationLayerCard({
  title, icon, status, layerKey, checks, notes, onNotesChange, onVerify, onReject, saving,
}: {
  title: string; icon: React.ReactNode; status: string; layerKey: string;
  checks: { label: string; done?: boolean }[];
  notes: string; onNotesChange: (v: string) => void;
  onVerify: () => void; onReject: () => void; saving: boolean;
}) {
  const STATUS_COLOR: Record<string, string> = {
    verified: "border-emerald-200 bg-emerald-50/50",
    rejected: "border-red-200 bg-red-50/50",
    pending: "border-slate-200 bg-white",
  };

  return (
    <div className={`rounded-xl border p-4 ${STATUS_COLOR[status] || STATUS_COLOR.pending}`}>
      <div className="flex items-center gap-2 mb-3">
        {icon}
        <p className="text-xs text-slate-900" style={{ fontWeight: 700 }}>{title}</p>
        <span className={`ml-auto rounded-full border px-2 py-0.5 text-[10px] capitalize ${
          status === "verified" ? "bg-emerald-50 border-emerald-200 text-emerald-700" :
          status === "rejected" ? "bg-red-50 border-red-200 text-red-600" :
          "bg-amber-50 border-amber-200 text-amber-700"
        }`} style={{ fontWeight: 600 }}>{status}</span>
      </div>
      <div className="mb-3 grid gap-1.5 sm:grid-cols-2">
        {checks.map(c => (
          <div key={c.label} className="flex items-center gap-1.5 text-[10px] text-slate-600">
            {c.done ? <CheckCircle2 className="h-3 w-3 text-emerald-500 shrink-0" /> : <XCircle className="h-3 w-3 text-slate-300 shrink-0" />}
            {c.label}
          </div>
        ))}
      </div>
      <textarea
        rows={2}
        placeholder="Notes for this layer (optional)..."
        value={notes}
        onChange={e => onNotesChange(e.target.value)}
        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 outline-none focus:border-primary resize-none mb-3"
      />
      <div className="flex gap-2">
        <Button size="sm" disabled={saving} onClick={onVerify}
          className="h-7 rounded-lg px-3 text-[10px] bg-emerald-500 hover:bg-emerald-600 text-white border-0" style={{ fontWeight: 700 }}
          data-testid={`verification-layer-${layerKey}-approve`}>
          {saving ? "..." : "✓ Verify"}
        </Button>
        <Button size="sm" variant="outline" disabled={saving} onClick={onReject}
          className="h-7 rounded-lg px-3 text-[10px] border-red-200 text-red-500 hover:bg-red-50" style={{ fontWeight: 600 }}
          data-testid={`verification-layer-${layerKey}-reject`}>
          ✕ Reject
        </Button>
      </div>
    </div>
  );
}
