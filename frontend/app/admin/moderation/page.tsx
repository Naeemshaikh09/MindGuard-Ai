"use client";
// Community Moderation Queue
// Spec: admin-console/requirements.md — Requirement 6
// Severity-sorted: escalated > auto_hidden > under_review; within tier by reportCount desc
import { useEffect, useState, useCallback } from "react";
import api from "@/lib/api";
import { toast } from "@/lib/toast";
import { Shield, RefreshCw, AlertTriangle } from "lucide-react";
import StatusPill from "../components/StatusPill";
import SkeletonPanel from "../components/SkeletonPanel";
import ErrorPanel from "../components/ErrorPanel";
import ConfirmDialog from "../components/ConfirmDialog";

type ModerationPost = {
  _id: string;
  content: string;
  authorName: string;
  category: string;
  reportCount: number;
  moderationStatus: string;
  moderationReason?: string;
  createdAt: string;
  userId: string;
};

const STATUS_SEVERITY: Record<string, { label: string; color: string }> = {
  escalated: { label: "Critical", color: "border-l-red-500 bg-red-50/30" },
  auto_hidden: { label: "High", color: "border-l-orange-400 bg-orange-50/20" },
  under_review: { label: "Standard", color: "border-l-amber-400 bg-amber-50/10" },
};

const REFRESH_INTERVAL = 30_000;

export default function ModerationQueuePage() {
  const [posts, setPosts] = useState<ModerationPost[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [dialog, setDialog] = useState<{ postId: string; action: "remove" | "escalate" } | null>(null);

  const load = useCallback(async (p = 1) => {
    setLoading(true);
    try {
      const res = await api.get(`/admin/moderation/queue?page=${p}`);
      const d = res.data.data;
      setPosts(d.posts || []);
      setTotal(d.total || 0);
      setTotalPages(d.totalPages || 1);
      setError("");
    } catch (e: any) {
      setError(e?.response?.data?.message || "Failed to load moderation queue");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(1);
    const interval = setInterval(() => load(page), REFRESH_INTERVAL);
    return () => clearInterval(interval);
  }, [load]);

  const doAction = async (postId: string, action: string, reason = "") => {
    try {
      await api.put(`/admin/moderation/${postId}/action`, { action, reason });
      toast.success(`Post ${action}d.`);
      load(page);
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "Action failed");
    }
  };

  const warnUser = async (postId: string) => {
    try {
      await api.post(`/admin/moderation/${postId}/warn-user`);
      toast.success("Warning sent to user.");
    } catch { toast.error("Failed to send warning."); }
  };

  return (
    <div className="space-y-5" data-testid="admin-moderation-page">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-lg text-slate-900" style={{ fontWeight: 800 }}>Community Moderation</h1>
          <p className="text-xs text-slate-500">{total} posts pending review · auto-refreshes every 30s</p>
        </div>
        <button onClick={() => load(page)} className="flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-600 hover:bg-slate-50">
          <RefreshCw className="h-3.5 w-3.5" /> Refresh
        </button>
      </div>

      {/* Severity legend */}
      <div className="flex gap-3 flex-wrap">
        {[
          { label: "Critical (Escalated)", color: "bg-red-100 text-red-700 border-red-200" },
          { label: "High (Auto-Hidden)", color: "bg-orange-100 text-orange-700 border-orange-200" },
          { label: "Standard (Under Review)", color: "bg-amber-100 text-amber-700 border-amber-200" },
        ].map(s => (
          <span key={s.label} className={`rounded-full border px-3 py-1 text-[10px] ${s.color}`} style={{ fontWeight: 600 }}>
            {s.label}
          </span>
        ))}
      </div>

      {dialog && (
        <ConfirmDialog
          title={dialog.action === "remove" ? "Remove Post" : "Escalate Post"}
          description={dialog.action === "remove" ? "This will remove the post and notify the author." : "This will escalate the post and alert all online moderation admins."}
          onConfirm={async (reason) => {
            await doAction(dialog.postId, dialog.action, reason);
            setDialog(null);
          }}
          onCancel={() => setDialog(null)}
          confirmLabel={dialog.action === "remove" ? "Remove" : "Escalate"}
          destructive={dialog.action === "remove"}
        />
      )}

      {loading ? <SkeletonPanel rows={5} /> : error ? <ErrorPanel message={error} onRetry={() => load(page)} /> : (
        <>
          {posts.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-100 bg-white p-12 text-center">
              <Shield className="h-10 w-10 text-slate-300 mb-3" />
              <p className="text-sm text-slate-400">No posts in moderation queue.</p>
            </div>
          ) : (
            <div className="space-y-2" data-testid="moderation-queue-list">
              {posts.map(post => {
                const severity = STATUS_SEVERITY[post.moderationStatus] || STATUS_SEVERITY.under_review;
                return (
                  <div
                    key={post._id}
                    className={`rounded-2xl border-l-4 border border-slate-100 p-4 ${severity.color}`}
                    data-testid={`moderation-post-${post._id}`}
                  >
                    <div className="flex items-start justify-between gap-3 flex-wrap">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                          {/* Anonymized author — no real name/email per spec 6.2 */}
                          <span className="text-xs text-slate-700" style={{ fontWeight: 700 }}>
                            {post.authorName?.slice(0, 2)}***
                          </span>
                          <StatusPill status={post.moderationStatus} />
                          <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[10px] text-slate-500" style={{ fontWeight: 600 }}>
                            {post.category}
                          </span>
                          {post.reportCount > 0 && (
                            <span className="flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-2 py-0.5 text-[10px] text-red-600" style={{ fontWeight: 600 }}>
                              <AlertTriangle className="h-2.5 w-2.5" /> {post.reportCount} reports
                            </span>
                          )}
                          <span className="text-[10px] text-slate-400">{new Date(post.createdAt).toLocaleString("en-IN")}</span>
                        </div>
                        <p className="text-xs text-slate-600 leading-relaxed line-clamp-3">{post.content}</p>
                        {post.moderationReason && (
                          <p className="text-[10px] text-slate-400 mt-1 italic">Reason: {post.moderationReason}</p>
                        )}
                      </div>
                      <div className="flex gap-1.5 shrink-0 flex-wrap">
                        <button
                          onClick={() => doAction(post._id, "approve")}
                          className="rounded-xl bg-emerald-600 px-3 py-1.5 text-[10px] text-white hover:bg-emerald-700"
                          style={{ fontWeight: 700 }}
                          data-testid={`mod-approve-${post._id}`}
                        >
                          Approve
                        </button>
                        <button
                          onClick={() => setDialog({ postId: post._id, action: "remove" })}
                          className="rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-[10px] text-red-700 hover:bg-red-100"
                          style={{ fontWeight: 600 }}
                          data-testid={`mod-remove-${post._id}`}
                        >
                          Remove
                        </button>
                        <button
                          onClick={() => setDialog({ postId: post._id, action: "escalate" })}
                          className="rounded-xl border border-orange-200 bg-orange-50 px-3 py-1.5 text-[10px] text-orange-700 hover:bg-orange-100"
                          style={{ fontWeight: 600 }}
                          data-testid={`mod-escalate-${post._id}`}
                        >
                          Escalate
                        </button>
                        <button
                          onClick={() => warnUser(post._id)}
                          className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-[10px] text-slate-600 hover:bg-slate-50"
                          style={{ fontWeight: 600 }}
                          data-testid={`mod-warn-${post._id}`}
                        >
                          Warn User
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2">
              <button disabled={page <= 1} onClick={() => { const p = page - 1; setPage(p); load(p); }}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs text-slate-600 disabled:opacity-40 hover:bg-slate-50" style={{ fontWeight: 600 }}>Previous</button>
              <span className="text-xs text-slate-500">Page {page} of {totalPages}</span>
              <button disabled={page >= totalPages} onClick={() => { const p = page + 1; setPage(p); load(p); }}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs text-slate-600 disabled:opacity-40 hover:bg-slate-50" style={{ fontWeight: 600 }}>Next</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
