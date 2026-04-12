"use client";
// Notification Operations
// Spec: admin-console/requirements.md — Requirement 8
import { useEffect, useState, useCallback } from "react";
import api from "@/lib/api";
import { Bell, RefreshCw } from "lucide-react";
import MetricTile from "../components/MetricTile";
import SkeletonPanel from "../components/SkeletonPanel";
import ErrorPanel from "../components/ErrorPanel";

type NotifStats = { total24h: number; byType: { _id: string; count: number }[] };

const REFRESH = 60_000;

export default function NotificationsOpsPage() {
  const [stats, setStats] = useState<NotifStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const res = await api.get("/admin/stats/notifications");
      setStats(res.data.data);
      setError("");
    } catch (e: any) {
      setError(e?.response?.data?.message || "Failed to load notification stats");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); const i = setInterval(load, REFRESH); return () => clearInterval(i); }, [load]);

  if (loading) return <SkeletonPanel rows={3} />;
  if (error) return <ErrorPanel message={error} onRetry={load} />;

  return (
    <div className="space-y-5" data-testid="admin-notifications-page">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg text-slate-900" style={{ fontWeight: 800 }}>Notification Operations</h1>
          <p className="text-xs text-slate-500">Delivery stats · auto-refreshes every 60s</p>
        </div>
        <button onClick={load} className="flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-600 hover:bg-slate-50">
          <RefreshCw className="h-3.5 w-3.5" /> Refresh
        </button>
      </div>

      {stats && (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <MetricTile label="Notifications (24h)" value={stats.total24h} icon={<Bell className="h-4 w-4" />} colorClass="bg-violet-50 text-violet-600" />
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-5">
            <p className="text-sm text-slate-900 mb-3" style={{ fontWeight: 700 }}>By Type (Last 24h)</p>
            {stats.byType.length === 0 ? (
              <p className="text-xs text-slate-400">No notifications in last 24h.</p>
            ) : (
              <div className="space-y-2">
                {stats.byType.map(t => (
                  <div key={t._id} className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-3 py-2">
                    <span className="text-xs text-slate-700 capitalize" style={{ fontWeight: 600 }}>{t._id?.replace(/_/g, " ")}</span>
                    <span className="text-sm text-slate-900" style={{ fontWeight: 800 }}>{t.count}</span>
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
