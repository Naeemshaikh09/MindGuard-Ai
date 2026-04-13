"use client";
// Doctor Verification Queue
// Spec: admin-console/requirements.md — Requirement 3.1, 3.2, 3.11
import { useEffect, useState, useCallback } from "react";
import api from "@/lib/api";
import { Stethoscope, RefreshCw } from "lucide-react";
import StatusPill from "../components/StatusPill";
import SLABadge from "../components/SLABadge";
import SkeletonPanel from "../components/SkeletonPanel";
import ErrorPanel from "../components/ErrorPanel";

type QueueDoctor = {
  _id: string;
  name: string;
  category: string;
  createdAt: string;
  verificationStatus: string;
  slaBreachLevel: "none" | "amber" | "red";
  daysInQueue: number;
  registrationExpiryAlert?: boolean;
  identityVerification?: { identityStatus: string };
  credentialVerification?: { credentialStatus: string };
  platformApproval?: { adminReviewed: boolean };
};

export default function DoctorVerificationQueuePage() {
  const [doctors, setDoctors] = useState<QueueDoctor[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [status, setStatus] = useState("pending");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkAssigning, setBulkAssigning] = useState(false);

  const load = useCallback(async (p = page, s = status) => {
    setLoading(true);
    try {
      const res = await api.get(`/admin/doctors/verification-queue?page=${p}&status=${s}`);
      const d = res.data.data;
      setDoctors(d.doctors || []);
      setTotal(d.total || 0);
      setTotalPages(d.totalPages || 1);
      setError("");
    } catch (e: any) {
      setError(e?.response?.data?.message || "Failed to load verification queue");
    } finally {
      setLoading(false);
    }
  }, [page, status]);

  useEffect(() => { load(1, status); }, [status, load]);

  const handleBulkAssign = async () => {
    if (selected.size === 0) return;
    setBulkAssigning(true);
    try {
      await api.post("/admin/doctors/bulk-assign", { doctorIds: Array.from(selected) });
      setSelected(new Set());
      load(page, status);
    } catch { /* silent */ }
    finally { setBulkAssigning(false); }
  };

  const toggleSelect = (id: string) => {
    setSelected(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  return (
    <div className="space-y-5" data-testid="admin-verification-queue">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-lg text-slate-900" style={{ fontWeight: 800 }}>Doctor Verification Queue</h1>
          <p className="text-xs text-slate-500">{total} applications · page {page} of {totalPages}</p>
        </div>
        <div className="flex gap-2">
          {selected.size > 0 && (
            <button
              onClick={handleBulkAssign}
              disabled={bulkAssigning}
              className="rounded-xl bg-violet-600 px-4 py-2 text-xs text-white hover:bg-violet-700 disabled:opacity-60"
              style={{ fontWeight: 700 }}
              data-testid="bulk-assign-btn"
            >
              {bulkAssigning ? "Assigning..." : `Mark ${selected.size} as Under Review`}
            </button>
          )}
          <button onClick={() => load(page, status)} className="flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-600 hover:bg-slate-50">
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </button>
        </div>
      </div>

      {/* Status filter */}
      <div className="flex gap-2 flex-wrap">
        {["pending", "under_review", "needs_correction"].map(s => (
          <button key={s} onClick={() => { setStatus(s); setPage(1); }}
            className={`rounded-full px-3 py-1.5 text-xs capitalize transition-all ${status === s ? "bg-violet-600 text-white" : "bg-white border border-slate-200 text-slate-600 hover:border-slate-300"}`}
            style={{ fontWeight: status === s ? 700 : 500 }}
            data-testid={`queue-filter-${s}`}>
            {s.replace(/_/g, " ")}
          </button>
        ))}
      </div>

      {loading ? <SkeletonPanel rows={5} /> : error ? <ErrorPanel message={error} onRetry={() => load(page, status)} /> : (
        <>
          {doctors.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-100 bg-white p-12 text-center">
              <Stethoscope className="h-10 w-10 text-slate-300 mb-3" />
              <p className="text-sm text-slate-400">No applications with this status.</p>
            </div>
          ) : (
            <div className="space-y-2" data-testid="verification-queue-list">
              {doctors.map(doc => (
                <div
                  key={doc._id}
                  className={`rounded-2xl border bg-white p-4 flex items-start gap-3 transition-colors ${selected.has(doc._id) ? "border-violet-300 bg-violet-50/30" : "border-slate-100"}`}
                  data-testid={`queue-item-${doc._id}`}
                >
                  {/* Checkbox for bulk select */}
                  <input
                    type="checkbox"
                    checked={selected.has(doc._id)}
                    onChange={() => toggleSelect(doc._id)}
                    className="mt-1 h-4 w-4 rounded border-slate-300 accent-violet-600"
                    data-testid={`queue-select-${doc._id}`}
                  />

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>{doc.name}</p>
                      <StatusPill status={doc.verificationStatus} />
                      <SLABadge level={doc.slaBreachLevel} daysInQueue={doc.daysInQueue} />
                      {doc.registrationExpiryAlert && (
                        <span className="rounded-full border border-orange-200 bg-orange-50 px-2 py-0.5 text-[10px] text-orange-700" style={{ fontWeight: 600 }}>
                          ⚠️ Expiry Soon
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-2 text-[10px] text-slate-400">
                      <span className="capitalize">{doc.category?.replace(/_/g, " ")}</span>
                      <span>·</span>
                      <span>Applied {new Date(doc.createdAt).toLocaleDateString("en-IN")}</span>
                      <span>·</span>
                      <span>{doc.daysInQueue}d in queue</span>
                    </div>
                    {/* Layer status summary */}
                    <div className="mt-2 flex gap-2 flex-wrap">
                      <span className="text-[10px] text-slate-500">
                        Identity: <span style={{ fontWeight: 600 }}>{doc.identityVerification?.identityStatus || "pending"}</span>
                      </span>
                      <span className="text-[10px] text-slate-400">·</span>
                      <span className="text-[10px] text-slate-500">
                        Credentials: <span style={{ fontWeight: 600 }}>{doc.credentialVerification?.credentialStatus || "pending"}</span>
                      </span>
                      <span className="text-[10px] text-slate-400">·</span>
                      <span className="text-[10px] text-slate-500">
                        Platform: <span style={{ fontWeight: 600 }}>{doc.platformApproval?.adminReviewed ? "reviewed" : "pending"}</span>
                      </span>
                    </div>
                  </div>

                  <a
                    href={`/admin/doctors/${doc._id}`}
                    className="shrink-0 rounded-xl border border-violet-200 bg-violet-50 px-3 py-1.5 text-xs text-violet-700 hover:bg-violet-100 transition-colors"
                    style={{ fontWeight: 600 }}
                    data-testid={`queue-review-${doc._id}`}
                  >
                    Review →
                  </a>
                </div>
              ))}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2">
              <button disabled={page <= 1} onClick={() => { const p = page - 1; setPage(p); load(p, status); }}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs text-slate-600 disabled:opacity-40 hover:bg-slate-50"
                style={{ fontWeight: 600 }}>
                Previous
              </button>
              <span className="text-xs text-slate-500">Page {page} of {totalPages}</span>
              <button disabled={page >= totalPages} onClick={() => { const p = page + 1; setPage(p); load(p, status); }}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs text-slate-600 disabled:opacity-40 hover:bg-slate-50"
                style={{ fontWeight: 600 }}>
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
