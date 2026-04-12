"use client";
// System Health & Developer Console
// Spec: admin-console/requirements.md — Requirement 10
import { useEffect, useState, useCallback } from "react";
import api from "@/lib/api";
import { Server, RefreshCw, CheckCircle2, XCircle, AlertCircle } from "lucide-react";
import MetricTile from "../components/MetricTile";
import SkeletonPanel from "../components/SkeletonPanel";
import ErrorPanel from "../components/ErrorPanel";

type HealthData = { status: string; components: Record<string, string>; uptime: number; timestamp: string };
type VersionData = { backendVersion: string; nodeEnv: string; uptime: number; timestamp: string };

const COMPONENT_ICONS: Record<string, string> = {
  healthy: "✅", degraded: "🟡", down: "🔴", skipped: "⚪",
};

const REFRESH = 30_000;

export default function SystemHealthPage() {
  const [health, setHealth] = useState<HealthData | null>(null);
  const [version, setVersion] = useState<VersionData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const [healthRes, versionRes] = await Promise.all([
        api.get("/admin/system/health"),
        api.get("/admin/system/version"),
      ]);
      setHealth(healthRes.data.data);
      setVersion(versionRes.data.data);
      setError("");
    } catch (e: any) {
      setError(e?.response?.data?.message || "Failed to load system health");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const i = setInterval(load, REFRESH);
    return () => clearInterval(i);
  }, [load]);

  if (loading) return <SkeletonPanel rows={4} />;
  if (error) return <ErrorPanel message={error} onRetry={load} />;

  const statusColor = health?.status === "healthy" ? "bg-emerald-50 border-emerald-200 text-emerald-700"
    : health?.status === "degraded" ? "bg-amber-50 border-amber-200 text-amber-700"
    : "bg-red-50 border-red-200 text-red-700";

  return (
    <div className="space-y-5" data-testid="admin-system-page">
      <div className="flex items-center justify-between">
        <h1 className="text-lg text-slate-900" style={{ fontWeight: 800 }}>System Health</h1>
        <button onClick={load} className="flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-600 hover:bg-slate-50">
          <RefreshCw className="h-3.5 w-3.5" /> Refresh
        </button>
      </div>

      {/* Overall status */}
      {health && (
        <div className={`rounded-xl border px-4 py-3 flex items-center gap-2 ${statusColor}`}>
          <Server className="h-4 w-4" />
          <span className="text-sm" style={{ fontWeight: 700 }}>
            System {health.status.toUpperCase()} · Uptime {Math.floor(health.uptime / 3600)}h {Math.floor((health.uptime % 3600) / 60)}m
          </span>
          <span className="ml-auto text-[10px] opacity-70">{new Date(health.timestamp).toLocaleTimeString("en-IN")}</span>
        </div>
      )}

      {/* Component health grid */}
      {health?.components && (
        <div className="rounded-2xl border border-slate-100 bg-white p-5">
          <p className="text-sm text-slate-900 mb-3" style={{ fontWeight: 700 }}>Component Status</p>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {Object.entries(health.components).map(([name, status]) => (
              <div key={name} className="flex items-center gap-2 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2">
                <span className="text-sm">{COMPONENT_ICONS[status] || "⚪"}</span>
                <div>
                  <p className="text-xs text-slate-700 capitalize" style={{ fontWeight: 600 }}>{name}</p>
                  <p className="text-[10px] text-slate-400 capitalize">{status}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Deployment version — spec 10.6 */}
      {version && (
        <div className="rounded-2xl border border-slate-100 bg-white p-5">
          <p className="text-sm text-slate-900 mb-3" style={{ fontWeight: 700 }}>Deployment Info</p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <MetricTile label="Backend Version" value={`v${version.backendVersion}`} colorClass="bg-violet-50 text-violet-600" />
            <MetricTile label="Environment" value={version.nodeEnv} colorClass="bg-slate-50 text-slate-600" />
            <MetricTile label="Uptime" value={`${Math.floor(version.uptime / 3600)}h ${Math.floor((version.uptime % 3600) / 60)}m`} colorClass="bg-emerald-50 text-emerald-600" />
            <MetricTile label="Last Check" value={new Date(version.timestamp).toLocaleTimeString("en-IN")} colorClass="bg-blue-50 text-blue-600" />
          </div>
        </div>
      )}
    </div>
  );
}
