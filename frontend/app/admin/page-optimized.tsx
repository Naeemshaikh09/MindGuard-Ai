"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import api from "@/lib/api";
import {
  Users, MessageSquare, AlertTriangle, BookOpen, ShieldAlert, Stethoscope, 
  TrendingUp, DollarSign, CalendarDays, XCircle, UserCheck, Activity,
  BarChart3, Shield, Award, Clock, Zap, Target, Heart, Brain, CheckCircle2
} from "lucide-react";
import TrustBar from "@/components/shared/TrustBar";
import CrisisBanner from "@/components/shared/CrisisBanner";
import { getStoredUser } from "@/lib/storage";

// ============================================================================
// DYNAMIC IMPORTS - Lazy load heavy components
// ============================================================================

// Charts component (recharts library) - loads only when visible
const AdminCharts = dynamic(
  () => import("@/components/admin/AdminCharts").then(mod => ({
    default: ({ weeklySignups, riskDist }: any) => (
      <>
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg text-slate-900" style={{ fontWeight: 800 }}>New Users Trend</h3>
            <div className="text-xs text-slate-500">Last 7 days</div>
          </div>
          <mod.WeeklySignupsChart data={weeklySignups} />
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg text-slate-900" style={{ fontWeight: 800 }}>Risk Assessment Distribution</h3>
            <div className="text-xs text-slate-500">Current users</div>
          </div>
          <mod.RiskDistributionChart data={riskDist} />
        </div>
      </>
    )
  })),
  {
    loading: () => (
      <>
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm animate-pulse">
          <div className="h-6 bg-slate-200 rounded-xl w-1/3 mb-4" />
          <div className="h-48 bg-slate-200 rounded-xl" />
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm animate-pulse">
          <div className="h-6 bg-slate-200 rounded-xl w-1/3 mb-4" />
          <div className="h-48 bg-slate-200 rounded-xl" />
        </div>
      </>
    ),
    ssr: false
  }
);

// Metric cards grid - loads after critical content
const MetricCardsGrid = dynamic(
  () => import("@/components/admin/MetricCard").then(mod => ({
    default: ({ stats, pendingVerificationAlert }: any) => {
      const { EnhancedMetricCard } = mod;
      return (
        <div className="grid gap-6 mb-8 md:grid-cols-2 lg:grid-cols-4">
          {/* User Metrics */}
          <EnhancedMetricCard
            title="Total Users"
            value={stats.totalUsers}
            icon={Users}
            color="text-blue-600"
            bgColor="bg-blue-50"
            change="+12%"
            subtitle="Registered platform users"
          />
          <EnhancedMetricCard
            title="Active Today"
            value={stats.activeToday}
            icon={Activity}
            color="text-emerald-600"
            bgColor="bg-emerald-50"
            change="+5%"
            subtitle="Users active in last 24h"
          />
          <EnhancedMetricCard
            title="Active This Week"
            value={stats.activeThisWeek}
            icon={TrendingUp}
            color="text-purple-600"
            bgColor="bg-purple-50"
            change="+8%"
            subtitle="Weekly active users"
          />
          <EnhancedMetricCard
            title="New Signups Today"
            value={stats.newSignupsToday}
            icon={UserCheck}
            color="text-violet-600"
            bgColor="bg-violet-50"
            subtitle="New registrations today"
          />

          {/* Doctor Metrics */}
          <EnhancedMetricCard
            title="Total Doctors"
            value={stats.totalDoctors}
            icon={Stethoscope}
            color="text-teal-600"
            bgColor="bg-teal-50"
            subtitle="Registered professionals"
          />
          <EnhancedMetricCard
            title="Verified Doctors"
            value={stats.verifiedDoctors}
            icon={Award}
            color="text-emerald-600"
            bgColor="bg-emerald-50"
            subtitle="Fully verified professionals"
          />
          <EnhancedMetricCard
            title="Pending Verification"
            value={stats.pendingDoctors}
            icon={Clock}
            color="text-amber-600"
            bgColor="bg-amber-50"
            alert={pendingVerificationAlert}
            subtitle="Awaiting verification"
          />
          <EnhancedMetricCard
            title="Verification Rate"
            value={`${Math.round((stats.verifiedDoctors / stats.totalDoctors) * 100)}%`}
            icon={Target}
            color="text-blue-600"
            bgColor="bg-blue-50"
            subtitle="Doctors verified"
          />

          {/* Session Metrics */}
          <EnhancedMetricCard
            title="Total Bookings"
            value={stats.totalBookings}
            icon={CalendarDays}
            color="text-blue-600"
            bgColor="bg-blue-50"
            subtitle="All-time bookings"
          />
          <EnhancedMetricCard
            title="Completed Sessions"
            value={stats.completedSessions}
            icon={CheckCircle2}
            color="text-emerald-600"
            bgColor="bg-emerald-50"
            subtitle="Successfully completed"
          />
          <EnhancedMetricCard
            title="Cancelled Bookings"
            value={stats.cancelledBookings}
            icon={XCircle}
            color="text-red-600"
            bgColor="bg-red-50"
            subtitle="User/doctor cancellations"
          />
          <EnhancedMetricCard
            title="No-Shows"
            value={stats.noShowCount}
            icon={AlertTriangle}
            color="text-orange-600"
            bgColor="bg-orange-50"
            subtitle="Missed appointments"
          />

          {/* AI & Crisis Metrics */}
          <EnhancedMetricCard
            title="AI Conversations"
            value={stats.totalChats}
            icon={Brain}
            color="text-purple-600"
            bgColor="bg-purple-50"
            subtitle="Total AI chat sessions"
          />
          <EnhancedMetricCard
            title="Crisis Flags (All Time)"
            value={stats.crisisMessages}
            icon={ShieldAlert}
            color="text-red-600"
            bgColor="bg-red-50"
            alert={stats.crisisMessages > 0}
            subtitle="Total crisis detections"
          />
          <EnhancedMetricCard
            title="Crisis Flags (7 Days)"
            value={stats.crisisFlagsLast7Days}
            icon={Heart}
            color="text-rose-600"
            bgColor="bg-rose-50"
            subtitle="Recent crisis flags"
          />
          <EnhancedMetricCard
            title="Reports Generated"
            value={stats.reportsGenerated}
            icon={BookOpen}
            color="text-slate-600"
            bgColor="bg-slate-50"
            subtitle="Admin reports created"
          />

          {/* Revenue Metrics */}
          <EnhancedMetricCard
            title="Revenue (This Month)"
            value={`₹${(stats.platformRevenueCurrentMonth || 0).toLocaleString("en-IN")}`}
            icon={DollarSign}
            color="text-emerald-600"
            bgColor="bg-emerald-50"
            change="+15%"
            subtitle="Platform commission (20%)"
          />
          <EnhancedMetricCard
            title="Total Revenue"
            value={`₹${(stats.totalRevenue || 0).toLocaleString("en-IN")}`}
            icon={TrendingUp}
            color="text-green-600"
            bgColor="bg-green-50"
            subtitle="All-time platform revenue"
          />
        </div>
      );
    }
  })),
  {
    loading: () => (
      <div className="grid gap-6 mb-8 md:grid-cols-2 lg:grid-cols-4">
        {[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16].map(i => (
          <div key={i} className="bg-white rounded-2xl border border-slate-200 p-6 animate-pulse">
            <div className="flex items-center justify-between mb-4">
              <div className="h-12 w-12 bg-slate-200 rounded-2xl" />
              <div className="h-6 w-12 bg-slate-200 rounded-lg" />
            </div>
            <div className="space-y-2">
              <div className="h-8 bg-slate-200 rounded w-20" />
              <div className="h-4 bg-slate-200 rounded w-32" />
              <div className="h-3 bg-slate-200 rounded w-24" />
            </div>
          </div>
        ))}
      </div>
    ),
    ssr: false
  }
);

// Quick actions grid - loads last (below fold)
const QuickActionsGrid = dynamic(
  () => import("@/components/admin/QuickActionsGrid").then(mod => mod.default),
  {
    loading: () => (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-8">
        {[1,2,3,4].map(i => (
          <div key={i} className="bg-white rounded-2xl border border-slate-200 p-6 animate-pulse">
            <div className="flex items-start gap-4">
              <div className="h-12 w-12 bg-slate-200 rounded-2xl" />
              <div className="flex-1 space-y-2">
                <div className="h-4 bg-slate-200 rounded w-24" />
                <div className="h-3 bg-slate-200 rounded w-32" />
              </div>
            </div>
          </div>
        ))}
      </div>
    ),
    ssr: false
  }
);

// ============================================================================
// TYPES
// ============================================================================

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

// ============================================================================
// CONSTANTS
// ============================================================================

const REFRESH_INTERVAL = 60_000;

const ADMIN_ROLES = new Set([
  "admin", "super_admin", "verification_admin", "support_admin",
  "moderation_admin", "finance_admin", "developer_ops", "developer",
]);

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export default function AdminOverviewPage() {
  const router = useRouter();
  const [stats, setStats] = useState<OverviewStats | null>(null);
  const [weeklySignups, setWeeklySignups] = useState<{ _id: string; count: number }[]>([]);
  const [riskDist, setRiskDist] = useState<{ _id: string; count: number }[]>([]);
  const [bookingStats, setBookingStats] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Check admin role
  useEffect(() => {
    const user = getStoredUser();
    if (user && !ADMIN_ROLES.has(user.role)) {
      router.replace("/dashboard");
    }
  }, [router]);

  // Load stats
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

  // Loading state
  if (loading) return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-purple-50/20 p-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8 animate-pulse">
          <div className="flex items-center gap-4 mb-6">
            <div className="h-16 w-16 bg-slate-200 rounded-3xl" />
            <div className="space-y-2">
              <div className="h-8 bg-slate-200 rounded w-64" />
              <div className="h-5 bg-slate-200 rounded w-96" />
            </div>
          </div>
          <div className="h-16 bg-slate-200 rounded-2xl" />
        </div>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {[1,2,3,4,5,6,7,8].map(i => (
            <div key={i} className="bg-white rounded-2xl border border-slate-200 p-6 animate-pulse">
              <div className="flex items-center justify-between mb-4">
                <div className="h-12 w-12 bg-slate-200 rounded-2xl" />
                <div className="h-6 w-12 bg-slate-200 rounded-lg" />
              </div>
              <div className="space-y-2">
                <div className="h-8 bg-slate-200 rounded w-20" />
                <div className="h-4 bg-slate-200 rounded w-32" />
                <div className="h-3 bg-slate-200 rounded w-24" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
  
  // Error state
  if (error) return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-purple-50/20 p-8">
      <div className="max-w-2xl mx-auto text-center">
        <div className="bg-white rounded-2xl border border-red-200 p-8">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50 mx-auto">
            <AlertTriangle className="h-8 w-8 text-red-500" />
          </div>
          <h2 className="text-xl text-slate-900 mb-2" style={{ fontWeight: 800 }}>
            Failed to Load Dashboard
          </h2>
          <p className="text-slate-600 mb-6">{error}</p>
          <button 
            onClick={loadStats}
            className="px-6 py-3 bg-primary text-white rounded-xl hover:opacity-90 transition-opacity"
            style={{ fontWeight: 600 }}
          >
            Retry
          </button>
        </div>
      </div>
    </div>
  );
  
  if (!stats) return null;

  const pendingVerificationAlert = stats.pendingDoctors > 5;
  const crisisAlert = stats.crisisMessages > 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-purple-50/20">
      <div className="max-w-7xl mx-auto p-8">
        
        {/* Enhanced Header */}
        <div className="mb-8">
          <div className="flex items-center gap-4 mb-6">
            <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br from-primary/10 to-purple-500/10 border border-primary/20">
              <BarChart3 className="h-8 w-8 text-primary" />
            </div>
            <div>
              <h1 className="text-3xl text-slate-900" style={{ fontWeight: 900 }}>
                Admin Dashboard
              </h1>
              <p className="text-lg text-slate-600">
                MindGuard Platform Overview & Analytics
              </p>
            </div>
          </div>

          {/* Platform Health Status */}
          <div className={`p-4 rounded-2xl border-2 flex items-center justify-between ${
            crisisAlert 
              ? "border-red-200 bg-gradient-to-r from-red-50 to-red-100/50" 
              : "border-emerald-200 bg-gradient-to-r from-emerald-50 to-green-50/50"
          }`}>
            <div className="flex items-center gap-3">
              <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                crisisAlert ? "bg-red-500" : "bg-emerald-500"
              }`}>
                {crisisAlert ? (
                  <AlertTriangle className="h-5 w-5 text-white" />
                ) : (
                  <Shield className="h-5 w-5 text-white" />
                )}
              </div>
              <div>
                <p className={`text-sm ${crisisAlert ? "text-red-900" : "text-emerald-900"}`} style={{ fontWeight: 800 }}>
                  {crisisAlert ? `⚠️ ${stats.crisisMessages} Crisis Flags Active` : "✅ Platform Healthy"}
                </p>
                <p className={`text-xs ${crisisAlert ? "text-red-700" : "text-emerald-700"}`}>
                  {crisisAlert ? "Immediate attention required" : "All systems operational"}
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-xs text-slate-500">Auto-refreshes every 60s</p>
              <p className="text-xs text-slate-400">Last updated: {new Date().toLocaleTimeString()}</p>
            </div>
          </div>
        </div>

        {/* Crisis Banner */}
        {crisisAlert && (
          <div className="mb-8">
            <CrisisBanner variant="emergency" />
          </div>
        )}

        {/* Pending Actions Alert */}
        {pendingVerificationAlert && (
          <div className="mb-8 p-4 bg-amber-50 border-2 border-amber-200 rounded-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500">
                  <Stethoscope className="h-5 w-5 text-white" />
                </div>
                <div>
                  <p className="text-sm text-amber-900" style={{ fontWeight: 800 }}>
                    {stats.pendingDoctors} Doctor Applications Awaiting Verification
                  </p>
                  <p className="text-xs text-amber-700">
                    Review queue requires immediate attention
                  </p>
                </div>
              </div>
              <a 
                href="/admin/doctors" 
                className="px-4 py-2 bg-amber-600 text-white rounded-xl hover:bg-amber-700 transition-colors text-sm"
                style={{ fontWeight: 600 }}
              >
                Review Queue →
              </a>
            </div>
          </div>
        )}

        {/* Enhanced Metrics Grid - Lazy Loaded */}
        <MetricCardsGrid stats={stats} pendingVerificationAlert={pendingVerificationAlert} />

        {/* Trust Bar */}
        <div className="mb-8">
          <TrustBar variant="detailed" />
        </div>

        {/* Enhanced Charts and Analytics Section - Lazy Loaded */}
        <div className="grid gap-6 mb-8 lg:grid-cols-2">
          <AdminCharts weeklySignups={weeklySignups} riskDist={riskDist} />
        </div>

        {/* Booking Status Breakdown */}
        {Object.keys(bookingStats).length > 0 && (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm mb-8">
            <h3 className="text-lg text-slate-900 mb-4" style={{ fontWeight: 800 }}>Booking Status Overview</h3>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              {[
                { key: "upcoming", label: "Upcoming", color: "bg-blue-500 text-white", icon: Clock },
                { key: "completed", label: "Completed", color: "bg-emerald-500 text-white", icon: CheckCircle2 },
                { key: "cancelled", label: "Cancelled", color: "bg-red-500 text-white", icon: XCircle },
                { key: "in_progress", label: "In Progress", color: "bg-amber-500 text-white", icon: Activity },
                { key: "no_show", label: "No Show", color: "bg-slate-500 text-white", icon: AlertTriangle },
              ].filter(s => bookingStats[s.key]).map(s => {
                const IconComponent = s.icon;
                return (
                  <div key={s.key} className={`rounded-2xl p-4 text-center ${s.color}`}>
                    <IconComponent className="h-6 w-6 mx-auto mb-2 opacity-90" />
                    <p className="text-2xl mb-1" style={{ fontWeight: 900 }}>{bookingStats[s.key]}</p>
                    <p className="text-xs opacity-90" style={{ fontWeight: 600 }}>{s.label}</p>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Quick Actions Grid - Lazy Loaded */}
        <QuickActionsGrid />

        {/* Quick Navigation */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <h3 className="text-lg text-slate-900 mb-4" style={{ fontWeight: 800 }}>Quick Navigation</h3>
          <div className="flex flex-wrap gap-3">
            {[
              { href: "/admin/doctors", label: "Doctor Verification", badge: stats.pendingDoctors > 0 ? stats.pendingDoctors : undefined },
              { href: "/admin/users", label: "User Management" },
              { href: "/admin/bookings", label: "Bookings" },
              { href: "/admin/moderation", label: "Moderation" },
              { href: "/admin/audit", label: "Audit Logs" },
              { href: "/admin/reports", label: "Reports" },
              { href: "/admin/settings", label: "Settings" },
            ].map(({ href, label, badge }) => (
              <a
                key={href}
                href={href}
                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-100 hover:border-slate-300 transition-all duration-200"
                style={{ fontWeight: 600 }}
              >
                {label}
                {badge !== undefined && (
                  <span className="rounded-full bg-red-500 px-2 py-0.5 text-xs text-white" style={{ fontWeight: 700 }}>
                    {badge}
                  </span>
                )}
              </a>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
