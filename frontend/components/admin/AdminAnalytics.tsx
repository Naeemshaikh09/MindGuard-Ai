"use client";

import { useState, useEffect } from "react";
import { 
  TrendingUp, Users, Stethoscope, MessageSquare, Calendar, 
  DollarSign, BarChart3, PieChart, Activity, Clock
} from "lucide-react";
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line, PieChart as RechartsPieChart, Pie, Cell
} from "recharts";
import api from "@/lib/api";

// ─── Types ────────────────────────────────────────────────────────────────────
interface AnalyticsData {
  userGrowth: { date: string; users: number; doctors: number }[];
  sessionStats: { month: string; completed: number; cancelled: number; noShow: number }[];
  revenueData: { month: string; revenue: number; bookings: number }[];
  riskDistribution: { level: string; count: number; percentage: number }[];
  topCategories: { category: string; bookings: number; revenue: number }[];
}

interface AdminAnalyticsProps {
  className?: string;
}

// ─── Component ────────────────────────────────────────────────────────────────
export default function AdminAnalytics({ className = "" }: AdminAnalyticsProps) {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(false);
  const [timeRange, setTimeRange] = useState("6months");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadAnalytics();
  }, [timeRange]);

  const loadAnalytics = async () => {
    setLoading(true);
    setError(null);

    try {
      // Mock data for now - would be replaced with actual API calls
      const mockData: AnalyticsData = {
        userGrowth: [
          { date: "2024-01", users: 1200, doctors: 45 },
          { date: "2024-02", users: 1450, doctors: 52 },
          { date: "2024-03", users: 1680, doctors: 61 },
          { date: "2024-04", users: 1920, doctors: 68 },
          { date: "2024-05", users: 2150, doctors: 74 },
          { date: "2024-06", users: 2380, doctors: 82 },
        ],
        sessionStats: [
          { month: "Jan", completed: 245, cancelled: 32, noShow: 18 },
          { month: "Feb", completed: 289, cancelled: 28, noShow: 15 },
          { month: "Mar", completed: 324, cancelled: 35, noShow: 22 },
          { month: "Apr", completed: 367, cancelled: 29, noShow: 19 },
          { month: "May", completed: 412, cancelled: 31, noShow: 16 },
          { month: "Jun", completed: 456, cancelled: 27, noShow: 14 },
        ],
        revenueData: [
          { month: "Jan", revenue: 245000, bookings: 295 },
          { month: "Feb", revenue: 289000, bookings: 332 },
          { month: "Mar", revenue: 324000, bookings: 381 },
          { month: "Apr", revenue: 367000, bookings: 415 },
          { month: "May", revenue: 412000, bookings: 459 },
          { month: "Jun", revenue: 456000, bookings: 497 },
        ],
        riskDistribution: [
          { level: "Low", count: 1850, percentage: 78 },
          { level: "Moderate", count: 380, percentage: 16 },
          { level: "High", count: 120, percentage: 5 },
          { level: "Critical", count: 30, percentage: 1 },
        ],
        topCategories: [
          { category: "Anxiety", bookings: 456, revenue: 456000 },
          { category: "Depression", bookings: 389, revenue: 389000 },
          { category: "Stress", bookings: 234, revenue: 234000 },
          { category: "Relationships", bookings: 178, revenue: 178000 },
          { category: "Sleep", bookings: 145, revenue: 145000 },
        ],
      };

      setData(mockData);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load analytics');
    } finally {
      setLoading(false);
    }
  };

  const COLORS = ['#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];

  if (loading) {
    return (
      <div className={`bg-white rounded-xl border border-slate-200 p-8 ${className}`}>
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600 mx-auto mb-4"></div>
          <p className="text-slate-600">Loading analytics...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`bg-white rounded-xl border border-slate-200 p-8 ${className}`}>
        <div className="text-center text-red-600">
          <p>Error loading analytics: {error}</p>
        </div>
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Header */}
      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
              <BarChart3 className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900">Analytics & Reports</h2>
              <p className="text-sm text-slate-600">
                Platform performance and insights
              </p>
            </div>
          </div>
          
          <select
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
          >
            <option value="1month">Last Month</option>
            <option value="3months">Last 3 Months</option>
            <option value="6months">Last 6 Months</option>
            <option value="1year">Last Year</option>
          </select>
        </div>

        {/* Key Metrics */}
        <div className="grid grid-cols-4 gap-4">
          <div className="bg-gradient-to-r from-blue-50 to-blue-100 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              <Users className="w-5 h-5 text-blue-600" />
              <span className="text-sm font-medium text-blue-900">Total Users</span>
            </div>
            <p className="text-2xl font-bold text-blue-900">2,380</p>
            <p className="text-sm text-blue-700">+12% from last month</p>
          </div>
          
          <div className="bg-gradient-to-r from-teal-50 to-teal-100 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              <Stethoscope className="w-5 h-5 text-teal-600" />
              <span className="text-sm font-medium text-teal-900">Active Doctors</span>
            </div>
            <p className="text-2xl font-bold text-teal-900">82</p>
            <p className="text-sm text-teal-700">+8 new this month</p>
          </div>
          
          <div className="bg-gradient-to-r from-green-50 to-green-100 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              <Calendar className="w-5 h-5 text-green-600" />
              <span className="text-sm font-medium text-green-900">Sessions</span>
            </div>
            <p className="text-2xl font-bold text-green-900">456</p>
            <p className="text-sm text-green-700">92% completion rate</p>
          </div>
          
          <div className="bg-gradient-to-r from-purple-50 to-purple-100 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              <DollarSign className="w-5 h-5 text-purple-600" />
              <span className="text-sm font-medium text-purple-900">Revenue</span>
            </div>
            <p className="text-2xl font-bold text-purple-900">₹4.56L</p>
            <p className="text-sm text-purple-700">+15% from last month</p>
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-2 gap-6">
        {/* User Growth Chart */}
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">User Growth</h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={data.userGrowth}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="date" tick={{ fontSize: 12, fill: "#64748b" }} />
              <YAxis tick={{ fontSize: 12, fill: "#64748b" }} />
              <Tooltip />
              <Line 
                type="monotone" 
                dataKey="users" 
                stroke="#3b82f6" 
                strokeWidth={2}
                name="Users"
              />
              <Line 
                type="monotone" 
                dataKey="doctors" 
                stroke="#14b8a6" 
                strokeWidth={2}
                name="Doctors"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Session Statistics */}
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">Session Statistics</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={data.sessionStats}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="month" tick={{ fontSize: 12, fill: "#64748b" }} />
              <YAxis tick={{ fontSize: 12, fill: "#64748b" }} />
              <Tooltip />
              <Bar dataKey="completed" fill="#10b981" name="Completed" />
              <Bar dataKey="cancelled" fill="#f59e0b" name="Cancelled" />
              <Bar dataKey="noShow" fill="#ef4444" name="No Show" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Revenue Trend */}
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">Revenue Trend</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={data.revenueData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="month" tick={{ fontSize: 12, fill: "#64748b" }} />
              <YAxis tick={{ fontSize: 12, fill: "#64748b" }} />
              <Tooltip formatter={(value) => [`₹${(value as number / 1000).toFixed(0)}K`, 'Revenue']} />
              <Bar dataKey="revenue" fill="#8b5cf6" name="Revenue" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Risk Distribution */}
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">Risk Level Distribution</h3>
          <ResponsiveContainer width="100%" height={300}>
            <RechartsPieChart>
              <Pie
                data={data.riskDistribution}
                cx="50%"
                cy="50%"
                outerRadius={80}
                dataKey="count"
                nameKey="level"
                label={({ name }: { name?: string }) => name ?? ''}
              >
                {data.riskDistribution.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
            </RechartsPieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Top Categories */}
      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <h3 className="text-lg font-semibold text-slate-900 mb-4">Top Categories</h3>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50">
              <tr>
                <th className="text-left p-3 font-medium text-slate-700">Category</th>
                <th className="text-left p-3 font-medium text-slate-700">Bookings</th>
                <th className="text-left p-3 font-medium text-slate-700">Revenue</th>
                <th className="text-left p-3 font-medium text-slate-700">Avg. per Session</th>
              </tr>
            </thead>
            <tbody>
              {data.topCategories.map((category, index) => (
                <tr key={category.category} className="border-b border-slate-100">
                  <td className="p-3">
                    <div className="flex items-center gap-2">
                      <div className={`w-3 h-3 rounded-full`} style={{ backgroundColor: COLORS[index] }}></div>
                      <span className="font-medium text-slate-900">{category.category}</span>
                    </div>
                  </td>
                  <td className="p-3 text-slate-600">{category.bookings}</td>
                  <td className="p-3 text-slate-600">₹{(category.revenue / 1000).toFixed(0)}K</td>
                  <td className="p-3 text-slate-600">₹{Math.round(category.revenue / category.bookings)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// Note: This component uses recharts which needs to be installed
// npm install recharts