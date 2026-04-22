"use client";

import { TrendingUp, DollarSign, Calendar } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

interface MonthlyEarning {
  month: string;
  sessions: number;
  gross: number;
  net: number;
  commission: number;
}

interface EarningsOverviewProps {
  monthly: MonthlyEarning[];
  totalNet: number;
  totalGross: number;
  pendingPayout: number;
  completedPayout: number;
}

export default function EarningsOverview({
  monthly,
  totalNet,
  totalGross,
  pendingPayout,
  completedPayout,
}: EarningsOverviewProps) {
  // Calculate this month's earnings
  const thisMonth = monthly[0] || { net: 0, sessions: 0 };
  const lastMonth = monthly[1] || { net: 0 };
  const growth = lastMonth.net > 0
    ? (((thisMonth.net - lastMonth.net) / lastMonth.net) * 100).toFixed(1)
    : "0";

  return (
    <div className="space-y-4">
      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card p-4">
          <div className="flex items-center gap-2 mb-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50">
              <DollarSign className="h-4 w-4 text-emerald-600" />
            </div>
            <p className="text-xs text-slate-500" style={{ fontWeight: 500 }}>
              Total Earned
            </p>
          </div>
          <p className="text-2xl text-emerald-600" style={{ fontWeight: 900 }}>
            ₹{totalNet.toLocaleString()}
          </p>
          <p className="text-[10px] text-slate-400 mt-1">
            80% of ₹{totalGross.toLocaleString()} gross
          </p>
        </div>

        <div className="card p-4">
          <div className="flex items-center gap-2 mb-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50">
              <TrendingUp className="h-4 w-4 text-amber-600" />
            </div>
            <p className="text-xs text-slate-500" style={{ fontWeight: 500 }}>
              This Month
            </p>
          </div>
          <p className="text-2xl text-amber-600" style={{ fontWeight: 900 }}>
            ₹{thisMonth.net.toLocaleString()}
          </p>
          <p className="text-[10px] text-slate-400 mt-1">
            {thisMonth.sessions} sessions
          </p>
        </div>

        <div className="card p-4">
          <div className="flex items-center gap-2 mb-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50">
              <Calendar className="h-4 w-4 text-blue-600" />
            </div>
            <p className="text-xs text-slate-500" style={{ fontWeight: 500 }}>
              Pending Payout
            </p>
          </div>
          <p className="text-2xl text-blue-600" style={{ fontWeight: 900 }}>
            ₹{pendingPayout.toLocaleString()}
          </p>
          <p className="text-[10px] text-slate-400 mt-1">
            Available to withdraw
          </p>
        </div>

        <div className="card p-4">
          <div className="flex items-center gap-2 mb-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-50">
              <DollarSign className="h-4 w-4 text-teal-600" />
            </div>
            <p className="text-xs text-slate-500" style={{ fontWeight: 500 }}>
              Paid Out
            </p>
          </div>
          <p className="text-2xl text-teal-600" style={{ fontWeight: 900 }}>
            ₹{completedPayout.toLocaleString()}
          </p>
          <p className="text-[10px] text-slate-400 mt-1">
            Already transferred
          </p>
        </div>
      </div>

      {/* Chart */}
      {monthly.length > 0 && (
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm text-slate-900" style={{ fontWeight: 700 }}>
                Monthly Earnings Trend
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Last 6 months performance
              </p>
            </div>
            {parseFloat(growth) !== 0 && (
              <div
                className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-xs ${
                  parseFloat(growth) > 0
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-red-50 text-red-700"
                }`}
                style={{ fontWeight: 600 }}
              >
                <TrendingUp
                  className={`h-3 w-3 ${
                    parseFloat(growth) < 0 ? "rotate-180" : ""
                  }`}
                />
                {Math.abs(parseFloat(growth))}% vs last month
              </div>
            )}
          </div>

          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={[...monthly].reverse()}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis
                dataKey="month"
                tick={{ fontSize: 11, fill: "#94a3b8" }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(value) => {
                  const [year, month] = value.split("-");
                  return new Date(parseInt(year), parseInt(month) - 1).toLocaleDateString(
                    "en-IN",
                    { month: "short" }
                  );
                }}
              />
              <YAxis
                tick={{ fontSize: 11, fill: "#94a3b8" }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) => `₹${v / 1000}k`}
              />
              <Tooltip
                formatter={(value: any) => [`₹${value.toLocaleString()}`, ""]}
                contentStyle={{
                  fontSize: 12,
                  borderRadius: 8,
                  border: "1px solid #e2e8f0",
                }}
              />
              <Bar
                dataKey="net"
                fill="#14b8a6"
                radius={[6, 6, 0, 0]}
                name="Your Earnings (80%)"
              />
              <Bar
                dataKey="commission"
                fill="#e2e8f0"
                radius={[6, 6, 0, 0]}
                name="Platform Fee (20%)"
              />
            </BarChart>
          </ResponsiveContainer>

          <div className="mt-4 flex items-center justify-center gap-6 text-xs">
            <div className="flex items-center gap-2">
              <div className="h-3 w-3 rounded bg-teal-500" />
              <span className="text-slate-600">Your Earnings (80%)</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-3 w-3 rounded bg-slate-200" />
              <span className="text-slate-600">Platform Fee (20%)</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
