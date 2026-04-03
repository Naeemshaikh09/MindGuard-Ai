import MoodTrendChart from "@/components/charts/MoodTrendChart";

type TrendPreviewProps = {
  data: { day: string; score: number }[];
  isLoading?: boolean;
};

export default function TrendPreview({ data, isLoading }: TrendPreviewProps) {
  return (
    <div className="card p-5">
      <div className="mb-3 flex items-center justify-between">
        <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>Weekly Mood Trend</p>
        <span className="text-xs text-slate-400">Last 7 days</span>
      </div>
      {isLoading ? (
        <div className="skeleton h-[200px] w-full rounded-lg" />
      ) : (
        <MoodTrendChart data={data} />
      )}
    </div>
  );
}
