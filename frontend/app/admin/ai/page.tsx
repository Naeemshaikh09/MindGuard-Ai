"use client";
// AI Operations Panel
// Spec: admin-console/requirements.md — Requirement 7
import { useEffect, useState, useCallback } from "react";
import api from "@/lib/api";
import { Bot, RefreshCw, ShieldAlert } from "lucide-react";
import MetricTile from "../components/MetricTile";
import SkeletonPanel from "../components/SkeletonPanel";
import ErrorPanel from "../components/ErrorPanel";

type AIStats = {
  totalMessages24h?: number;
  crisisFlags24h?: number;
  crisisFlags7d?: number;
  crisisFlags30d?: number;
  recentCrisisFlags?: { _id: string; crisisLevel: string; createdAt: string; userId?: { displayName: string } }[];
};

const REFRESH = 30_000;

export default function AIOperationsPage() {
  const [stats, setStats] = useState<AIStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      // Use existing crisis-alerts + stats endpoints
      const [statsRes, crisisRes] = await Promise.all([
        api.get("/admin/stats"),
        api.get("/admin/crisis-alerts"),
      ]);
      const overview = statsRes.data.data.overview;
      setStats({
        totalMessages24h: overview.totalChats,
        crisisFlags24h: overview.crisisFlagsLast7Days,  // best available — 7d window
        crisisFlags7d: overview.crisisFlagsLast7Days,
        crisisFlags30d: overview.crisisMessages,        // all-time total
        recentCrisisFlags: crisisRes.data.data.alerts || [],
      });
      setError("");
    } catch (e: any) {
      setError(e?.response?.data?.message || "Failed to load AI stats");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); const i = setInterval(load, REFRESH); return () => clearInterval(i); }, [load]);

  if (loading) return <SkeletonPanel rows={4} />;
  if (error) return <ErrorPanel message={error} onRetry={load} />;

  return (
    <div className="space-y-5" data-testid="admin-ai-page">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg text-slate-900" style={{ fontWeight: 800 }}>AI Operations</h1>
          <p className="text-xs text-slate-500">Crisis flags, message volume, safety monitoring · auto-refreshes every 30s</p>
        </div>
        <button onClick={load} className="flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-600 hover:bg-slate-50">
          <RefreshCw className="h-3.5 w-3.5" /> Refresh
        </button>
      </div>

      {stats && (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <MetricTile label="Total AI Messages" value={stats.totalMessages24h ?? 0} icon={<Bot className="h-4 w-4" />} colorClass="bg-violet-50 text-violet-600" />
            <MetricTile label="Crisis Flags (7d)" value={stats.crisisFlags24h ?? 0} icon={<ShieldAlert className="h-4 w-4" />} colorClass="bg-red-50 text-red-600" />
            <MetricTile label="Crisis Flags (7d)" value={stats.crisisFlags7d ?? 0} colorClass="bg-orange-50 text-orange-600" />
            <MetricTile label="Crisis Flags (All Time)" value={stats.crisisFlags30d ?? 0} colorClass="bg-slate-50 text-slate-600" />
          </div>

          {/* Recent crisis flags — anonymized per spec 7.2 */}
          <div className="rounded-2xl border border-slate-100 bg-white p-5">
            <p className="text-sm text-slate-900 mb-3" style={{ fontWeight: 700 }}>Recent Crisis Flags (Anonymized)</p>
            {!stats.recentCrisisFlags?.length ? (
              <p className="text-xs text-slate-400">No recent crisis flags.</p>
            ) : (
              <div className="space-y-2">
                {stats.recentCrisisFlags.slice(0, 20).map(flag => (
                  <div key={flag._id} className="flex items-center justify-between rounded-xl border border-red-100 bg-red-50/30 px-3 py-2">
                    <div className="flex items-center gap-2">
                      <ShieldAlert className="h-3.5 w-3.5 text-red-500 shrink-0" />
                      {/* Anonymized — show only first 2 chars per spec */}
                      <span className="text-xs text-slate-700" style={{ fontWeight: 600 }}>
                        {flag.userId?.displayName?.slice(0, 2) ?? "**"}***
                      </span>
                      <span className={`rounded-full border px-2 py-0.5 text-[10px] capitalize ${
                        flag.crisisLevel === "critical" ? "border-red-300 bg-red-100 text-red-700" :
                        flag.crisisLevel === "high" ? "border-orange-300 bg-orange-100 text-orange-700" :
                        "border-amber-300 bg-amber-100 text-amber-700"
                      }`} style={{ fontWeight: 600 }}>
                        {flag.crisisLevel}
                      </span>
                    </div>
                    <span className="text-[10px] text-slate-400">{new Date(flag.createdAt).toLocaleString("en-IN")}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
