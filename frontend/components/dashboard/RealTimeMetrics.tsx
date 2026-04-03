"use client";

import React, { useEffect, useState } from "react";
import { useSocket } from "@/context/SocketContext";
import { api } from "@/lib/api";
import { Users, Activity, Clock, Heart, Zap, ShieldAlert, Cpu, BarChart3 } from "lucide-react";

export const RealTimeMetrics = () => {
  const { activeUsersCount, isTyping } = useSocket();
  const [metrics, setMetrics] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchRealTimeMetrics = async () => {
    try {
      const response = await api.get("/analytics/real-time");
      if (response.data.success) {
        setMetrics(response.data.data);
      }
    } catch (error: any) {
      // Only log unexpected errors, not connection issues on startup
      if (error?.response) {
        console.error("Failed to fetch real-time metrics:", error.response.status);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRealTimeMetrics();
    const interval = setInterval(fetchRealTimeMetrics, 30000); // Poll every 30s
    return () => clearInterval(interval);
  }, []);

  if (loading && !metrics) {
    return (
      <div className="flex h-48 items-center justify-center rounded-3xl bg-slate-50 border border-dashed border-slate-300">
        <div className="flex flex-col items-center gap-2">
          <Activity className="h-6 w-6 animate-pulse text-indigo-500" />
          <p className="text-sm font-medium text-slate-500">Initializing Live Metrics...</p>
        </div>
      </div>
    );
  }

  const cards = [
    {
      label: "Active Users",
      value: activeUsersCount || metrics?.activeUsers?.count || 0,
      icon: <Users className="h-5 w-5" />,
      color: "bg-emerald-50 text-emerald-600",
      status: isTyping ? "Someone is typing..." : "Real-time presence active",
    },
    {
      label: "AI Response Time",
      value: `${metrics?.performance?.avgResponseTime || 0}ms`,
      icon: <Clock className="h-5 w-5" />,
      color: "bg-indigo-50 text-indigo-600",
      status: `Throughput: ${metrics?.performance?.totalProcessed || 0} msgs`,
    },
    {
      label: "Model Confidence",
      value: `${(metrics?.performance?.avgConfidence || 0) * 100}%`,
      icon: <Zap className="h-5 w-5" />,
      color: "bg-amber-50 text-amber-600",
      status: `Accuracy: ${metrics?.performance?.successRate || 0}%`,
    },
    {
      label: "Sentiment Ratio",
      value: metrics?.sentiment ? `${Math.round((metrics.sentiment.positive / (metrics.sentiment.total || 1)) * 100)}%` : "0%",
      icon: <Heart className="h-5 w-5" />,
      color: "bg-rose-50 text-rose-600",
      status: `Positive sentiment index`,
    },
    {
      label: "System Health",
      value: metrics?.system?.status === 'healthy' ? "Normal" : "Warning",
      icon: <Cpu className="h-5 w-5" />,
      color: "bg-slate-50 text-slate-600",
      status: `CPU: ${metrics?.system?.cpuUsage || 0}% | Mem: ${metrics?.system?.memoryUsage || 0}%`,
    },
    {
      label: "Live Intent",
      value: "Support",
      icon: <ShieldAlert className="h-5 w-5" />,
      color: "bg-violet-50 text-violet-600",
      status: "Analyzing user behavior",
    }
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
      {cards.map((card, idx) => (
        <div 
          key={idx} 
          className="group relative flex flex-col justify-between overflow-hidden rounded-[2rem] border border-slate-200 bg-white p-6 transition-all hover:border-indigo-100 hover:shadow-xl hover:shadow-indigo-50/50"
        >
          <div className="flex items-center justify-between">
            <div className={`flex h-10 w-10 items-center justify-center rounded-2xl ${card.color}`}>
              {card.icon}
            </div>
            <div className="flex h-2 w-2">
              <span className="absolute inline-flex h-2 w-2 animate-ping rounded-full bg-indigo-400 opacity-75"></span>
              <span className="relative inline-flex h-2 w-2 rounded-full bg-indigo-500"></span>
            </div>
          </div>
          
          <div className="mt-6">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">{card.label}</h4>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-2xl font-bold tracking-tight text-slate-900">{card.value}</span>
            </div>
            <p className="mt-2 text-[10px] font-medium text-slate-500">{card.status}</p>
          </div>

          <div className="absolute -bottom-4 -right-4 h-16 w-16 opacity-[0.03] transition-all group-hover:scale-110 group-hover:opacity-[0.07]">
             {card.icon}
          </div>
        </div>
      ))}
    </div>
  );
};
