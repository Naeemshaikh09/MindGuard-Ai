"use client";

import { TrendingUp, Users, Calendar, DollarSign, Star, Clock } from "lucide-react";

interface Stat {
  label: string;
  value: string | number;
  change?: string;
  trend?: "up" | "down" | "neutral";
  icon: React.ReactNode;
  color: string;
  bgColor: string;
}

interface DashboardStatsProps {
  stats: {
    totalPatients: number;
    totalBookings: number;
    completedSessions: number;
    upcomingSessions: number;
    totalEarnings: number;
    monthlyEarnings: number;
    averageRating: number;
    reviewCount: number;
    todaySessions: number;
  };
}

export default function DashboardStats({ stats }: DashboardStatsProps) {
  const statCards: Stat[] = [
    {
      label: "Total Patients",
      value: stats.totalPatients,
      icon: <Users className="h-5 w-5" />,
      color: "text-teal-600",
      bgColor: "bg-teal-50",
    },
    {
      label: "Total Sessions",
      value: stats.totalBookings,
      icon: <Calendar className="h-5 w-5" />,
      color: "text-blue-600",
      bgColor: "bg-blue-50",
    },
    {
      label: "Upcoming",
      value: stats.upcomingSessions,
      icon: <Clock className="h-5 w-5" />,
      color: "text-amber-600",
      bgColor: "bg-amber-50",
    },
    {
      label: "Total Earnings",
      value: `₹${stats.totalEarnings.toLocaleString()}`,
      icon: <DollarSign className="h-5 w-5" />,
      color: "text-emerald-600",
      bgColor: "bg-emerald-50",
    },
    {
      label: "This Month",
      value: `₹${stats.monthlyEarnings.toLocaleString()}`,
      icon: <TrendingUp className="h-5 w-5" />,
      color: "text-violet-600",
      bgColor: "bg-violet-50",
    },
    {
      label: "Rating",
      value: stats.averageRating.toFixed(1),
      icon: <Star className="h-5 w-5" />,
      color: "text-yellow-600",
      bgColor: "bg-yellow-50",
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
      {statCards.map((stat, index) => (
        <div
          key={index}
          className="card p-4 hover:shadow-md transition-shadow"
        >
          <div className="flex items-center justify-between mb-3">
            <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${stat.bgColor}`}>
              <div className={stat.color}>{stat.icon}</div>
            </div>
            {stat.trend && (
              <span
                className={`text-xs ${
                  stat.trend === "up"
                    ? "text-emerald-600"
                    : stat.trend === "down"
                    ? "text-red-600"
                    : "text-slate-400"
                }`}
                style={{ fontWeight: 600 }}
              >
                {stat.change}
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 mb-1" style={{ fontWeight: 500 }}>
            {stat.label}
          </p>
          <p className="text-2xl text-slate-900" style={{ fontWeight: 900 }}>
            {stat.value}
          </p>
        </div>
      ))}
    </div>
  );
}
