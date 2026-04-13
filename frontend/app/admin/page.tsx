"use client";
// Admin Overview Dashboard
// Spec: admin-console/requirements.md — Requirement 2
// Spec: admin-console/design.md — Overview dashboard page
import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import api from "@/lib/api";
import {
  Users, MessageSquare, AlertTriangle, BookOpen,
  ShieldAlert, Stethoscope, TrendingUp, DollarSign,
  CalendarDays, XCircle, UserCheck, Activity,
} from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import MetricTile from "./components/MetricTile";
import SkeletonPanel from "./components/SkeletonPanel";
import ErrorPanel from "./components/ErrorPanel";
import RoleGuard from "./components/RoleGuard";
import { getStoredUser } from "@/lib/storage";

type OverviewStats = {
  totalUsers: number;
  activeToday: number;
  activeThisWeek: number;
  newSignupsToday: number;
  totalDoctors: number;
  verifiedDoctors: number;
  pendingDoctors: number;
  totalBookings: number;
  completedSessions: number;
  cancelledBookings: number;
  noShowCount: number;
  totalChats: number;
  crisisMessages: number;
  crisisFlagsLast7Days: number;
  reportsGenerated: number;
  platformRevenueCurrentMonth: number;
  totalRevenue: number;
  highRiskUsers: number;
};

const REFRESH_INTERVAL = 60_000; // 60 seconds per spec 2.8

const ADMIN_ROLES = new Set([
  "admin", "super_admin", "verification_admin", "support_admin",
  "moderation_admin", "finance_admin", "developer_ops", "developer",
]);

export default function AdminOverviewPage() {
  const router = useRouter();
  const [stats, setStats] = useState<OverviewStats | null>(null);
  const [weeklySignups, setWeeklySignups] = useState<{ _id: string; count: number }[]>([]);
  const [riskDist, setRiskDist] = useState<{ _id: string; count: number }[]>([]);
  const [bookingStats, setBookingStats] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Client-side role guard — middleware handles the redirect but this prevents
  // a brief flash of admin data if the cookie is present but the role is wrong
  useEffect(() => {
    const user = getStoredUser();
    if (user && !ADMIN_ROLES.has(user.role)) {
      router.replace("/dashboard");
    }
  }, [router]);

  const loadStats = useCallback(async () => {
    try {
      const [statsRes, bookingRes] = await Promise.all([
        api.get("/admin/stats"),
        api.get("/admin/bookings/stats").catch(() => ({ data: { data: { stats: {} } } })),
      ]);
      const d = statsRes.data.data;
      setStats(d.overview);
      setWeeklySignups(d.weeklySignups || []);
      setRiskDist(d.riskDistribution || []);
      setBookingStats(bookingRes.data.data.stats || {});
      setError("");
    } catch (e: any) {
      setError(e?.response?.data?.message || "Failed to load stats");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
    const interval = setInterval(loadStats, REFRESH_INTERVAL);
    return () => clearInterval(interval);
  }, [loadStats]);

  if (loading) return <SkeletonPanel rows={6} />;
  if (error) return <ErrorPanel message={error} onRetry={loadStats} />;
  if (!stats) return null;

  const pendingVerificationAlert = stats.pendingDoctors > 5;

  return (
    <div className="space-y-6" data-testid="admin-overview">
      {/* Platform health status bar */}
      <div className={`rounded-xl px-4 py-2 text-xs flex items-center gap-2 ${
        stats.crisisMessages > 0 ? "bg-red-50 border border-red-200 text-red-700" : "bg-emerald-50 border border-emerald-200 text-emerald-700"
      }`} data-testid="admin-health-bar">
        <Activity className="h-3.5 w-3.5" />
        <span style={{ fontWeight: 700 }}>
          {stats.crisisMessages > 0 ? `⚠️ ${stats.crisisMessages} crisis flags active` : "✅ Platform healthy"}
        </span>
        <span className="text-slate-400 ml-auto text-[10px]">Auto-refreshes every 60s</span>
      </div>

      {/* Pending action alerts */}
      {pendingVerificationAlert && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 flex items-center justify-between" data-testid="admin-verification-alert">
          <div className="flex items-center gap-2">
            <Stethoscope className="h-4 w-4 text-amber-600" />
            <span className="text-xs text-amber-800" style={{ fontWeight: 700 }}>
              {stats.pendingDoctors} doctor applications awaiting verification
            </span>
          </div>
          <a href="/admin/doctors" className="text-xs text-amber-700 underline" style={{ fontWeight: 600 }}>
            Review Queue →
          </a>
        </div>
      )}

      {/* 16 metric tiles — spec Requirement 2.1 */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" data-testid="admin-stats-grid">
        <MetricTile label="Total Users" value={stats.totalUsers} icon={<Users className="h-4 w-4" />} colorClass="bg-indigo-50 text-indigo-600" data-testid="metric-total-users" />
        <MetricTile label="Active Today" value={stats.activeToday} icon={<UserCheck className="h-4 w-4" />} colorClass="bg-emerald-50 text-emerald-600" data-testid="metric-active-today" />
        <MetricTile label="Active This Week" value={stats.activeThisWeek} icon={<TrendingUp className="h-4 w-4" />} colorClass="bg-blue-50 text-blue-600" data-testid="metric-active-week" />
        <MetricTile label="New Signups Today" value={stats.newSignupsToday} icon={<Users className="h-4 w-4" />} colorClass="bg-violet-50 text-violet-600" data-testid="metric-signups-today" />
        <MetricTile label="Total Doctors" value={stats.totalDoctors} icon={<Stethoscope className="h-4 w-4" />} colorClass="bg-teal-50 text-teal-600" data-testid="metric-total-doctors" />
        <MetricTile label="Verified Doctors" value={stats.verifiedDoctors} icon={<UserCheck className="h-4 w-4" />} colorClass="bg-emerald-50 text-emerald-600" data-testid="metric-verified-doctors" />
        <MetricTile label="Pending Verification" value={stats.pendingDoctors} icon={<Stethoscope className="h-4 w-4" />} colorClass="bg-amber-50 text-amber-600" data-testid="metric-pending-doctors" />
        <MetricTile label="Total Bookings" value={stats.totalBookings} icon={<CalendarDays className="h-4 w-4" />} colorClass="bg-blue-50 text-blue-600" data-testid="metric-total-bookings" />
        <MetricTile label="Completed Sessions" value={stats.completedSessions} icon={<CalendarDays className="h-4 w-4" />} colorClass="bg-emerald-50 text-emerald-600" data-testid="metric-completed-sessions" />
        <MetricTile label="Cancelled Bookings" value={stats.cancelledBookings} icon={<XCircle className="h-4 w-4" />} colorClass="bg-red-50 text-red-600" data-testid="metric-cancelled-bookings" />
        <MetricTile label="No-Shows" value={stats.noShowCount} icon={<XCircle className="h-4 w-4" />} colorClass="bg-slate-50 text-slate-500" data-testid="metric-no-shows" />
        <MetricTile label="Total AI Messages" value={stats.totalChats} icon={<MessageSquare className="h-4 w-4" />} colorClass="bg-violet-50 text-violet-600" data-testid="metric-total-chats" />
        <MetricTile label="Crisis Flags (All Time)" value={stats.crisisMessages} icon={<ShieldAlert className="h-4 w-4" />} colorClass="bg-red-50 text-red-600" data-testid="metric-crisis-all" />
        <MetricTile label="Crisis Flags (7 Days)" value={stats.crisisFlagsLast7Days} icon={<AlertTriangle className="h-4 w-4" />} colorClass="bg-orange-50 text-orange-600" data-testid="metric-crisis-7d" />
        <MetricTile label="Reports Generated" value={stats.reportsGenerated} icon={<BookOpen className="h-4 w-4" />} colorClass="bg-slate-50 text-slate-600" data-testid="metric-reports" />
        <RoleGuard requiredRoles={["finance_admin", "super_admin"]}>
          <MetricTile
            label="Revenue (This Month)"
            value={`₹${(stats.platformRevenueCurrentMonth || 0).toLocaleString("en-IN")}`}
            icon={<DollarSign className="h-4 w-4" />}
            colorClass="bg-emerald-50 text-emerald-600"
            sub="20% platform commission"
            data-testid="metric-revenue-month"
          />
        </RoleGuard>
      </div>

      {/* Booking status breakdown */}
      {Object.keys(bookingStats).length > 0 && (
        <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm" data-testid="admin-booking-stats-card">
          <p className="mb-3 text-sm text-slate-900" style={{ fontWeight: 700 }}>Booking Status Breakdown</p>
          <div className="flex flex-wrap gap-3">
            {[
              { key: "upcoming", label: "Upcoming", color: "bg-blue-50 border-blue-200 text-blue-700" },
              { key: "completed", label: "Completed", color: "bg-emerald-50 border-emerald-200 text-emerald-700" },
              { key: "cancelled", label: "Cancelled", color: "bg-red-50 border-red-200 text-red-600" },
              { key: "in_progress", label: "In Progress", color: "bg-amber-50 border-amber-200 text-amber-700" },
              { key: "no_show", label: "No Show", color: "bg-slate-50 border-slate-200 text-slate-500" },
            ].filter(s => bookingStats[s.key]).map(s => (
              <div key={s.key} className={`rounded-xl border px-4 py-3 text-center ${s.color}`}>
                <p className="text-2xl" style={{ fontWeight: 900 }}>{bookingStats[s.key]}</p>
                <p className="text-xs" style={{ fontWeight: 600 }}>{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Charts row */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Weekly signups chart */}
        <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
          <p className="mb-3 text-sm text-slate-900" style={{ fontWeight: 700 }}>New Users (Last 7 Days)</p>
          {weeklySignups.length > 0 ? (
            <ResponsiveContainer width="100%" height={120}>
              <BarChart data={weeklySignups}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="_id" tickFormatter={d => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short" })} tick={{ fontSize: 9, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ fontSize: 11, borderRadius: 8, border: "1px solid #e2e8f0" }} />
                <Bar dataKey="count" fill="#6c63ff" radius={[4, 4, 0, 0]} name="New Users" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-xs text-slate-400 py-4 text-center">No signup data yet.</p>
          )}
        </div>

        {/* Risk distribution */}
        <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
          <p className="mb-3 text-sm text-slate-900" style={{ fontWeight: 700 }}>Risk Distribution</p>
          <div className="flex flex-wrap gap-3">
            {riskDist.map(r => {
              const colors: Record<string, string> = {
                critical: "bg-red-50 text-red-700",
                high: "bg-orange-50 text-orange-700",
                moderate: "bg-amber-50 text-amber-700",
                low: "bg-emerald-50 text-emerald-700",
              };
              return (
                <div key={r._id} className={`rounded-xl px-4 py-3 text-center ${colors[r._id] || "bg-slate-50 text-slate-600"}`}>
                  <p className="text-2xl" style={{ fontWeight: 900 }}>{r.count}</p>
                  <p className="text-xs capitalize" style={{ fontWeight: 600 }}>{r._id}</p>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Quick navigation shortcuts */}
      <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
        <p className="mb-3 text-sm text-slate-900" style={{ fontWeight: 700 }}>Quick Navigation</p>
        <div className="flex flex-wrap gap-2">
          {[
            { href: "/admin/doctors", label: "Doctor Verification", badge: stats.pendingDoctors > 0 ? stats.pendingDoctors : undefined },
            { href: "/admin/users", label: "User Management" },
            { href: "/admin/bookings", label: "Bookings" },
            { href: "/admin/moderation", label: "Moderation" },
            { href: "/admin/audit", label: "Audit Logs" },
          ].map(({ href, label, badge }) => (
            <a
              key={href}
              href={href}
              className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 hover:bg-slate-100 transition-colors"
              style={{ fontWeight: 600 }}
            >
              {label}
              {badge !== undefined && (
                <span className="rounded-full bg-amber-500 px-1.5 py-0.5 text-[9px] text-white" style={{ fontWeight: 700 }}>
                  {badge}
                </span>
              )}
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}
