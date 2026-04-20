"use client";

import { useEffect, useState } from "react";
import { TrendingDown, TrendingUp, Minus, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import api from "@/lib/api";
import { toast } from "@/lib/toast";

type AssessmentData = {
  date: string;
  score: number;
  severity: string;
  riskLevel: string;
};

type ProgressData = {
  phq9: AssessmentData[];
  gad7: AssessmentData[];
  trend: {
    phq9: {
      current: number;
      previous: number;
      change: number;
      improving: boolean | null;
    };
    gad7: {
      current: number;
      previous: number;
      change: number;
      improving: boolean | null;
    };
  };
  totalAssessments: number;
};

const SEVERITY_COLORS: Record<string, string> = {
  minimal: "#10B981",
  mild: "#F59E0B",
  moderate: "#F97316",
  moderately_severe: "#EF4444",
  severe: "#DC2626",
};

export default function ProgressChart() {
  const [data, setData] = useState<ProgressData | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [months, setMonths] = useState(6);

  useEffect(() => {
    loadProgress();
  }, [months]);

  const loadProgress = async () => {
    try {
      const res = await api.get(`/assessment/progress?months=${months}`);
      setData(res.data.data);
    } catch (error) {
      console.error("Failed to load progress:", error);
    } finally {
      setLoading(false);
    }
  };

  const downloadReport = async () => {
    setDownloading(true);
    try {
      const res = await api.get("/assessment/report/pdf", {
        responseType: "blob",
      });
      
      const blob = new Blob([res.data], { type: "application/pdf" });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `mindguard-assessment-${Date.now()}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      toast.success("Report downloaded successfully");
    } catch (error) {
      toast.error("Failed to download report");
    } finally {
      setDownloading(false);
    }
  };

  if (loading) {
    return (
      <div className="card p-6">
        <div className="h-64 skeleton rounded-xl" />
      </div>
    );
  }

  if (!data || (data.phq9.length === 0 && data.gad7.length === 0)) {
    return (
      <div className="card p-8 text-center">
        <p className="text-sm text-slate-500">
          No assessment history yet. Take assessments regularly to track your progress.
        </p>
      </div>
    );
  }

  const TrendIndicator = ({ trend }: { trend: { change: number; improving: boolean | null } }) => {
    if (trend.improving === null) return <Minus className="h-4 w-4 text-slate-400" />;
    if (trend.improving) return <TrendingDown className="h-4 w-4 text-emerald-500" />;
    return <TrendingUp className="h-4 w-4 text-red-500" />;
  };

  return (
    <div className="space-y-4">
      {/* Header with controls */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm text-slate-900" style={{ fontWeight: 700 }}>
            Assessment Progress
          </h3>
          <p className="text-xs text-slate-500">
            {data.totalAssessments} assessments over {months} months
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={months}
            onChange={(e) => setMonths(Number(e.target.value))}
            className="h-8 rounded-lg border border-slate-200 bg-white px-3 text-xs"
          >
            <option value={3}>3 months</option>
            <option value={6}>6 months</option>
            <option value={12}>12 months</option>
          </select>
          <Button
            onClick={downloadReport}
            disabled={downloading}
            size="sm"
            variant="outline"
            className="h-8 rounded-lg px-3 text-xs"
          >
            <Download className="mr-1.5 h-3 w-3" />
            {downloading ? "Downloading..." : "PDF Report"}
          </Button>
        </div>
      </div>

      {/* Trend Summary Cards */}
      <div className="grid gap-3 md:grid-cols-2">
        {/* PHQ-9 Trend */}
        {data.phq9.length > 0 && (
          <div className="card p-4">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-500">PHQ-9 (Depression)</p>
                <p className="text-2xl text-slate-900" style={{ fontWeight: 900 }}>
                  {data.trend.phq9.current}
                  <span className="text-xs text-slate-400">/27</span>
                </p>
              </div>
              <div className="flex items-center gap-2">
                <TrendIndicator trend={data.trend.phq9} />
                {data.trend.phq9.change !== 0 && (
                  <span
                    className={`text-xs ${
                      data.trend.phq9.improving ? "text-emerald-600" : "text-red-600"
                    }`}
                    style={{ fontWeight: 600 }}
                  >
                    {data.trend.phq9.change > 0 ? "+" : ""}
                    {data.trend.phq9.change}
                  </span>
                )}
              </div>
            </div>
            <div className="h-20">
              <svg width="100%" height="100%" viewBox="0 0 300 80" preserveAspectRatio="none">
                <polyline
                  fill="none"
                  stroke="#7C3AED"
                  strokeWidth="2"
                  points={data.phq9
                    .map((d, i) => {
                      const x = (i / (data.phq9.length - 1)) * 300;
                      const y = 80 - (d.score / 27) * 80;
                      return `${x},${y}`;
                    })
                    .join(" ")}
                />
                {data.phq9.map((d, i) => {
                  const x = (i / (data.phq9.length - 1)) * 300;
                  const y = 80 - (d.score / 27) * 80;
                  return (
                    <circle
                      key={i}
                      cx={x}
                      cy={y}
                      r="3"
                      fill={SEVERITY_COLORS[d.severity] || "#7C3AED"}
                    />
                  );
                })}
              </svg>
            </div>
            <div className="mt-2 flex justify-between text-[10px] text-slate-400">
              <span>
                {new Date(data.phq9[0].date).toLocaleDateString("en-IN", {
                  month: "short",
                  day: "numeric",
                })}
              </span>
              <span>
                {new Date(data.phq9[data.phq9.length - 1].date).toLocaleDateString("en-IN", {
                  month: "short",
                  day: "numeric",
                })}
              </span>
            </div>
          </div>
        )}

        {/* GAD-7 Trend */}
        {data.gad7.length > 0 && (
          <div className="card p-4">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-500">GAD-7 (Anxiety)</p>
                <p className="text-2xl text-slate-900" style={{ fontWeight: 900 }}>
                  {data.trend.gad7.current}
                  <span className="text-xs text-slate-400">/21</span>
                </p>
              </div>
              <div className="flex items-center gap-2">
                <TrendIndicator trend={data.trend.gad7} />
                {data.trend.gad7.change !== 0 && (
                  <span
                    className={`text-xs ${
                      data.trend.gad7.improving ? "text-emerald-600" : "text-red-600"
                    }`}
                    style={{ fontWeight: 600 }}
                  >
                    {data.trend.gad7.change > 0 ? "+" : ""}
                    {data.trend.gad7.change}
                  </span>
                )}
              </div>
            </div>
            <div className="h-20">
              <svg width="100%" height="100%" viewBox="0 0 300 80" preserveAspectRatio="none">
                <polyline
                  fill="none"
                  stroke="#3B82F6"
                  strokeWidth="2"
                  points={data.gad7
                    .map((d, i) => {
                      const x = (i / (data.gad7.length - 1)) * 300;
                      const y = 80 - (d.score / 21) * 80;
                      return `${x},${y}`;
                    })
                    .join(" ")}
                />
                {data.gad7.map((d, i) => {
                  const x = (i / (data.gad7.length - 1)) * 300;
                  const y = 80 - (d.score / 21) * 80;
                  return (
                    <circle
                      key={i}
                      cx={x}
                      cy={y}
                      r="3"
                      fill={SEVERITY_COLORS[d.severity] || "#3B82F6"}
                    />
                  );
                })}
              </svg>
            </div>
            <div className="mt-2 flex justify-between text-[10px] text-slate-400">
              <span>
                {new Date(data.gad7[0].date).toLocaleDateString("en-IN", {
                  month: "short",
                  day: "numeric",
                })}
              </span>
              <span>
                {new Date(data.gad7[data.gad7.length - 1].date).toLocaleDateString("en-IN", {
                  month: "short",
                  day: "numeric",
                })}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Insights */}
      <div className="card p-4">
        <p className="mb-3 text-xs text-slate-700" style={{ fontWeight: 700 }}>
          Progress Insights
        </p>
        <div className="space-y-2">
          {data.trend.phq9.improving && (
            <div className="flex items-start gap-2 rounded-lg bg-emerald-50 p-3">
              <TrendingDown className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <p className="text-xs text-emerald-800">
                Your depression scores are improving! Keep up the good work with your mental health
                practices.
              </p>
            </div>
          )}
          {data.trend.gad7.improving && (
            <div className="flex items-start gap-2 rounded-lg bg-emerald-50 p-3">
              <TrendingDown className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <p className="text-xs text-emerald-800">
                Your anxiety levels are decreasing. Continue with your coping strategies and
                self-care routine.
              </p>
            </div>
          )}
          {!data.trend.phq9.improving && data.trend.phq9.change > 0 && (
            <div className="flex items-start gap-2 rounded-lg bg-amber-50 p-3">
              <TrendingUp className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <p className="text-xs text-amber-800">
                Your depression scores have increased. Consider booking a session with a therapist
                for additional support.
              </p>
            </div>
          )}
          {!data.trend.gad7.improving && data.trend.gad7.change > 0 && (
            <div className="flex items-start gap-2 rounded-lg bg-amber-50 p-3">
              <TrendingUp className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <p className="text-xs text-amber-800">
                Your anxiety levels have increased. Reach out to a mental health professional if
                you need support.
              </p>
            </div>
          )}
          {data.totalAssessments < 3 && (
            <div className="flex items-start gap-2 rounded-lg bg-blue-50 p-3">
              <Minus className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
              <p className="text-xs text-blue-800">
                Take assessments regularly (every 2-4 weeks) to track your progress more
                effectively.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
