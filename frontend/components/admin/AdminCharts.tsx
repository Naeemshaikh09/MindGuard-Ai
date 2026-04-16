"use client";

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { BarChart3, Heart, Star } from "lucide-react";

type WeeklySignup = { _id: string; count: number };
type RiskDistribution = { _id: string; count: number };

export function WeeklySignupsChart({ data }: { data: WeeklySignup[] }) {
  if (data.length === 0) {
    return (
      <div className="flex items-center justify-center h-48 text-slate-400">
        <div className="text-center">
          <BarChart3 className="h-12 w-12 mx-auto mb-3 text-slate-300" />
          <p className="text-sm">No signup data available</p>
        </div>
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={200}>
      <BarChart data={data}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
        <XAxis 
          dataKey="_id" 
          tickFormatter={d => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short" })} 
          tick={{ fontSize: 12, fill: "#64748b" }} 
          axisLine={false} 
          tickLine={false} 
        />
        <YAxis tick={{ fontSize: 12, fill: "#64748b" }} axisLine={false} tickLine={false} />
        <Tooltip 
          contentStyle={{ 
            fontSize: 12, 
            borderRadius: 12, 
            border: "1px solid #e2e8f0",
            backgroundColor: "white",
            boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)"
          }} 
        />
        <Bar dataKey="count" fill="#6c63ff" radius={[6, 6, 0, 0]} name="New Users" />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function RiskDistributionChart({ data }: { data: RiskDistribution[] }) {
  if (data.length === 0) {
    return (
      <div className="flex items-center justify-center h-48 text-slate-400">
        <div className="text-center">
          <Heart className="h-12 w-12 mx-auto mb-3 text-slate-300" />
          <p className="text-sm">No risk data available</p>
        </div>
      </div>
    );
  }

  const colors: Record<string, string> = {
    critical: "bg-red-500 text-white",
    high: "bg-orange-500 text-white",
    moderate: "bg-amber-500 text-white",
    low: "bg-emerald-500 text-white",
  };

  return (
    <div className="grid grid-cols-2 gap-4">
      {data.map((r: any) => (
        <div key={r._id} className="text-center">
          <div className={`rounded-2xl p-4 ${colors[r._id] || "bg-slate-500 text-white"} mb-2`}>
            <p className="text-2xl mb-1" style={{ fontWeight: 900 }}>{r.count}</p>
            <p className="text-xs capitalize opacity-90" style={{ fontWeight: 600 }}>{r._id} Risk</p>
          </div>
        </div>
      ))}
    </div>
  );
}
