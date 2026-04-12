"use client";
// Audit Logs — append-only audit trail viewer
// Spec: admin-console/requirements.md — Requirement 11
// On-demand fetch only (no polling) per spec design.md
import { useState } from "react";
import api from "@/lib/api";
import { ScrollText, Search } from "lucide-react";
import SkeletonPanel from "../components/SkeletonPanel";
import ErrorPanel from "../components/ErrorPanel";

type AuditEntry = {
  _id: string;
  action: string;
  adminId?: { displayName?: string } | string;
  userId?: { displayName?: string } | string;
  affectedResourceType?: string;
  affectedResourceId?: string;
  notes?: string;
  severity?: string;
  ipAddress?: string;
  environment?: string;
  createdAt: string;
};

const SEVERITY_COLORS: Record<string, string> = {
  critical: "bg-red-50 border-red-200 text-red-700",
  warning: "bg-amber-50 border-amber-200 text-amber-700",
  info: "bg-slate-50 border-slate-200 text-slate-600",
};

export default function AuditLogsPage() {
  const [logs, setLogs] = useState<AuditEntry[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [action, setAction] = useState("");
  const [resource, setResource] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [fetched, setFetched] = useState(false);

  const load = async (p = 1) => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ page: String(p) });
      if (action.trim()) params.set("action", action.trim());
      if (resource) params.set("resource", resource);
      const res = await api.get(`/admin/audit?${params}`);
      const d = res.data.data;
      setLogs(d.logs || []);
      setTotal(d.total || 0);
      setTotalPages(d.totalPages || 1);
      setPage(p);
      setFetched(true);
    } catch (e: any) {
      setError(e?.response?.data?.message || "Failed to load audit logs");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5" data-testid="admin-audit-page">
      <div>
        <h1 className="text-lg text-slate-900" style={{ fontWeight: 800 }}>Audit Logs</h1>
        <p className="text-xs text-slate-500">Append-only record of all sensitive admin actions. On-demand fetch only.</p>
      </div>

      {/* Filters */}
      <div className="rounded-2xl border border-slate-100 bg-white p-4 flex flex-wrap gap-3 items-end">
        <div>
          <label className="block text-[10px] text-slate-500 mb-1 uppercase tracking-wide" style={{ fontWeight: 600 }}>Action</label>
          <input
            value={action}
            onChange={e => setAction(e.target.value)}
            onKeyDown={e => e.key === "Enter" && load(1)}
            placeholder="e.g. suspend_user"
            className="h-9 w-48 rounded-xl border border-slate-200 px-3 text-xs outline-none focus:border-violet-400"
            data-testid="audit-filter-action"
          />
        </div>
        <div>
          <label className="block text-[10px] text-slate-500 mb-1 uppercase tracking-wide" style={{ fontWeight: 600 }}>Resource Type</label>
          <select
            value={resource}
            onChange={e => setResource(e.target.value)}
            className="h-9 rounded-xl border border-slate-200 px-3 text-xs outline-none focus:border-violet-400"
            data-testid="audit-filter-resource"
          >
            <option value="">All</option>
            <option value="user">User</option>
            <option value="doctor">Doctor</option>
            <option value="booking">Booking</option>
            <option value="forum_post">Forum Post</option>
            <option value="payout">Payout</option>
            <option value="coupon">Coupon</option>
            <option value="system">System</option>
          </select>
        </div>
        <button
          onClick={() => load(1)}
          className="flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-2 text-xs text-white hover:bg-violet-700"
          style={{ fontWeight: 700 }}
          data-testid="audit-search-btn"
        >
          <Search className="h-3.5 w-3.5" /> Fetch Logs
        </button>
      </div>

      {loading ? <SkeletonPanel rows={6} /> : error ? <ErrorPanel message={error} onRetry={() => load(page)} /> : (
        <>
          {fetched && <p className="text-xs text-slate-500">{total} entries</p>}

          {fetched && logs.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-100 bg-white p-12 text-center">
              <ScrollText className="h-10 w-10 text-slate-300 mb-3" />
              <p className="text-sm text-slate-400">No audit entries found.</p>
            </div>
          ) : (
            <div className="space-y-2" data-testid="audit-log-list">
              {logs.map(entry => (
                <div key={entry._id} className="rounded-2xl border border-slate-100 bg-white p-4" data-testid={`audit-entry-${entry._id}`}>
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <span className="text-xs text-slate-900 font-mono" style={{ fontWeight: 700 }}>{entry.action}</span>
                        {entry.severity && (
                          <span className={`rounded-full border px-2 py-0.5 text-[10px] ${SEVERITY_COLORS[entry.severity] || SEVERITY_COLORS.info}`} style={{ fontWeight: 600 }}>
                            {entry.severity}
                          </span>
                        )}
                        {entry.affectedResourceType && (
                          <span className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] text-slate-500" style={{ fontWeight: 600 }}>
                            {entry.affectedResourceType}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-2 text-[10px] text-slate-400">
                        {entry.affectedResourceId && <span>ID: <span className="font-mono">{entry.affectedResourceId}</span></span>}
                        {entry.ipAddress && <span>· IP: {entry.ipAddress}</span>}
                        {entry.environment && <span>· {entry.environment}</span>}
                      </div>
                      {entry.notes && (
                        <p className="mt-1 text-[10px] text-slate-500 italic">{entry.notes}</p>
                      )}
                    </div>
                    <p className="text-[10px] text-slate-400 shrink-0">{new Date(entry.createdAt).toLocaleString("en-IN")}</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2">
              <button disabled={page <= 1} onClick={() => load(page - 1)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs text-slate-600 disabled:opacity-40 hover:bg-slate-50"
                style={{ fontWeight: 600 }}>Previous</button>
              <span className="text-xs text-slate-500">Page {page} of {totalPages}</span>
              <button disabled={page >= totalPages} onClick={() => load(page + 1)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs text-slate-600 disabled:opacity-40 hover:bg-slate-50"
                style={{ fontWeight: 600 }}>Next</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
