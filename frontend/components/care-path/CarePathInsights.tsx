"use client";

import { useEffect, useState } from "react";
import { TrendingDown, TrendingUp, CheckCircle2, Sparkles, AlertCircle } from "lucide-react";
import api from "@/lib/api";

type Insight = {
  type: "improvement" | "concern" | "consistency" | "recovery";
  message: string;
  icon: string;
};

type InsightsData = {
  insights: Insight[];
  summary: string;
  totalRecommendations: number;
  currentRecommendation: any;
};

const ICON_MAP: Record<string, React.ReactNode> = {
  trending_down: <TrendingDown className="h-4 w-4" />,
  trending_up: <TrendingUp className="h-4 w-4" />,
  check_circle: <CheckCircle2 className="h-4 w-4" />,
  celebration: <Sparkles className="h-4 w-4" />,
};

const TYPE_CONFIG: Record<string, { bg: string; border: string; text: string }> = {
  improvement: {
    bg: "bg-emerald-50",
    border: "border-emerald-200",
    text: "text-emerald-800",
  },
  concern: {
    bg: "bg-amber-50",
    border: "border-amber-200",
    text: "text-amber-800",
  },
  consistency: {
    bg: "bg-blue-50",
    border: "border-blue-200",
    text: "text-blue-800",
  },
  recovery: {
    bg: "bg-violet-50",
    border: "border-violet-200",
    text: "text-violet-800",
  },
};

export default function CarePathInsights() {
  const [data, setData] = useState<InsightsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadInsights();
  }, []);

  const loadInsights = async () => {
    try {
      const res = await api.get("/care-path/insights");
      setData(res.data.data);
    } catch (error) {
      console.error("Failed to load insights:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="card p-6">
        <div className="h-32 skeleton rounded-xl" />
      </div>
    );
  }

  if (!data || data.insights.length === 0) {
    return (
      <div className="card p-6">
        <div className="flex items-start gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100">
            <AlertCircle className="h-4 w-4 text-slate-400" />
          </div>
          <div>
            <p className="text-sm text-slate-700" style={{ fontWeight: 700 }}>
              No insights yet
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Complete more assessments to generate personalized insights about your care path
              progress.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Summary */}
      <div className="card p-4">
        <div className="mb-3 flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-violet-500" />
          <p className="text-xs text-slate-700" style={{ fontWeight: 700 }}>
            Care Path Summary
          </p>
        </div>
        <p className="text-sm text-slate-600 leading-relaxed">{data.summary}</p>
        <div className="mt-3 flex items-center gap-4 text-xs text-slate-500">
          <span>
            <span style={{ fontWeight: 600 }}>{data.totalRecommendations}</span> assessments
          </span>
          <span>·</span>
          <span>
            Last updated{" "}
            {new Date(data.currentRecommendation.createdAt).toLocaleDateString("en-IN", {
              day: "numeric",
              month: "short",
            })}
          </span>
        </div>
      </div>

      {/* Insights */}
      <div className="space-y-2">
        {data.insights.map((insight, index) => {
          const config = TYPE_CONFIG[insight.type] || TYPE_CONFIG.consistency;
          const icon = ICON_MAP[insight.icon] || ICON_MAP.check_circle;

          return (
            <div
              key={index}
              className={`flex items-start gap-3 rounded-xl border p-4 ${config.bg} ${config.border}`}
            >
              <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/60 ${config.text}`}
              >
                {icon}
              </div>
              <div className="flex-1">
                <p className={`text-sm leading-relaxed ${config.text}`}>{insight.message}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Encouragement based on progress */}
      {data.insights.some((i) => i.type === "improvement") && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-center">
          <p className="text-sm text-emerald-800" style={{ fontWeight: 600 }}>
            🎉 You're making great progress!
          </p>
          <p className="mt-1 text-xs text-emerald-700">
            Keep up the excellent work with your mental health journey.
          </p>
        </div>
      )}

      {data.insights.some((i) => i.type === "concern") && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-center">
          <p className="text-sm text-amber-800" style={{ fontWeight: 600 }}>
            💙 Remember, progress isn't always linear
          </p>
          <p className="mt-1 text-xs text-amber-700">
            It's okay to have ups and downs. Consider reaching out for additional support if needed.
          </p>
        </div>
      )}
    </div>
  );
}
