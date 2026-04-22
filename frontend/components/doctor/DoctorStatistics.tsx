"use client";

import { Users, CheckCircle2, Clock, TrendingUp, Calendar, Heart } from "lucide-react";

type StatisticsProps = {
  completedSessions: number;
  totalBookings: number;
  responseTime: string;
  yearsActive: number;
  patientsHelped: number;
};

export default function DoctorStatistics({
  completedSessions,
  totalBookings,
  responseTime,
  yearsActive,
  patientsHelped,
}: StatisticsProps) {
  const completionRate = totalBookings > 0 
    ? Math.round((completedSessions / totalBookings) * 100) 
    : 0;

  const stats = [
    {
      icon: <Users className="h-5 w-5" />,
      label: 'Patients Helped',
      value: patientsHelped,
      suffix: '+',
      color: 'blue',
      bgColor: 'from-blue-500 to-indigo-500',
    },
    {
      icon: <CheckCircle2 className="h-5 w-5" />,
      label: 'Sessions Completed',
      value: completedSessions,
      suffix: '',
      color: 'emerald',
      bgColor: 'from-emerald-500 to-green-500',
    },
    {
      icon: <TrendingUp className="h-5 w-5" />,
      label: 'Completion Rate',
      value: completionRate,
      suffix: '%',
      color: 'violet',
      bgColor: 'from-violet-500 to-purple-500',
    },
    {
      icon: <Clock className="h-5 w-5" />,
      label: 'Response Time',
      value: responseTime,
      suffix: '',
      color: 'amber',
      bgColor: 'from-amber-500 to-orange-500',
      isString: true,
    },
    {
      icon: <Calendar className="h-5 w-5" />,
      label: 'Years Active',
      value: yearsActive,
      suffix: '+',
      color: 'rose',
      bgColor: 'from-rose-500 to-pink-500',
    },
    {
      icon: <Heart className="h-5 w-5" />,
      label: 'Total Bookings',
      value: totalBookings,
      suffix: '',
      color: 'cyan',
      bgColor: 'from-cyan-500 to-teal-500',
    },
  ];

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
      <h3 className="text-lg text-slate-900 mb-4 flex items-center gap-2" style={{ fontWeight: 800 }}>
        <TrendingUp className="h-5 w-5 text-primary" />
        Professional Statistics
      </h3>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {stats.map((stat, index) => (
          <div
            key={index}
            className={`p-4 rounded-xl bg-gradient-to-br from-${stat.color}-50 to-${stat.color}-100/50 border border-${stat.color}-200 hover:border-${stat.color}-300 transition-all duration-300 hover:scale-105`}
          >
            <div className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${stat.bgColor} text-white mb-3 shadow-lg`}>
              {stat.icon}
            </div>
            <p className="text-2xl text-slate-900 mb-1" style={{ fontWeight: 900 }}>
              {stat.isString ? stat.value : `${stat.value}${stat.suffix}`}
            </p>
            <p className="text-xs text-slate-600" style={{ fontWeight: 600 }}>
              {stat.label}
            </p>
          </div>
        ))}
      </div>

      {/* Success Rate Indicator */}
      {completionRate >= 90 && (
        <div className="mt-4 p-3 bg-gradient-to-r from-emerald-50 to-green-50 rounded-xl border border-emerald-200">
          <p className="text-xs text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4" />
            <span style={{ fontWeight: 600 }}>
              Excellent completion rate - {completionRate}% of sessions successfully completed
            </span>
          </p>
        </div>
      )}

      {/* Experience Highlight */}
      {yearsActive >= 5 && (
        <div className="mt-3 p-3 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl border border-blue-200">
          <p className="text-xs text-blue-800 flex items-center gap-2">
            <Calendar className="h-4 w-4" />
            <span style={{ fontWeight: 600 }}>
              Trusted professional with {yearsActive}+ years of active practice on MindGuard Care
            </span>
          </p>
        </div>
      )}
    </div>
  );
}
