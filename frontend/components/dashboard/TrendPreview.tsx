"use client";

import { memo, Suspense } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";

// Lazy-load recharts-heavy chart to avoid blocking initial dashboard render
const MoodTrendChart = dynamic(() => import("@/components/charts/MoodTrendChart"), {
  ssr: false,
  loading: () => <div className="skeleton h-[320px] w-full rounded-lg" />,
});

type TrendPreviewProps = {
  data: { day: string; score: number }[];
  isLoading?: boolean;
};

const TrendPreview = memo(function TrendPreview({ data, isLoading }: TrendPreviewProps) {
  const avg = data.length ? Math.round(data.reduce((s, d) => s + d.score, 0) / data.length * 10) / 10 : 0;
  const first = data[0]?.score || 0;
  const last = data[data.length - 1]?.score || 0;
  const trend = last - first;

  return (
    <div className="card p-5">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>Weekly Mood Trend</p>
          <p className="text-xs text-slate-400">Last 7 days</p>
        </div>
        <div className="flex items-center gap-3">
          {!isLoading && data.length > 0 && (
            <>
              <div className="text-right">
                <p className="text-xs text-slate-400">Avg</p>
                <p className="text-sm text-slate-900" style={{ fontWeight: 800 }}>{avg}/10</p>
              </div>
              <div className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-xs ${
                trend > 0 ? "bg-emerald-50 text-emerald-600" :
                trend < 0 ? "bg-red-50 text-red-600" :
                "bg-slate-100 text-slate-500"
              }`} style={{ fontWeight: 600 }}>
                {trend > 0 ? <TrendingUp className="h-3 w-3" /> :
                 trend < 0 ? <TrendingDown className="h-3 w-3" /> :
                 <Minus className="h-3 w-3" />}
                {trend > 0 ? `+${trend.toFixed(1)}` : trend.toFixed(1)}
              </div>
            </>
          )}
          <Link href="/progress" className="text-xs text-primary hover:underline" style={{ fontWeight: 600 }}>
            Full report →
          </Link>
        </div>
      </div>
      {isLoading ? (
        <div className="skeleton h-[320px] w-full rounded-lg" />
      ) : (
        <Suspense fallback={<div className="skeleton h-[320px] w-full rounded-lg" />}>
          <MoodTrendChart data={data} />
        </Suspense>
      )}
    </div>
  );
});

export default TrendPreview;
