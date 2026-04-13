"use client";
// Booking Operations
// Spec: admin-console/requirements.md — Requirement 5
import { useEffect, useState, useCallback } from "react";
import api from "@/lib/api";
import { toast } from "@/lib/toast";
import { CalendarDays, Search } from "lucide-react";
import StatusPill from "../components/StatusPill";
import SkeletonPanel from "../components/SkeletonPanel";
import ErrorPanel from "../components/ErrorPanel";
import ConfirmDialog from "../components/ConfirmDialog";
import RoleGuard from "../components/RoleGuard";

type AdminBooking = {
  _id: string;
  userId?: { displayName: string };
  doctorId?: { name: string; category: string };
  date: string;
  time: string;
  duration: number;
  mode: string;
  amount: number;
  currency: string;
  status: string;
  paymentStatus: string;
  cancelledBy?: string;
  cancellationReason?: string;
  sessionRoomId?: string;
  invoiceId?: string;
  createdAt: string;
};

export default function AdminBookingsPage() {
  const [bookings, setBookings] = useState<AdminBooking[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [dialog, setDialog] = useState<{ bookingId: string; action: "cancel" | "no_show" | "refund" } | null>(null);

  const load = useCallback(async (p = 1, s = statusFilter, q = search) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(p) });
      if (s !== "all") params.set("status", s);
      if (q.trim()) params.set("search", q.trim());
      const res = await api.get(`/admin/bookings?${params}`);
      const d = res.data.data;
      setBookings(d.bookings || []);
      setTotal(d.total || 0);
      setTotalPages(d.totalPages || 1);
      setError("");
    } catch (e: any) {
      setError(e?.response?.data?.message || "Failed to load bookings");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => { load(1); }, [load]);

  const handleCancel = async (reason: string) => {
    if (!dialog) return;
    await api.post(`/admin/bookings/${dialog.bookingId}/cancel`, { reason });
    toast.success("Booking cancelled.");
    setDialog(null);
    load(page);
  };

  const handleNoShow = async () => {
    if (!dialog) return;
    await api.post(`/admin/bookings/${dialog.bookingId}/mark-no-show`, { party: "user" });
    toast.success("Marked as no-show.");
    setDialog(null);
    load(page);
  };

  const handleRefund = async (reason: string) => {
    if (!dialog) return;
    await api.post(`/admin/finance/refunds/${dialog.bookingId}`, { reason });
    toast.success("Refund initiated.");
    setDialog(null);
    load(page);
  };

  const resendConfirmation = async (bookingId: string) => {
    try {
      await api.post(`/admin/bookings/${bookingId}/resend-confirmation`);
      toast.success("Confirmation resent.");
    } catch { toast.error("Failed."); }
  };

  return (
    <div className="space-y-5" data-testid="admin-bookings-page">
      {dialog?.action === "cancel" && (
        <ConfirmDialog title="Cancel Booking" description="This will cancel the booking and notify both parties."
          onConfirm={handleCancel} onCancel={() => setDialog(null)} confirmLabel="Cancel Booking" destructive />
      )}
      {dialog?.action === "no_show" && (
        <ConfirmDialog title="Mark as No-Show" description="Mark this booking as a no-show."
          requireReason={false} onConfirm={handleNoShow} onCancel={() => setDialog(null)} confirmLabel="Mark No-Show" destructive={false} />
      )}
      {dialog?.action === "refund" && (
        <ConfirmDialog title="Initiate Refund" description="This will mark the booking as refunded."
          onConfirm={handleRefund} onCancel={() => setDialog(null)} confirmLabel="Initiate Refund" destructive />
      )}

      <div>
        <h1 className="text-lg text-slate-900" style={{ fontWeight: 800 }}>Bookings & Sessions</h1>
        <p className="text-xs text-slate-500">{total} bookings</p>
      </div>

      {/* Search + filter */}
      <div className="flex flex-wrap gap-2 items-center">
        <div className="flex flex-1 min-w-[200px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 h-9">
          <Search className="h-3.5 w-3.5 text-slate-400 shrink-0" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            onKeyDown={e => e.key === "Enter" && load(1, statusFilter, search)}
            placeholder="Search by user or doctor name..."
            className="flex-1 text-xs outline-none bg-transparent"
            data-testid="bookings-search"
          />
        </div>
        <button onClick={() => load(1, statusFilter, search)}
          className="rounded-xl bg-violet-600 px-4 py-2 text-xs text-white hover:bg-violet-700" style={{ fontWeight: 700 }}>
          Search
        </button>
      </div>

      {/* Status filter chips */}
      <div className="flex gap-2 flex-wrap">
        {["all", "upcoming", "completed", "cancelled", "in_progress", "no_show"].map(s => (
          <button key={s} onClick={() => { setStatusFilter(s); setPage(1); load(1, s, search); }}
            className={`rounded-full px-3 py-1.5 text-xs capitalize transition-all ${statusFilter === s ? "bg-violet-600 text-white" : "bg-white border border-slate-200 text-slate-600 hover:border-slate-300"}`}
            style={{ fontWeight: statusFilter === s ? 700 : 500 }}
            data-testid={`bookings-filter-${s}`}>
            {s.replace(/_/g, " ")}
          </button>
        ))}
      </div>

      {loading ? <SkeletonPanel rows={5} /> : error ? <ErrorPanel message={error} onRetry={() => load(page)} /> : (
        <>
          {bookings.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-100 bg-white p-12 text-center">
              <CalendarDays className="h-10 w-10 text-slate-300 mb-3" />
              <p className="text-sm text-slate-400">No bookings found.</p>
            </div>
          ) : (
            <div className="space-y-2" data-testid="admin-bookings-list">
              {bookings.map(b => (
                <div key={b._id} className="rounded-2xl border border-slate-100 bg-white p-4" data-testid={`admin-booking-${b._id}`}>
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <p className="text-xs text-slate-900" style={{ fontWeight: 700 }}>
                          {b.userId?.displayName || "User"} → {b.doctorId?.name || "Doctor"}
                        </p>
                        <StatusPill status={b.status} />
                        <StatusPill status={b.paymentStatus} />
                      </div>
                      <div className="flex flex-wrap gap-2 text-[10px] text-slate-400">
                        <span>{b.date} at {b.time}</span>
                        <span>·</span><span>{b.duration}min · {b.mode}</span>
                        <span>·</span><span className="text-slate-700" style={{ fontWeight: 600 }}>₹{b.amount}</span>
                        {b.invoiceId && <><span>·</span><span className="font-mono">{b.invoiceId}</span></>}
                        {b.cancelledBy && <><span>·</span><span>Cancelled by {b.cancelledBy}</span></>}
                      </div>
                      {b.cancellationReason && (
                        <p className="text-[10px] text-slate-400 mt-0.5 italic">Reason: {b.cancellationReason}</p>
                      )}
                    </div>
                    <div className="flex gap-1.5 shrink-0 flex-wrap">
                      {b.status === "upcoming" && (
                        <button onClick={() => setDialog({ bookingId: b._id, action: "cancel" })}
                          className="rounded-xl border border-red-200 bg-red-50 px-2 py-1.5 text-[10px] text-red-700 hover:bg-red-100" style={{ fontWeight: 600 }}
                          data-testid={`booking-cancel-${b._id}`}>
                          Cancel
                        </button>
                      )}
                      {(b.status === "upcoming" || b.status === "completed") && (
                        <button onClick={() => setDialog({ bookingId: b._id, action: "no_show" })}
                          className="rounded-xl border border-slate-200 bg-slate-50 px-2 py-1.5 text-[10px] text-slate-600 hover:bg-slate-100" style={{ fontWeight: 600 }}
                          data-testid={`booking-noshow-${b._id}`}>
                          No-Show
                        </button>
                      )}
                      <RoleGuard requiredRoles={["finance_admin", "super_admin"]}>
                        {b.paymentStatus === "paid" && (
                          <button onClick={() => setDialog({ bookingId: b._id, action: "refund" })}
                            className="rounded-xl border border-violet-200 bg-violet-50 px-2 py-1.5 text-[10px] text-violet-700 hover:bg-violet-100" style={{ fontWeight: 600 }}
                            data-testid={`booking-refund-${b._id}`}>
                            Refund
                          </button>
                        )}
                      </RoleGuard>
                      <button onClick={() => resendConfirmation(b._id)}
                        className="rounded-xl border border-slate-200 bg-white px-2 py-1.5 text-[10px] text-slate-600 hover:bg-slate-50" style={{ fontWeight: 600 }}>
                        Resend
                      </button>
                    </div>
                  </div>
                </div>
              ))}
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
