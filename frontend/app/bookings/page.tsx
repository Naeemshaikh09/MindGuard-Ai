"use client";

import { useEffect, useState } from "react";
import Navbar from "@/components/layout/Navbar";
import PageContainer from "@/components/layout/PageContainer";
import AuthGuard from "@/components/auth/AuthGuard";
import { Button } from "@/components/ui/button";
import api from "@/lib/api";
import Link from "next/link";
import { Calendar, Clock, Video, Phone, MessageSquare, CheckCircle2, XCircle, AlertCircle, Star, RefreshCw } from "lucide-react";
import { toast } from "@/lib/toast";
import { useLanguage } from "@/context/LanguageContext";
import SessionJoinButton from "@/components/bookings/SessionJoinButton";
import { hapticSuccess, hapticError } from "@/lib/haptic";

// ─── Reschedule Button ────────────────────────────────────────────────────────
function RescheduleButton({ bookingId, doctorId, onRescheduled }: { bookingId: string; doctorId?: string; onRescheduled: () => void }) {
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [slots, setSlots] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!date || !doctorId) return;
    api.get(`/doctors/${doctorId}/slots?date=${date}`).then(r => setSlots(r.data.data.slots || [])).catch(() => {});
  }, [date, doctorId]);

  const handleReschedule = async () => {
    if (!date || !time) return;
    setSaving(true);
    try {
      await api.put(`/bookings/${bookingId}/reschedule`, { date, time });
      toast.success("Session rescheduled successfully!");
      setOpen(false);
      onRescheduled();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "Reschedule failed.");
    } finally { setSaving(false); }
  };

  if (!open) return (
    <Button size="sm" variant="outline" onClick={() => setOpen(true)}
      className="h-7 rounded-lg px-3 text-[10px] border-slate-200" style={{ fontWeight: 600 }}>
      <RefreshCw className="h-3 w-3 mr-1" /> Reschedule
    </Button>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
        <p className="text-sm text-slate-900 mb-4" style={{ fontWeight: 800 }}>Reschedule Session</p>
        <div className="space-y-3 mb-5">
          <div>
            <label className="mb-1 block text-xs text-slate-600" style={{ fontWeight: 600 }}>New Date</label>
            <input type="date" value={date} onChange={e => { setDate(e.target.value); setTime(""); }}
              min={new Date().toISOString().split("T")[0]}
              className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:border-primary" />
          </div>
          {slots.length > 0 && (
            <div>
              <label className="mb-1 block text-xs text-slate-600" style={{ fontWeight: 600 }}>New Time</label>
              <div className="flex flex-wrap gap-2">
                {slots.map(s => (
                  <button key={s} onClick={() => setTime(s)}
                    className={`rounded-lg border px-3 py-1.5 text-xs transition-all ${time === s ? "border-primary bg-primary/5 text-primary" : "border-slate-200 bg-white text-slate-600"}`}
                    style={{ fontWeight: time === s ? 700 : 500 }}>
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
        <div className="flex gap-3">
          <Button onClick={handleReschedule} disabled={!date || !time || saving}
            className="flex-1 h-9 rounded-xl text-sm gradient-brand border-0 shadow-brand hover:opacity-90" style={{ fontWeight: 700 }}>
            {saving ? "Saving..." : "Confirm"}
          </Button>
          <Button variant="outline" onClick={() => setOpen(false)} className="h-9 rounded-xl px-4 text-sm border-slate-200" style={{ fontWeight: 600 }}>
            Cancel
          </Button>
        </div>
      </div>
    </div>
  );
}

// ─── Review Modal ─────────────────────────────────────────────────────────────
function ReviewModal({ doctorId, doctorName, onClose }: { doctorId: string; doctorName: string; onClose: () => void }) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!rating) { toast.error("Please select a rating."); return; }
    setSubmitting(true);
    try {
      await api.post(`/doctors/${doctorId}/review`, { rating, comment, isAnonymous: true });
      toast.success("Review submitted! Thank you.");
      onClose();
    } catch { toast.error("Failed to submit review."); }
    finally { setSubmitting(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
        <p className="text-sm text-slate-900 mb-1" style={{ fontWeight: 800 }}>Rate your session</p>
        <p className="text-xs text-slate-500 mb-4">with {doctorName}</p>
        <div className="flex gap-2 mb-4">
          {[1,2,3,4,5].map(s => (
            <button key={s} onClick={() => setRating(s)}>
              <Star className={`h-7 w-7 transition-colors ${s <= rating ? "fill-amber-400 text-amber-400" : "text-slate-200 hover:text-amber-300"}`} />
            </button>
          ))}
        </div>
        <textarea value={comment} onChange={e => setComment(e.target.value)} rows={3}
          maxLength={500}
          placeholder="Share your experience (optional)..."
          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-primary resize-none mb-4" />
        <div className="flex gap-3">
          <Button onClick={handleSubmit} disabled={submitting || !rating}
            className="flex-1 h-9 rounded-xl text-sm gradient-brand border-0 shadow-brand hover:opacity-90" style={{ fontWeight: 700 }}>
            {submitting ? "Submitting..." : "Submit Review"}
          </Button>
          <Button variant="outline" onClick={onClose} className="h-9 rounded-xl px-4 text-sm border-slate-200" style={{ fontWeight: 600 }}>
            Skip
          </Button>
        </div>
      </div>
    </div>
  );
}

type BookingItem = {
  _id: string; date: string; time: string; duration: number; mode: string;
  amount: number; status: string; paymentStatus: string; paymentMethod: string;
  sessionLink: string; invoiceId: string;
  doctorId: { _id: string; name: string; category: string; degree: string };
};

const STATUS_STYLE: Record<string, string> = {
  upcoming: "bg-blue-50 text-blue-700 border-blue-200",
  completed: "bg-emerald-50 text-emerald-700 border-emerald-200",
  cancelled: "bg-red-50 text-red-700 border-red-200",
  in_progress: "bg-amber-50 text-amber-700 border-amber-200",
};

const STATUS_ICON: Record<string, React.ReactNode> = {
  upcoming: <Clock className="h-3 w-3" />,
  completed: <CheckCircle2 className="h-3 w-3" />,
  cancelled: <XCircle className="h-3 w-3" />,
  in_progress: <AlertCircle className="h-3 w-3" />,
};

const MODE_ICON: Record<string, React.ReactNode> = {
  video: <Video className="h-3.5 w-3.5" />, audio: <Phone className="h-3.5 w-3.5" />, chat: <MessageSquare className="h-3.5 w-3.5" />,
};

export default function BookingsPage() {
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [cancelling, setCancelling] = useState<string | null>(null);
  const [confirmCancel, setConfirmCancel] = useState<{ id: string; date: string; time: string; within24h: boolean } | null>(null);
  const [reviewFor, setReviewFor] = useState<{ doctorId: string; doctorName: string } | null>(null);
  const { t } = useLanguage();

  const load = async () => {
    setLoading(true);
    try {
      const params = filter !== "all" ? `?status=${filter}` : "";
      const res = await api.get(`/bookings/my${params}`);
      const fetched: BookingItem[] = res.data.data.bookings || [];
      // Clear optimistic booking once real data arrives
      try { sessionStorage.removeItem("mg_new_booking"); } catch { /* ignore */ }
      setBookings(fetched);
    } catch { /* silent */ }
    finally { setLoading(false); }
  };

  // Optimistic: show newly booked session immediately before API responds
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem("mg_new_booking");
      if (raw && filter === "all") {
        const optimistic = JSON.parse(raw) as BookingItem;
        setBookings(prev => {
          if (prev.some(b => b._id === optimistic._id)) return prev;
          return [optimistic, ...prev];
        });
      }
    } catch { /* ignore */ }
  }, [filter]);

  useEffect(() => { load(); }, [filter]);

  const handleCancel = async (id: string, date: string, time: string) => {
    const sessionDateTime = new Date(`${date}T${time}:00`);
    const hoursUntil = (sessionDateTime.getTime() - Date.now()) / (1000 * 60 * 60);
    const within24h = hoursUntil < 24 && hoursUntil > 0;
    // Show inline confirmation instead of browser confirm()
    setConfirmCancel({ id, date, time, within24h });
  };

  const doCancel = async () => {
    if (!confirmCancel) return;
    const { id } = confirmCancel;
    setConfirmCancel(null);
    setCancelling(id);
    try {
      const res = await api.put(`/bookings/${id}/cancel`, { reason: "User cancelled" });
      hapticSuccess();
      toast.success(res.data.message);
      load();
    } catch (e: any) {
      hapticError();
      toast.error(e?.response?.data?.message || "Failed to cancel. Please try again.");
    } finally { setCancelling(null); }
  };

  return (
    <AuthGuard>
      <main className="min-h-screen bg-slate-50/50 pb-16">
        <Navbar />
        <PageContainer>
          <div className="py-6">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h1 className="text-lg text-slate-900" style={{ fontWeight: 800 }}>My Sessions</h1>
                <p className="text-xs text-slate-500">All your therapy session bookings</p>
              </div>
              <Link href="/doctors">
                <Button size="sm" className="h-8 rounded-xl px-4 text-xs gradient-brand border-0 shadow-brand hover:opacity-90" style={{ fontWeight: 700 }}
                  data-testid="book-new-session-btn">
                  Book New Session
                </Button>
              </Link>
            </div>

            {/* Live session banner */}
            {bookings.some(b => b.status === "in_progress" || (b.status === "upcoming" && (() => {
              const t = new Date(`${b.date}T${b.time}:00`);
              const diff = t.getTime() - Date.now();
              return diff <= 15 * 60 * 1000 && diff > -60 * 60 * 1000;
            })())) && (
              <div className="mb-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 flex items-center gap-3">
                <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                <div className="flex-1">
                  <p className="text-sm text-emerald-900" style={{ fontWeight: 700 }}>Session starting soon</p>
                  <p className="text-xs text-emerald-700">Your therapy session is about to begin. Click Join Now to enter.</p>
                </div>
              </div>
            )}

            {/* Filter tabs */}
            <div className="mb-4 flex gap-2" data-testid="booking-filter-tabs">
              {["all", "upcoming", "completed", "cancelled"].map(f => (
                <button key={f} onClick={() => setFilter(f)}
                  className={`rounded-full px-3 py-1 text-xs capitalize transition-all ${filter === f ? "bg-primary text-white" : "bg-white border border-slate-200 text-slate-600 hover:border-slate-300"}`}
                  style={{ fontWeight: filter === f ? 700 : 500 }}
                  data-testid={`filter-${f}`}>
                  {f === "upcoming" ? t("book.upcoming") : f === "completed" ? t("book.completed") : f === "cancelled" ? t("book.cancelled") : f}
                </button>
              ))}
            </div>

            {loading ? (
              <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="card h-28 skeleton" />)}</div>
            ) : bookings.length === 0 ? (
              <div className="card p-10 text-center">
                <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100">
                  <Calendar className="h-8 w-8 text-slate-300" />
                </div>
                <p className="text-sm text-slate-700 mb-1" style={{ fontWeight: 700 }}>
                  {filter === "all" ? "No sessions yet" : `No ${filter} sessions`}
                </p>
                <p className="text-xs text-slate-400 mb-5">
                  {filter === "all"
                    ? "Book your first therapy session with a verified therapist."
                    : `You don't have any ${filter} sessions.`}
                </p>
                <Link href="/doctors">
                  <Button size="sm" className="h-8 rounded-xl px-4 text-xs gradient-brand border-0" style={{ fontWeight: 700 }}>
                    Find a Therapist →
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="space-y-3" data-testid="bookings-list">
                {bookings.map(b => (
                  <div key={b._id} className="card overflow-hidden" data-testid={`booking-card-${b._id}`}>
                    {/* Status bar */}
                    <div className={`h-1 w-full ${b.status === "upcoming" ? "bg-blue-400" : b.status === "completed" ? "bg-emerald-400" : b.status === "in_progress" ? "bg-amber-400" : "bg-slate-200"}`} />
                    <div className="p-5">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-start gap-3 flex-1">
                          {/* Doctor avatar */}
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-lg overflow-hidden">
                            <span className="text-slate-400" style={{ fontWeight: 800 }}>{b.doctorId?.name?.charAt(0) || "D"}</span>
                          </div>
                          <div className="flex-1">
                            <div className="mb-1 flex items-center gap-2 flex-wrap">
                              <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>{b.doctorId?.name || "Doctor"}</p>
                              <span className="text-xs text-slate-400 capitalize">{b.doctorId?.category?.replace("_", " ")}</span>
                              <span className={`flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] capitalize ${STATUS_STYLE[b.status] || "bg-slate-50 text-slate-600 border-slate-200"}`} style={{ fontWeight: 600 }}>
                                {STATUS_ICON[b.status]} {b.status.replace("_", " ")}
                              </span>
                            </div>
                            <div className="flex flex-wrap gap-3 text-xs text-slate-500">
                              <span className="flex items-center gap-1"><Calendar className="h-3 w-3" /> {b.date}</span>
                              <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> {b.time} · {b.duration}min</span>
                              <span className="flex items-center gap-1 capitalize">{MODE_ICON[b.mode]} {b.mode}</span>
                              <span className="text-slate-900" style={{ fontWeight: 700 }}>₹{b.amount}</span>
                              {b.paymentMethod && b.paymentMethod !== "mock" && (
                                <span className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] text-slate-500 capitalize" style={{ fontWeight: 600 }}>
                                  {b.paymentMethod === "upi" ? "📱 UPI" : b.paymentMethod === "card" ? "💳 Card" : b.paymentMethod === "netbanking" ? "🏦 Net Banking" : b.paymentMethod}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-col gap-1.5 shrink-0">
                          {b.status === "upcoming" && (
                            <>
                              <SessionJoinButton date={b.date} time={b.time} sessionLink={b.sessionLink} />
                              <RescheduleButton bookingId={b._id} doctorId={b.doctorId?._id} onRescheduled={load} />
                              <div className="flex gap-1.5">
                                <Link href={`/bookings/${b._id}/intake`}>
                                  <Button size="sm" variant="outline" className="h-7 rounded-lg px-2.5 text-[10px] border-violet-200 text-violet-600 hover:bg-violet-50" style={{ fontWeight: 600 }}>
                                    Intake
                                  </Button>
                                </Link>
                                <Link href={`/bookings/${b._id}/messages`}>
                                  <Button size="sm" variant="outline" className="h-7 rounded-lg px-2.5 text-[10px] border-slate-200" style={{ fontWeight: 600 }}>
                                    <MessageSquare className="h-3 w-3" />
                                  </Button>
                                </Link>
                                <Button size="sm" variant="outline" onClick={() => handleCancel(b._id, b.date, b.time)} disabled={cancelling === b._id}
                                  className="h-7 rounded-lg px-2.5 text-[10px] border-red-200 text-red-500 hover:bg-red-50" style={{ fontWeight: 600 }}>
                                  {cancelling === b._id ? "..." : t("book.cancel")}
                                </Button>
                              </div>
                            </>
                          )}
                          {b.status === "completed" && (
                            <div className="flex flex-col gap-1.5">
                              <Link href={`/bookings/${b._id}/summary`}>
                                <Button size="sm" className="h-7 w-full rounded-lg px-3 text-[10px] gradient-brand border-0" style={{ fontWeight: 700 }}>Summary</Button>
                              </Link>
                              <div className="flex gap-1.5">
                                <Link href={`/bookings/${b._id}/invoice`} className="flex-1">
                                  <Button size="sm" variant="outline" className="h-7 w-full rounded-lg px-2 text-[10px] border-slate-200" style={{ fontWeight: 600 }}>Invoice</Button>
                                </Link>
                                <Link href={`/doctors/${b.doctorId?._id}/book?followUp=true&reason=${encodeURIComponent("Follow-up session")}`} className="flex-1">
                                  <Button size="sm" variant="outline" className="h-7 w-full rounded-lg px-2 text-[10px] border-violet-200 text-violet-600 hover:bg-violet-50" style={{ fontWeight: 600 }}>
                                    Follow-up
                                  </Button>
                                </Link>
                                <Button size="sm" variant="outline"
                                  onClick={() => setReviewFor({ doctorId: b.doctorId?._id || "", doctorName: b.doctorId?.name || "Doctor" })}
                                  className="h-7 flex-1 rounded-lg px-2 text-[10px] border-amber-200 text-amber-600 hover:bg-amber-50" style={{ fontWeight: 600 }}>
                                  <Star className="h-3 w-3 mr-0.5" /> Rate
                                </Button>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </PageContainer>
      </main>
      {reviewFor && (
        <ReviewModal
          doctorId={reviewFor.doctorId}
          doctorName={reviewFor.doctorName}
          onClose={() => setReviewFor(null)}
        />
      )}

      {/* Inline cancel confirmation — replaces browser confirm() */}
      {confirmCancel && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 px-4 pb-4 sm:pb-0">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4">
              {confirmCancel.within24h ? (
                <>
                  <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50">
                    <span className="text-xl">⚠️</span>
                  </div>
                  <p className="text-sm text-slate-900 mb-1" style={{ fontWeight: 800 }}>No refund applies</p>
                  <p className="text-xs text-slate-500">This session is within 24 hours. Cancellations within 24 hours are non-refundable per our policy.</p>
                </>
              ) : (
                <>
                  <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-red-50">
                    <span className="text-xl">🗓️</span>
                  </div>
                  <p className="text-sm text-slate-900 mb-1" style={{ fontWeight: 800 }}>Cancel this session?</p>
                  <p className="text-xs text-slate-500">You'll receive a full refund within 5-7 business days.</p>
                </>
              )}
            </div>
            <div className="flex gap-3">
              <Button onClick={doCancel}
                className={`flex-1 h-9 rounded-xl text-xs border-0 ${confirmCancel.within24h ? "bg-amber-500 hover:bg-amber-600 text-white" : "bg-red-500 hover:bg-red-600 text-white"}`}
                style={{ fontWeight: 700 }}>
                Yes, Cancel
              </Button>
              <Button variant="outline" onClick={() => setConfirmCancel(null)}
                className="flex-1 h-9 rounded-xl text-xs border-slate-200" style={{ fontWeight: 600 }}>
                Keep Session
              </Button>
            </div>
          </div>
        </div>
      )}
    </AuthGuard>
  );
}
