"use client";

import { useEffect, useState } from "react";
import Navbar from "@/components/layout/Navbar";
import PageContainer from "@/components/layout/PageContainer";
import AuthGuard from "@/components/auth/AuthGuard";
import { Button } from "@/components/ui/button";
import api from "@/lib/api";
import Link from "next/link";
import { Calendar, Clock, Video, Phone, MessageSquare, CheckCircle2, XCircle, AlertCircle, Star, RefreshCw, Grid, List, Search, Filter, Plus, TrendingUp } from "lucide-react";
import { toast } from "@/lib/toast";
import { useLanguage } from "@/context/LanguageContext";
import SessionJoinButton from "@/components/bookings/SessionJoinButton";
import { hapticSuccess, hapticError } from "@/lib/haptic";
import BookingCard from "@/components/bookings/BookingCard";
import BookingTimeline from "@/components/bookings/BookingTimeline";
import CancellationModal from "@/components/booking/CancellationModal";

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
  amount: number; status: "draft" | "upcoming" | "in_progress" | "completed" | "cancelled" | "no_show"; paymentStatus: string; paymentMethod: string;
  sessionLink: string; invoiceId: string; reason?: string; sessionSummary?: string; doctorNotes?: string; createdAt: string;
  doctorId: { _id: string; name: string; category: string; degree: string; photo?: string; rating?: number; reviewCount?: number };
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
  const [view, setView] = useState<"cards" | "timeline">("cards");
  const [searchQuery, setSearchQuery] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [cancelling, setCancelling] = useState<string | null>(null);
  const [cancelModalData, setCancelModalData] = useState<{
    booking: BookingItem;
    alternatives: any[];
  } | null>(null);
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

  // Filter and search bookings
  const filteredBookings = bookings.filter(booking => {
    const matchesFilter = filter === "all" || booking.status === filter;
    const matchesSearch = !searchQuery || 
      booking.doctorId.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      booking.doctorId.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
      booking.reason?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  const handleCancel = async (bookingId: string) => {
    const booking = bookings.find(b => b._id === bookingId);
    if (!booking) return;

    try {
      // Fetch alternative slots for reschedule option
      const altResponse = await api.get(`/doctors/${booking.doctorId._id}/slots?exclude=${booking.date}`);
      const alternatives = altResponse.data.data?.slots || [];
      
      setCancelModalData({ booking, alternatives });
    } catch (error) {
      // If alternatives fetch fails, still show cancel modal
      setCancelModalData({ booking, alternatives: [] });
    }
  };

  const handleConfirmCancel = async (reason: string) => {
    if (!cancelModalData) return;
    
    const bookingId = cancelModalData.booking._id;
    setCancelling(bookingId);
    
    try {
      const res = await api.put(`/bookings/${bookingId}/cancel`, { reason });
      hapticSuccess();
      toast.success(res.data.message);
      load();
    } catch (e: any) {
      hapticError();
      toast.error(e?.response?.data?.message || "Failed to cancel. Please try again.");
    } finally { 
      setCancelling(null);
      setCancelModalData(null);
    }
  };

  const handleReschedule = async (newDate: string, newTime: string) => {
    if (!cancelModalData) return;
    
    const bookingId = cancelModalData.booking._id;
    setCancelling(bookingId);
    
    try {
      const res = await api.put(`/bookings/${bookingId}/reschedule`, { date: newDate, time: newTime });
      hapticSuccess();
      toast.success("Session rescheduled successfully!");
      load();
    } catch (e: any) {
      hapticError();
      toast.error(e?.response?.data?.message || "Failed to reschedule. Please try again.");
    } finally { 
      setCancelling(null);
      setCancelModalData(null);
    }
  };

  const handleJoinSession = (bookingId: string) => {
    const booking = bookings.find(b => b._id === bookingId);
    if (booking?.sessionLink) {
      window.open(booking.sessionLink, '_blank');
    }
  };

  const handleViewDetails = (bookingId: string) => {
    window.location.href = `/bookings/${bookingId}`;
  };

  return (
    <AuthGuard>
      <main className="min-h-screen bg-slate-50/50 pb-16">
        <Navbar />
        <PageContainer>
          <div className="py-6">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h1 className="text-2xl text-slate-900 mb-1" style={{ fontWeight: 800 }}>My Sessions</h1>
                <p className="text-sm text-slate-500">Manage your therapy session bookings</p>
              </div>
              <Link href="/doctors">
                <Button size="sm" className="h-10 rounded-xl px-6 text-sm gradient-brand border-0 shadow-brand hover:opacity-90 gap-2" style={{ fontWeight: 700 }}
                  data-testid="book-new-session-btn">
                  <Plus className="h-4 w-4" />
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
              <div className="mb-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 flex items-center gap-3">
                <span className="flex h-3 w-3 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                <div className="flex-1">
                  <p className="text-sm text-emerald-900" style={{ fontWeight: 700 }}>Session starting soon</p>
                  <p className="text-xs text-emerald-700">Your therapy session is about to begin. Click Join Now to enter.</p>
                </div>
              </div>
            )}

            {/* Search and Filters */}
            <div className="mb-6 space-y-4">
              {/* Search Bar */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search by doctor name, category, or topic..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 bg-white text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"
                />
              </div>

              {/* Filter Tabs and View Toggle */}
              <div className="flex items-center justify-between gap-4">
                <div className="flex gap-2 overflow-x-auto" data-testid="booking-filter-tabs">
                  {["all", "upcoming", "completed", "cancelled"].map(f => (
                    <button key={f} onClick={() => setFilter(f)}
                      className={`rounded-full px-4 py-2 text-sm capitalize transition-all whitespace-nowrap ${filter === f ? "bg-primary text-white shadow-lg" : "bg-white border border-slate-200 text-slate-600 hover:border-slate-300"}`}
                      style={{ fontWeight: filter === f ? 700 : 500 }}
                      data-testid={`filter-${f}`}>
                      {f === "upcoming" ? t("book.upcoming") : f === "completed" ? t("book.completed") : f === "cancelled" ? t("book.cancelled") : f}
                    </button>
                  ))}
                </div>

                {/* View Toggle */}
                <div className="flex items-center gap-2 bg-slate-100 rounded-xl p-1">
                  <button
                    onClick={() => setView("cards")}
                    className={`p-2 rounded-lg transition-all ${view === "cards" ? "bg-white shadow-sm text-primary" : "text-slate-500 hover:text-slate-700"}`}
                  >
                    <Grid className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => setView("timeline")}
                    className={`p-2 rounded-lg transition-all ${view === "timeline" ? "bg-white shadow-sm text-primary" : "text-slate-500 hover:text-slate-700"}`}
                  >
                    <List className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Content */}
            {loading ? (
              <div className="space-y-4">
                {[1,2,3].map(i => (
                  <div key={i} className="bg-white rounded-xl border border-slate-200 p-6 animate-pulse">
                    <div className="flex items-center gap-4">
                      <div className="h-14 w-14 bg-slate-200 rounded-xl" />
                      <div className="flex-1 space-y-2">
                        <div className="h-4 bg-slate-200 rounded w-1/3" />
                        <div className="h-3 bg-slate-200 rounded w-1/2" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredBookings.length === 0 ? (
              <div className="text-center py-16">
                <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-2xl bg-slate-100">
                  <Calendar className="h-10 w-10 text-slate-300" />
                </div>
                <h3 className="text-lg text-slate-900 mb-2" style={{ fontWeight: 700 }}>
                  {searchQuery ? "No matching sessions" : filter === "all" ? "No sessions yet" : `No ${filter} sessions`}
                </h3>
                <p className="text-sm text-slate-500 mb-6 max-w-md mx-auto">
                  {searchQuery 
                    ? "Try adjusting your search terms or filters"
                    : filter === "all"
                      ? "Book your first therapy session with a verified therapist to get started on your mental health journey."
                      : `You don't have any ${filter} sessions at the moment.`}
                </p>
                {!searchQuery && (
                  <Link href="/doctors">
                    <Button className="h-12 px-8 rounded-xl gradient-brand border-0 shadow-brand hover:shadow-xl hover:scale-105 transition-all duration-300 gap-2" style={{ fontWeight: 700 }}>
                      <Plus className="h-4 w-4" />
                      Find a Therapist
                    </Button>
                  </Link>
                )}
              </div>
            ) : (
              <div>
                {/* Results Summary */}
                <div className="mb-4 flex items-center justify-between">
                  <p className="text-sm text-slate-600">
                    {filteredBookings.length} session{filteredBookings.length !== 1 ? 's' : ''} found
                    {searchQuery && ` for "${searchQuery}"`}
                  </p>
                  {filteredBookings.length > 0 && (
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <TrendingUp className="h-3 w-3" />
                      <span>Total invested: ₹{filteredBookings.reduce((sum, b) => sum + b.amount, 0).toLocaleString()}</span>
                    </div>
                  )}
                </div>

                {/* Bookings Display */}
                {view === "timeline" ? (
                  <BookingTimeline 
                    bookings={filteredBookings}
                    showStats={filter === "all"}
                  />
                ) : (
                  <div className="grid gap-4 md:gap-6" data-testid="bookings-list">
                    {filteredBookings.map(booking => (
                      <BookingCard
                        key={booking._id}
                        booking={booking}
                        onReschedule={() => handleCancel(booking._id)}
                        onCancel={() => handleCancel(booking._id)}
                        onJoinSession={handleJoinSession}
                        onViewDetails={handleViewDetails}
                        showQuickActions={true}
                        variant="default"
                      />
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </PageContainer>
      </main>

      {/* Review Modal */}
      {reviewFor && (
        <ReviewModal
          doctorId={reviewFor.doctorId}
          doctorName={reviewFor.doctorName}
          onClose={() => setReviewFor(null)}
        />
      )}

      {/* Cancellation Modal */}
      {cancelModalData && (
        <CancellationModal
          isOpen={true}
          onClose={() => setCancelModalData(null)}
          booking={cancelModalData.booking}
          onConfirmCancel={handleConfirmCancel}
          onReschedule={handleReschedule}
          alternativeSlots={cancelModalData.alternatives}
          loading={cancelling === cancelModalData.booking._id}
        />
      )}
    </AuthGuard>
  );
}
