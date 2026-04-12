"use client";
// User Management — search and list
// Spec: admin-console/requirements.md — Requirement 4.1, 4.2
import { useState } from "react";
import api from "@/lib/api";
import { Users, Search } from "lucide-react";
import StatusPill from "../components/StatusPill";
import SkeletonPanel from "../components/SkeletonPanel";
import ErrorPanel from "../components/ErrorPanel";

type AdminUser = {
  _id: string;
  displayName: string;
  avatar?: string;
  email?: string;
  role: string;
  currentRiskLevel: string;
  wellnessScore: number;
  createdAt: string;
  lastActiveAt?: string;
  emailVerified?: boolean;
  phoneVerified?: boolean;
  authMethod?: string;
  onboardingComplete?: boolean;
};

export default function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState("");
  const [email, setEmail] = useState("");
  const [risk, setRisk] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [searched, setSearched] = useState(false);

  const doSearch = async (p = 1) => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ page: String(p) });
      if (search.trim()) params.set("search", search.trim());
      if (email.trim()) params.set("email", email.trim());
      if (risk) params.set("risk", risk);
      const res = await api.get(`/admin/users?${params}`);
      const d = res.data.data;
      setUsers(d.users || []);
      setTotal(d.total || 0);
      setTotalPages(d.totalPages || 1);
      setPage(p);
      setSearched(true);
    } catch (e: any) {
      setError(e?.response?.data?.message || "Search failed");
    } finally {
      setLoading(false);
    }
  };

  const RISK_COLORS: Record<string, string> = {
    critical: "bg-red-50 text-red-700",
    high: "bg-orange-50 text-orange-700",
    moderate: "bg-amber-50 text-amber-700",
    low: "bg-emerald-50 text-emerald-700",
  };

  return (
    <div className="space-y-5" data-testid="admin-users-page">
      <div>
        <h1 className="text-lg text-slate-900" style={{ fontWeight: 800 }}>User Management</h1>
        <p className="text-xs text-slate-500">Search by display name, email, or risk level</p>
      </div>

      {/* Search controls */}
      <div className="rounded-2xl border border-slate-100 bg-white p-4 space-y-3">
        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label className="block text-[10px] text-slate-500 mb-1 uppercase tracking-wide" style={{ fontWeight: 600 }}>Display Name</label>
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              onKeyDown={e => e.key === "Enter" && doSearch(1)}
              placeholder="Partial match..."
              className="h-9 w-full rounded-xl border border-slate-200 px-3 text-xs outline-none focus:border-violet-400"
              data-testid="user-search-name"
            />
          </div>
          <div>
            <label className="block text-[10px] text-slate-500 mb-1 uppercase tracking-wide" style={{ fontWeight: 600 }}>Email (exact)</label>
            <input
              value={email}
              onChange={e => setEmail(e.target.value)}
              onKeyDown={e => e.key === "Enter" && doSearch(1)}
              placeholder="user@example.com"
              className="h-9 w-full rounded-xl border border-slate-200 px-3 text-xs outline-none focus:border-violet-400"
              data-testid="user-search-email"
            />
          </div>
          <div>
            <label className="block text-[10px] text-slate-500 mb-1 uppercase tracking-wide" style={{ fontWeight: 600 }}>Risk Level</label>
            <select
              value={risk}
              onChange={e => setRisk(e.target.value)}
              className="h-9 w-full rounded-xl border border-slate-200 px-3 text-xs outline-none focus:border-violet-400"
              data-testid="user-search-risk"
            >
              <option value="">All</option>
              <option value="low">Low</option>
              <option value="moderate">Moderate</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </select>
          </div>
        </div>
        <button
          onClick={() => doSearch(1)}
          className="flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-2 text-xs text-white hover:bg-violet-700"
          style={{ fontWeight: 700 }}
          data-testid="user-search-btn"
        >
          <Search className="h-3.5 w-3.5" /> Search
        </button>
      </div>

      {loading ? <SkeletonPanel rows={5} /> : error ? <ErrorPanel message={error} onRetry={() => doSearch(page)} /> : (
        <>
          {searched && (
            <p className="text-xs text-slate-500">{total} users found</p>
          )}

          {searched && users.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-100 bg-white p-12 text-center">
              <Users className="h-10 w-10 text-slate-300 mb-3" />
              <p className="text-sm text-slate-400">No users found.</p>
            </div>
          ) : (
            <div className="space-y-2" data-testid="admin-users-list">
              {users.map(u => (
                <div key={u._id} className="rounded-2xl border border-slate-100 bg-white p-4 flex items-center justify-between gap-4" data-testid={`admin-user-${u._id}`}>
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-base">
                      {u.avatar && !u.avatar.startsWith("http") ? u.avatar : "🦋"}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs text-slate-900 truncate" style={{ fontWeight: 700 }}>{u.displayName}</p>
                      <div className="flex flex-wrap gap-2 text-[10px] text-slate-400 mt-0.5">
                        {u.email && <span className="truncate max-w-[140px]">{u.email}</span>}
                        <span>·</span>
                        <span className="capitalize">{u.authMethod || "email"}</span>
                        <span>·</span>
                        <span>Joined {new Date(u.createdAt).toLocaleDateString("en-IN")}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 flex-wrap justify-end">
                    <span className={`rounded-full px-2 py-0.5 text-[10px] capitalize ${RISK_COLORS[u.currentRiskLevel] || RISK_COLORS.low}`} style={{ fontWeight: 600 }}>
                      {u.currentRiskLevel || "low"}
                    </span>
                    {u.role !== "patient" && <StatusPill status={u.role} />}
                    <a
                      href={`/admin/users/${u._id}`}
                      className="rounded-xl border border-slate-200 px-3 py-1.5 text-[10px] text-slate-600 hover:bg-slate-50"
                      style={{ fontWeight: 600 }}
                      data-testid={`user-view-${u._id}`}
                    >
                      View →
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2">
              <button disabled={page <= 1} onClick={() => doSearch(page - 1)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs text-slate-600 disabled:opacity-40 hover:bg-slate-50"
                style={{ fontWeight: 600 }}>Previous</button>
              <span className="text-xs text-slate-500">Page {page} of {totalPages}</span>
              <button disabled={page >= totalPages} onClick={() => doSearch(page + 1)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs text-slate-600 disabled:opacity-40 hover:bg-slate-50"
                style={{ fontWeight: 600 }}>Next</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
