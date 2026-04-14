"use client";

import { useEffect, useState, Suspense } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import Navbar from "@/components/layout/Navbar";
import PageContainer from "@/components/layout/PageContainer";
import AuthGuard from "@/components/auth/AuthGuard";
import { Button } from "@/components/ui/button";
import api from "@/lib/api";
import Link from "next/link";
import {
  ArrowLeft, ArrowRight, CheckCircle2, Calendar, Clock,
  Video, Phone, MessageSquare, CreditCard, User, Edit2,
  Shield, Lock, Star, Award, AlertTriangle, Info
} from "lucide-react";
import Stepper from "@/components/shared/Stepper";
import TrustBar from "@/components/shared/TrustBar";
import CrisisBanner from "@/components/shared/CrisisBanner";

// ─── Types ────────────────────────────────────────────────────────────────────
type Doctor = {
  _id: string;
  name: string;
  category: string;
  photo?: string;
  sessionFees: { thirtyMin: number; fortyFiveMin: number; sixtyMin: number };
  sessionModes: string[];
  languages: string[];
  rating: number;
  reviewCount: number;
  isVerified: boolean;
};

type BookingResult = {
  id: string;
  date: string;
  time: string;
  duration: number;
  mode: string;
  amount: number;
  sessionLink: string;
  invoiceId: string;
  doctor: { name: string };
};

// Enhanced 5-step flow per design spec
type Step = "session" | "datetime" | "details" | "payment" | "confirm";
const STEP_CONFIG = [
  { id: "session", label: "Session Type", description: "Choose duration & mode" },
  { id: "datetime", label: "Date & Time", description: "Pick your slot" },
  { id: "details", label: "Details", description: "Reason & preferences" },
  { id: "payment", label: "Payment", description: "Secure checkout" },
  { id: "confirm", label: "Confirmed", description: "Booking complete" },
];

const STEP_LABELS = STEP_CONFIG.map(s => s.label);

const DURATIONS = [
  { value: 30, label: "30 minutes", key: "thirtyMin" as const, desc: "Quick consultation", popular: false },
  { value: 45, label: "45 minutes", key: "fortyFiveMin" as const, desc: "Standard session", popular: false },
  { value: 60, label: "60 minutes", key: "sixtyMin" as const, desc: "Deep dive session", popular: true },
];

const MODE_CONFIG = {
  video: { icon: Video, label: "Video Call", desc: "Face-to-face online session", color: "text-blue-600", bg: "bg-blue-50" },
  audio: { icon: Phone, label: "Audio Call", desc: "Voice-only session", color: "text-green-600", bg: "bg-green-50" },
  chat: { icon: MessageSquare, label: "Text Chat", desc: "Written conversation", color: "text-purple-600", bg: "bg-purple-50" },
};

const MODE_ICON: Record<string, string> = {
  video: "📹",
  audio: "📞", 
  chat: "💬"
};

const PAYMENT_METHODS = [
  { id: "upi", label: "UPI", icon: "📱", desc: "Google Pay, PhonePe, Paytm", apps: ["GPay","PhonePe","Paytm","BHIM"], popular: true },
  { id: "card", label: "Debit/Credit Card", icon: "💳", desc: "Visa, Mastercard, RuPay", popular: false },
  { id: "netbanking", label: "Net Banking", icon: "🏦", desc: "All major banks", popular: false },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────
function getNext7Days() {
  const days = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date();
    d.setDate(d.getDate() + i);
    days.push({
      date: d.toISOString().split("T")[0],
      label:
        i === 0 ? "Today"
        : i === 1 ? "Tomorrow"
        : d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" }),
    });
  }
  return days;
}

function calendarEndTime(date: string, startTime: string, durationMin: number): string {
  const [h, m] = startTime.split(":").map(Number);
  const totalMin = h * 60 + m + durationMin;
  const endH = Math.floor(totalMin / 60) % 24;
  const endM = totalMin % 60;
  return `${date.replace(/-/g, "")}T${String(endH).padStart(2, "0")}${String(endM).padStart(2, "0")}00`;
}

function getFeeKey(duration: number): keyof Doctor["sessionFees"] {
  if (duration === 45) return "fortyFiveMin";
  if (duration === 60) return "sixtyMin";
  return "thirtyMin";
}

// ─── Enhanced Persistent Summary Sidebar ─────────────────────────────────────
function BookingSummaryPanel({
  doctor, selectedDate, selectedTime, duration, mode,
  fee, tax, total, couponDiscount, couponCode, step, onEdit,
}: {
  doctor: Doctor | null; selectedDate: string; selectedTime: string;
  duration: number; mode: string; fee: number; tax: number; total: number;
  couponDiscount: number; couponCode: string; step: Step; onEdit: (step: Step) => void;
}) {
  if (!doctor) return null;

  const modeConfig = MODE_CONFIG[mode as keyof typeof MODE_CONFIG];
  const ModeIcon = modeConfig?.icon || Calendar;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-lg sticky top-8">
      <div className="space-y-6">
        {/* Doctor Info */}
        <div className="flex items-center gap-4 pb-4 border-b border-slate-200">
          <div className="relative h-16 w-16 rounded-2xl overflow-hidden bg-slate-100">
            {doctor.photo ? (
              <img src={doctor.photo} alt={doctor.name} className="h-full w-full object-cover" />
            ) : (
              <div className="h-full w-full flex items-center justify-center text-slate-400 text-lg" style={{ fontWeight: 800 }}>
                {doctor.name.charAt(0)}
              </div>
            )}
            {doctor.isVerified && (
              <div className="absolute -bottom-1 -right-1 h-6 w-6 bg-emerald-500 rounded-full flex items-center justify-center border-2 border-white">
                <CheckCircle2 className="h-3 w-3 text-white" />
              </div>
            )}
          </div>
          <div>
            <h3 className="text-lg text-slate-900" style={{ fontWeight: 800 }}>Dr. {doctor.name}</h3>
            <p className="text-sm text-slate-600">{doctor.category}</p>
            <div className="flex items-center gap-1 mt-1">
              <Star className="h-3 w-3 text-amber-400 fill-current" />
              <span className="text-xs text-slate-600" style={{ fontWeight: 600 }}>{doctor.rating} ({doctor.reviewCount})</span>
            </div>
          </div>
        </div>

        {/* Booking Details */}
        <div className="space-y-4">
          <h4 className="text-sm text-slate-900" style={{ fontWeight: 700 }}>Booking Summary</h4>
          
          {/* Session Type */}
          {duration > 0 && (
            <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-slate-500" />
                <span className="text-sm text-slate-700" style={{ fontWeight: 600 }}>{duration} minutes</span>
              </div>
              {step !== "session" && (
                <button onClick={() => onEdit("session")} className="text-xs text-primary hover:underline" style={{ fontWeight: 600 }}>
                  Edit
                </button>
              )}
            </div>
          )}

          {/* Mode */}
          {mode && modeConfig && (
            <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
              <div className="flex items-center gap-2">
                <ModeIcon className="h-4 w-4 text-slate-500" />
                <span className="text-sm text-slate-700" style={{ fontWeight: 600 }}>{modeConfig.label}</span>
              </div>
              {step !== "session" && (
                <button onClick={() => onEdit("session")} className="text-xs text-primary hover:underline" style={{ fontWeight: 600 }}>
                  Edit
                </button>
              )}
            </div>
          )}

          {/* Date & Time */}
          {selectedDate && selectedTime && (
            <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-slate-500" />
                <div>
                  <p className="text-sm text-slate-700" style={{ fontWeight: 600 }}>
                    {new Date(selectedDate).toLocaleDateString('en-IN', { 
                      weekday: 'short', month: 'short', day: 'numeric' 
                    })}
                  </p>
                  <p className="text-xs text-slate-500">{selectedTime}</p>
                </div>
              </div>
              {step !== "datetime" && step !== "session" && (
                <button onClick={() => onEdit("datetime")} className="text-xs text-primary hover:underline" style={{ fontWeight: 600 }}>
                  Edit
                </button>
              )}
            </div>
          )}
        </div>

        {/* Pricing Breakdown */}
        {fee > 0 && (
          <div className="space-y-3 pt-4 border-t border-slate-200">
            <h4 className="text-sm text-slate-900" style={{ fontWeight: 700 }}>Price Breakdown</h4>
            
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-600">Session fee</span>
                <span className="text-slate-900" style={{ fontWeight: 600 }}>₹{fee}</span>
              </div>
              
              {couponDiscount > 0 && (
                <div className="flex justify-between text-green-600">
                  <span>Discount ({couponCode})</span>
                  <span style={{ fontWeight: 600 }}>-₹{couponDiscount}</span>
                </div>
              )}
              
              <div className="flex justify-between">
                <span className="text-slate-600">Platform fee</span>
                <span className="text-slate-900" style={{ fontWeight: 600 }}>₹{tax}</span>
              </div>
              
              <div className="flex justify-between pt-2 border-t border-slate-200">
                <span className="text-slate-900" style={{ fontWeight: 700 }}>Total</span>
                <span className="text-lg text-slate-900" style={{ fontWeight: 800 }}>₹{total}</span>
              </div>
            </div>
          </div>
        )}

        {/* Trust Indicators */}
        <div className="pt-4 border-t border-slate-200">
          <div className="grid grid-cols-2 gap-3 text-center">
            <div className="p-3 bg-blue-50 rounded-xl">
              <Shield className="h-5 w-5 text-blue-500 mx-auto mb-1" />
              <p className="text-xs text-blue-700" style={{ fontWeight: 600 }}>Secure Payment</p>
            </div>
            <div className="p-3 bg-green-50 rounded-xl">
              <Lock className="h-5 w-5 text-green-500 mx-auto mb-1" />
              <p className="text-xs text-green-700" style={{ fontWeight: 600 }}>Encrypted</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
          Booking Summary
        </p>

        {/* Doctor info */}
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 overflow-hidden">
            {doctor.photo && (doctor.photo.startsWith("http://") || doctor.photo.startsWith("https://"))
              ? <img src={doctor.photo} alt={doctor.name} className="h-full w-full object-cover" />
              : <User className="h-5 w-5 text-slate-400" />}
          </div>
          <div>
            <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>{doctor.name}</p>
            <p className="text-xs text-slate-400 capitalize">{doctor.category?.replace("_", " ")}</p>
          </div>
        </div>

        {/* Selection details */}
        {selectedDate && selectedTime && (
          <div className="space-y-2 rounded-xl bg-slate-50 p-3">
            <div className="flex items-center gap-2 text-xs text-slate-600">
              <Calendar className="h-3.5 w-3.5 text-primary shrink-0" />
              <span style={{ fontWeight: 600 }}>{selectedDate}</span>
              <span className="text-slate-400">at</span>
              <span style={{ fontWeight: 600 }}>{selectedTime}</span>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-600">
              <Clock className="h-3.5 w-3.5 text-primary shrink-0" />
              <span>{duration} min · <span className="capitalize">{mode}</span></span>
            </div>
          </div>
        )}

        {/* Fee breakdown — visible from review step */}
        {(step === "review" || step === "payment") && fee > 0 && (
          <div className="space-y-1.5 border-t border-slate-100 pt-3">
            <div className="flex justify-between text-xs text-slate-500">
              <span>Session fee ({duration} min)</span>
              <span style={{ fontWeight: 600 }}>₹{fee}</span>
            </div>
            {couponDiscount > 0 && (
              <div className="flex justify-between text-xs text-emerald-600">
                <span>Coupon ({couponCode})</span>
                <span style={{ fontWeight: 600 }}>-₹{couponDiscount}</span>
              </div>
            )}
            <div className="flex justify-between text-xs text-slate-400">
              <span>GST (18%)</span>
              <span>₹{tax}</span>
            </div>
            <div className="flex justify-between border-t border-slate-100 pt-1.5 text-sm text-slate-900">
              <span style={{ fontWeight: 700 }}>Total</span>
              <span style={{ fontWeight: 900 }}>₹{total}</span>
            </div>
          </div>
        )}

        {/* Trust signals */}
        <div className="rounded-xl border border-slate-100 bg-slate-50 p-3 space-y-1.5">
          {[
            "Secure payment via platform",
            "Cancel 24hrs before for full refund",
            "All sessions are confidential",
          ].map((t) => (
            <div key={t} className="flex items-center gap-1.5 text-[10px] text-slate-500">
              <CheckCircle2 className="h-3 w-3 text-emerald-400 shrink-0" /> {t}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Mobile Collapsible Summary ───────────────────────────────────────────────
function MobileSummary({
  selectedDate, selectedTime, duration, fee, tax, total, couponDiscount, step,
}: {
  selectedDate: string; selectedTime: string; duration: number;
  fee: number; tax: number; total: number; couponDiscount: number; step: Step;
}) {
  const [open, setOpen] = useState(false);
  if (!selectedDate || !selectedTime || step === "session" || step === "datetime" || step === "confirm") return null;

  return (
    <div className="lg:hidden mb-4 rounded-xl border border-slate-200 bg-white overflow-hidden">
      <button
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between px-4 py-3 text-left"
      >
        <div className="flex items-center gap-2">
          <Calendar className="h-3.5 w-3.5 text-primary" />
          <span className="text-xs text-slate-700" style={{ fontWeight: 600 }}>
            {selectedDate} · {selectedTime} · {duration}min
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-900" style={{ fontWeight: 800 }}>₹{total}</span>
          <span className="text-[10px] text-slate-400">{open ? "▲" : "▼"}</span>
        </div>
      </button>
      {open && (
        <div className="border-t border-slate-100 px-4 py-3 space-y-1.5">
          <div className="flex justify-between text-xs text-slate-500">
            <span>Session fee</span>
            <span style={{ fontWeight: 600 }}>₹{fee}</span>
          </div>
          {couponDiscount > 0 && (
            <div className="flex justify-between text-xs text-emerald-600">
              <span>Coupon discount</span>
              <span style={{ fontWeight: 600 }}>-₹{couponDiscount}</span>
            </div>
          )}
          <div className="flex justify-between text-xs text-slate-400">
            <span>GST (18%)</span>
            <span>₹{tax}</span>
          </div>
          <div className="flex justify-between border-t border-slate-100 pt-1.5 text-sm text-slate-900">
            <span style={{ fontWeight: 700 }}>Total</span>
            <span style={{ fontWeight: 900 }}>₹{total}</span>
          </div>
        </div>
      )}
    </div>
  );
}
// ─── Page Entry ───────────────────────────────────────────────────────────────
export default function BookSessionPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        </div>
      }
    >
      <BookSessionContent />
    </Suspense>
  );
}

// ─── Main Content ─────────────────────────────────────────────────────────────
function BookSessionContent() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const isFollowUp = searchParams.get("followUp") === "true";
  const priorReason = searchParams.get("reason") || "";

  // ── Doctor data ──
  const [doctor, setDoctor] = useState<Doctor | null>(null);

  // ── Step ──
  const [step, setStep] = useState<Step>("session");

  // ── Slot selection ──
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedTime, setSelectedTime] = useState("");
  const [availableSlots, setAvailableSlots] = useState<string[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slotConflict, setSlotConflict] = useState(false); // inline conflict error

  // ── Session details ──
  const [duration, setDuration] = useState(30);
  const [mode, setMode] = useState("video");
  const [language, setLanguage] = useState("English");
  const [reason, setReason] = useState(
    priorReason || (isFollowUp ? "Follow-up session — continuing from previous session" : "")
  );

  // ── Payment ──
  const [paymentMethod, setPaymentMethod] = useState("upi");
  const [couponCode, setCouponCode] = useState("");
  const [couponDiscount, setCouponDiscount] = useState(0);
  const [couponApplied, setCouponApplied] = useState(false);
  const [couponLoading, setCouponLoading] = useState(false);

  // ── Booking result ──
  const [booking, setBooking] = useState<BookingResult | null>(null);
  const [paidTotal, setPaidTotal] = useState(0);

  // ── UI state ──
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [countdown, setCountdown] = useState(5);

  const days = getNext7Days();

  // ── Derived fee values ──
  const fee = doctor ? doctor.sessionFees[getFeeKey(duration)] : 0;
  const tax = Math.round(Math.max(0, fee - couponDiscount) * 0.18);
  const total = Math.max(0, fee - couponDiscount) + tax;

  // ── Load doctor ──
  useEffect(() => {
    if (!id) return;
    api
      .get(`/doctors/${id}`)
      .then((res) => {
        const doc = res.data.data.doctor;
        setDoctor(doc);
        if (doc.sessionModes?.[0]) setMode(doc.sessionModes[0]);
        if (doc.languages?.[0]) setLanguage(doc.languages[0]);
      })
      .catch(() => router.push("/doctors"));
  }, [id, router]);

  // ── Load slots when date changes ──
  useEffect(() => {
    if (!selectedDate || !id) return;
    setSlotsLoading(true);
    setSelectedTime("");
    setSlotConflict(false);
    api
      .get(`/doctors/${id}/slots?date=${selectedDate}`)
      .then((res) => setAvailableSlots(res.data.data.slots || []))
      .catch(() => setAvailableSlots([]))
      .finally(() => setSlotsLoading(false));
  }, [selectedDate, id]);

  // ── Auto-redirect after confirmation ──
  useEffect(() => {
    if (step !== "confirm") return;
    if (countdown <= 0) { router.push("/bookings"); return; }
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [step, countdown, router]);

  // ── Step navigation helper — always clears error ──
  const goToStep = (s: Step) => { setError(""); setStep(s); };
  const applyCoupon = async () => {
    if (!couponCode.trim()) return;
    setCouponLoading(true);
    setError("");
    try {
      const res = await api.post("/coupons/validate", { code: couponCode, amount: fee, type: "booking" });
      setCouponDiscount(res.data.data.discount);
      setCouponApplied(true);
    } catch (e: any) {
      setError(e?.response?.data?.message || "Invalid coupon code.");
      setCouponDiscount(0);
      setCouponApplied(false);
    } finally {
      setCouponLoading(false);
    }
  };

  // ── Check slot still available before booking ──
  const checkSlot = async (): Promise<boolean> => {
    try {
      const res = await api.get(
        `/bookings/check-slot?doctorId=${id}&date=${selectedDate}&time=${selectedTime}`
      );
      return res.data.data.available;
    } catch {
      return true; // optimistic — let server reject if conflict
    }
  };

  // ── Create booking (details → payment step) ──
  const handleBook = async () => {
    setLoading(true);
    setError("");
    setSlotConflict(false);

    // Real-time slot conflict check before submitting
    const available = await checkSlot();
    if (!available) {
      setSlotConflict(true);
      setSelectedTime(""); // force re-selection
      setStep("slot");
      setLoading(false);
      return;
    }

    try {
      const res = await api.post("/bookings/create", {
        doctorId: id,
        date: selectedDate,
        time: selectedTime,
        duration,
        mode,
        language,
        reason,
      });
      setBooking(res.data.data.booking);
      setStep("payment");
    } catch (e: any) {
      // 409 = slot conflict from server
      if (e?.response?.status === 409) {
        setSlotConflict(true);
        setSelectedTime("");
        setStep("slot");
      } else {
        setError(e?.response?.data?.message || "Booking failed. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  // ── Process payment ──
  const handlePay = async () => {
    if (!booking) return;
    setLoading(true);
    setError("");
    try {
      const orderRes = await api.post("/payments/create-order", {
        bookingId: booking.id,
        couponCode: couponApplied ? couponCode : undefined,
      });
      const { orderId, amount, currency, keyId, isMock } = orderRes.data.data;

      if (isMock || !keyId || keyId === "mock_key") {
        await api.post("/payments/verify", { bookingId: booking.id, isMock: true, method: paymentMethod });
        if (couponApplied && couponCode.trim()) {
          await api.post("/coupons/apply", { code: couponCode }).catch(() => {});
        }
        setPaidTotal(total);
        try {
          sessionStorage.setItem(
            "mg_new_booking",
            JSON.stringify({ ...booking, _id: booking.id, status: "upcoming", paymentStatus: "paid", amount: total })
          );
        } catch { /* ignore */ }
        setStep("confirm");
        return;
      }

      // Real Razorpay checkout
      if (!(window as any).Razorpay) {
        await new Promise<void>((resolve, reject) => {
          const s = document.createElement("script");
          s.src = "https://checkout.razorpay.com/v1/checkout.js";
          s.onload = () => resolve();
          s.onerror = () => reject(new Error("Razorpay failed to load"));
          document.body.appendChild(s);
        });
      }

      const rzp = new (window as any).Razorpay({
        key: keyId,
        amount,
        currency,
        order_id: orderId,
        name: "MindGuard Care",
        description: `Therapy Session — ${booking.duration} min`,
        theme: { color: "#6c63ff" },
        handler: async (response: any) => {
          try {
            await api.post("/payments/verify", {
              bookingId: booking.id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            if (couponApplied && couponCode.trim()) {
              await api.post("/coupons/apply", { code: couponCode }).catch(() => {});
            }
            setPaidTotal(total);
            try {
              sessionStorage.setItem(
                "mg_new_booking",
                JSON.stringify({ ...booking, _id: booking.id, status: "upcoming", paymentStatus: "paid", amount: total })
              );
            } catch { /* ignore */ }
            setStep("confirm");
          } catch {
            setError("Payment verification failed. Please contact support.");
          }
        },
        modal: { ondismiss: () => setLoading(false) },
      });
      rzp.open();
    } catch (e: any) {
      setError(e?.response?.data?.message || "Payment failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };
  // ── Loading skeleton ──
  if (!doctor) {
    return (
      <AuthGuard>
        <main className="min-h-screen bg-slate-50/50">
          <Navbar />
          <PageContainer>
            <div className="py-16 flex justify-center">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
            </div>
          </PageContainer>
        </main>
      </AuthGuard>
    );
  }

  const stepIndex = ["session", "datetime", "details", "payment", "confirm"].indexOf(step);

  return (
    <AuthGuard>
      <main className="min-h-screen bg-slate-50/50 pb-16">
        <Navbar />
        <PageContainer>
          <div className="py-6">
            <Link
              href={`/doctors/${id}`}
              className="mb-5 inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-700"
              style={{ fontWeight: 500 }}
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back to profile
            </Link>

            <div className="mb-5">
              <h1 className="text-lg text-slate-900" style={{ fontWeight: 800 }}>Book a Session</h1>
              <p className="text-xs text-slate-500">with {doctor.name}</p>
            </div>

            {/* Stepper */}
            <div className="mb-6">
              <Stepper
                steps={STEP_LABELS}
                currentStep={stepIndex + 1}
                variant="numbered"
                data-testid="booking-progress"
              />
            </div>

            {/* Two-column layout: form + sidebar */}
            <div className="flex gap-6 items-start">
              {/* Main form column */}
              <div className="flex-1 min-w-0">

                {/* Mobile collapsible summary */}
                <MobileSummary
                  selectedDate={selectedDate}
                  selectedTime={selectedTime}
                  duration={duration}
                  fee={fee}
                  tax={tax}
                  total={total}
                  couponDiscount={couponDiscount}
                  step={step}
                />

                {/* ── STEP 1: Session Type ── */}
                {step === "session" && (
                  <div className="bg-white rounded-2xl border border-slate-200 p-8 shadow-sm" data-testid="booking-step-session">
                    <div className="mb-6">
                      <h2 className="text-2xl text-slate-900 mb-2" style={{ fontWeight: 800 }}>
                        Choose Your Session
                      </h2>
                      <p className="text-slate-600">Select the duration and mode that works best for you</p>
                    </div>

                    {/* Duration Selection - Enhanced Cards */}
                    <div className="mb-8">
                      <h3 className="text-lg text-slate-900 mb-4" style={{ fontWeight: 700 }}>Session Duration</h3>
                      <div className="grid gap-4 md:grid-cols-3">
                        {DURATIONS.map((d) => (
                          <button
                            key={d.value}
                            onClick={() => setDuration(d.value)}
                            className={`relative p-6 rounded-2xl border-2 text-left transition-all duration-300 hover:shadow-lg ${
                              duration === d.value
                                ? "border-primary bg-primary/5 shadow-lg scale-105"
                                : "border-slate-200 bg-white hover:border-slate-300"
                            }`}
                          >
                            {d.popular && (
                              <div className="absolute -top-3 left-4 px-3 py-1 bg-gradient-to-r from-primary to-purple-500 text-white text-xs rounded-full" style={{ fontWeight: 600 }}>
                                Most Popular
                              </div>
                            )}
                            <div className="flex items-center justify-between mb-3">
                              <Clock className={`h-6 w-6 ${duration === d.value ? "text-primary" : "text-slate-400"}`} />
                              <span className={`text-2xl ${duration === d.value ? "text-primary" : "text-slate-900"}`} style={{ fontWeight: 900 }}>
                                ₹{doctor.sessionFees[d.key]}
                              </span>
                            </div>
                            <h4 className={`text-lg mb-1 ${duration === d.value ? "text-primary" : "text-slate-900"}`} style={{ fontWeight: 700 }}>
                              {d.label}
                            </h4>
                            <p className="text-sm text-slate-500">{d.desc}</p>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Mode Selection - Enhanced Cards */}
                    <div className="mb-8">
                      <h3 className="text-lg text-slate-900 mb-4" style={{ fontWeight: 700 }}>Session Mode</h3>
                      <div className="grid gap-4 md:grid-cols-3">
                        {doctor.sessionModes.map((m) => {
                          const modeConfig = MODE_CONFIG[m as keyof typeof MODE_CONFIG];
                          if (!modeConfig) return null;
                          const IconComponent = modeConfig.icon;
                          return (
                            <button
                              key={m}
                              onClick={() => setMode(m)}
                              className={`p-6 rounded-2xl border-2 text-left transition-all duration-300 hover:shadow-lg ${
                                mode === m
                                  ? "border-primary bg-primary/5 shadow-lg scale-105"
                                  : "border-slate-200 bg-white hover:border-slate-300"
                              }`}
                            >
                              <div className="flex items-center gap-3 mb-3">
                                <div className={`p-3 rounded-xl ${mode === m ? "bg-primary text-white" : modeConfig.bg}`}>
                                  <IconComponent className={`h-6 w-6 ${mode === m ? "text-white" : modeConfig.color}`} />
                                </div>
                              </div>
                              <h4 className={`text-lg mb-1 ${mode === m ? "text-primary" : "text-slate-900"}`} style={{ fontWeight: 700 }}>
                                {modeConfig.label}
                              </h4>
                              <p className="text-sm text-slate-500">{modeConfig.desc}</p>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <Button
                      onClick={() => goToStep("datetime")}
                      className="w-full h-14 rounded-2xl text-lg gradient-brand border-0 shadow-brand hover:shadow-xl hover:scale-105 transition-all duration-300 gap-3"
                      style={{ fontWeight: 700 }}
                      data-testid="booking-session-continue"
                    >
                      Continue to Date & Time
                      <ArrowRight className="h-5 w-5" />
                    </Button>
                  </div>
                )}

                {/* ── STEP 2: Date & Time ── */}
                {step === "datetime" && (
                  <div className="bg-white rounded-2xl border border-slate-200 p-8 shadow-sm" data-testid="booking-step-datetime">
                    <div className="mb-6">
                      <h2 className="text-2xl text-slate-900 mb-2" style={{ fontWeight: 800 }}>
                        Pick Date & Time
                      </h2>
                      <p className="text-slate-600">Choose when you'd like to have your session</p>
                    </div>

                    {/* Session Summary */}
                    <div className="mb-6 p-4 bg-slate-50 rounded-2xl border border-slate-200">
                      <div className="flex items-center gap-3">
                        <Clock className="h-5 w-5 text-primary" />
                        <span className="text-sm text-slate-700" style={{ fontWeight: 600 }}>
                          {duration} minute {MODE_CONFIG[mode as keyof typeof MODE_CONFIG]?.label} session
                        </span>
                        <button 
                          onClick={() => setStep("session")} 
                          className="ml-auto text-xs text-primary hover:underline" 
                          style={{ fontWeight: 600 }}
                        >
                          Change
                        </button>
                      </div>
                    </div>

                    {/* Slot conflict inline error */}
                    {slotConflict && (
                      <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 px-6 py-4 flex items-start gap-3">
                        <AlertTriangle className="h-5 w-5 text-red-500 mt-0.5 flex-shrink-0" />
                        <div>
                          <p className="text-sm text-red-700 mb-1" style={{ fontWeight: 700 }}>Slot no longer available</p>
                          <p className="text-sm text-red-600">Someone just booked that slot. Please choose another time.</p>
                        </div>
                      </div>
                    )}

                    {/* Date picker - Enhanced */}
                    <div className="mb-6">
                      <h3 className="text-lg text-slate-900 mb-4" style={{ fontWeight: 700 }}>Select Date</h3>
                      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
                        {days.map((d) => (
                          <button
                            key={d.date}
                            onClick={() => { setSelectedDate(d.date); setSlotConflict(false); }}
                            className={`p-4 rounded-2xl border-2 text-center transition-all duration-300 hover:shadow-md ${
                              selectedDate === d.date
                                ? "border-primary bg-primary/5 text-primary shadow-lg scale-105"
                                : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                            }`}
                          >
                            <p className="text-sm mb-1" style={{ fontWeight: selectedDate === d.date ? 700 : 500 }}>
                              {d.label}
                            </p>
                            <p className="text-xs text-slate-500">
                              {new Date(d.date).toLocaleDateString('en-IN', { day: 'numeric' })}
                            </p>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Time slots - Enhanced */}
                    {selectedDate && (
                      <div className="mb-8">
                        <h3 className="text-lg text-slate-900 mb-4" style={{ fontWeight: 700 }}>Available Times</h3>
                        {slotsLoading ? (
                          <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-3">
                            {[1, 2, 3, 4, 5, 6].map((i) => (
                              <div key={i} className="h-12 bg-slate-200 rounded-xl animate-pulse" />
                            ))}
                          </div>
                        ) : availableSlots.length === 0 ? (
                          <div className="text-center py-8">
                            <Calendar className="h-12 w-12 text-slate-300 mx-auto mb-3" />
                            <p className="text-slate-500">No slots available for this date</p>
                            <p className="text-sm text-slate-400">Please choose another day</p>
                          </div>
                        ) : (
                          <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-3">
                            {availableSlots.map((slot) => (
                              <button
                                key={slot}
                                onClick={() => { setSelectedTime(slot); setSlotConflict(false); }}
                                className={`p-3 rounded-xl border-2 text-center transition-all duration-300 hover:shadow-md ${
                                  selectedTime === slot
                                    ? "border-primary bg-primary/5 text-primary shadow-lg scale-105"
                                    : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                                }`}
                                style={{ fontWeight: selectedTime === slot ? 700 : 500 }}
                              >
                                {slot}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    <div className="flex gap-4">
                      <Button
                        variant="outline"
                        onClick={() => goToStep("session")}
                        className="h-12 flex-1 rounded-xl text-sm border-slate-200"
                        style={{ fontWeight: 600 }}
                      >
                        Back
                      </Button>
                      <Button
                        onClick={() => goToStep("details")}
                        disabled={!selectedDate || !selectedTime}
                        className="h-12 flex-2 rounded-xl text-sm gradient-brand border-0 shadow-brand hover:opacity-90 gap-2"
                        style={{ fontWeight: 700 }}
                        data-testid="booking-datetime-continue"
                      >
                        Continue to Details <ArrowRight className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                )}

                {/* ── STEP 3: Details ── */}
                {step === "details" && (
                  <div className="bg-white rounded-2xl border border-slate-200 p-8 shadow-sm" data-testid="booking-step-details">
                    <div className="mb-6">
                      <h2 className="text-2xl text-slate-900 mb-2" style={{ fontWeight: 800 }}>
                        Session Details
                      </h2>
                      <p className="text-slate-600">Tell us more about what you'd like to discuss</p>
                    </div>

                    {/* Selection recap - Enhanced */}
                    <div className="mb-8 p-6 bg-gradient-to-r from-slate-50 to-slate-100/50 rounded-2xl border border-slate-200">
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="text-lg text-slate-900" style={{ fontWeight: 700 }}>Your Booking</h3>
                        <button
                          onClick={() => setStep("datetime")}
                          className="flex items-center gap-1 text-sm text-primary hover:underline"
                          style={{ fontWeight: 600 }}
                        >
                          <Edit2 className="h-4 w-4" /> Edit
                        </button>
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div className="flex items-center gap-3">
                          <Calendar className="h-5 w-5 text-primary" />
                          <div>
                            <p className="text-sm text-slate-900" style={{ fontWeight: 600 }}>
                              {new Date(selectedDate).toLocaleDateString('en-IN', { 
                                weekday: 'long', month: 'long', day: 'numeric' 
                              })}
                            </p>
                            <p className="text-xs text-slate-500">at {selectedTime}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <Clock className="h-5 w-5 text-primary" />
                          <div>
                            <p className="text-sm text-slate-900" style={{ fontWeight: 600 }}>
                              {duration} minutes
                            </p>
                            <p className="text-xs text-slate-500 capitalize">{mode} session</p>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Language Selection - Enhanced */}
                    <div className="mb-6">
                      <label className="block text-lg text-slate-900 mb-3" style={{ fontWeight: 700 }}>
                        Preferred Language
                      </label>
                      <select
                        value={language}
                        onChange={(e) => setLanguage(e.target.value)}
                        className="w-full h-12 rounded-xl border-2 border-slate-200 bg-white px-4 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all"
                        style={{ fontWeight: 600 }}
                      >
                        {doctor.languages.map((l) => (
                          <option key={l} value={l}>{l}</option>
                        ))}
                      </select>
                    </div>

                    {/* Reason - Enhanced */}
                    <div className="mb-8">
                      <label className="block text-lg text-slate-900 mb-3" style={{ fontWeight: 700 }}>
                        What would you like to discuss?{" "}
                        <span className="text-slate-400 text-sm font-normal">(optional)</span>
                      </label>
                      <textarea
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        rows={4}
                        maxLength={500}
                        placeholder="Briefly describe what you'd like to discuss in this session. This helps your therapist prepare and provide better support."
                        className="w-full rounded-xl border-2 border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 resize-none transition-all"
                      />
                      <div className="flex justify-between items-center mt-2">
                        <p className="text-xs text-slate-500">
                          This information is confidential and only shared with your therapist
                        </p>
                        <p className="text-xs text-slate-400">{reason.length}/500</p>
                      </div>
                    </div>

                    <div className="flex gap-4">
                      <Button
                        variant="outline"
                        onClick={() => goToStep("datetime")}
                        className="h-12 flex-1 rounded-xl text-sm border-slate-200"
                        style={{ fontWeight: 600 }}
                      >
                        Back
                      </Button>
                      <Button
                        onClick={handleBook}
                        disabled={loading}
                        className="h-12 flex-2 rounded-xl text-sm gradient-brand border-0 shadow-brand hover:opacity-90 gap-2"
                        style={{ fontWeight: 700 }}
                        data-testid="booking-details-continue"
                      >
                        {loading ? "Creating Booking..." : "Continue to Payment"}
                        <ArrowRight className="h-4 w-4" />
                      </Button>
                    </div>

                    {error && (
                      <div className="mt-4 p-4 rounded-xl border border-red-200 bg-red-50 text-sm text-red-600">
                        {error}
                      </div>
                    )}
                  </div>
                )}                {/* ── STEP 4: Payment ── */}
                {step === "payment" && booking && (
                  <div className="bg-white rounded-2xl border border-slate-200 p-8 shadow-sm" data-testid="booking-step-payment">
                    <div className="mb-6">
                      <h2 className="text-2xl text-slate-900 mb-2" style={{ fontWeight: 800 }}>
                        Secure Payment
                      </h2>
                      <p className="text-slate-600">Complete your booking with secure payment</p>
                    </div>

                    {/* Order summary - Enhanced */}
                    <div className="mb-8 p-6 bg-gradient-to-r from-slate-50 to-slate-100/50 rounded-2xl border border-slate-200">
                      <h3 className="text-lg text-slate-900 mb-4" style={{ fontWeight: 700 }}>Order Summary</h3>
                      <div className="space-y-3">
                        <div className="flex justify-between text-sm">
                          <span className="text-slate-600">Session fee ({duration} min)</span>
                          <span className="text-slate-900" style={{ fontWeight: 600 }}>₹{fee}</span>
                        </div>
                        {couponDiscount > 0 && (
                          <div className="flex justify-between text-sm text-emerald-600">
                            <span>Discount ({couponCode})</span>
                            <span style={{ fontWeight: 600 }}>-₹{couponDiscount}</span>
                          </div>
                        )}
                        <div className="flex justify-between text-sm">
                          <span className="text-slate-600">Platform fee (18% GST)</span>
                          <span className="text-slate-900" style={{ fontWeight: 600 }}>₹{tax}</span>
                        </div>
                        <div className="flex justify-between pt-3 border-t border-slate-200 text-lg">
                          <span className="text-slate-900" style={{ fontWeight: 700 }}>Total</span>
                          <span className="text-slate-900" style={{ fontWeight: 900 }}>₹{total}</span>
                        </div>
                      </div>
                    </div>

                    {/* Coupon - Enhanced */}
                    <div className="mb-8">
                      <h3 className="text-lg text-slate-900 mb-3" style={{ fontWeight: 700 }}>Have a coupon?</h3>
                      <div className="flex gap-3">
                        <input
                          value={couponCode}
                          onChange={(e) => {
                            setCouponCode(e.target.value.toUpperCase());
                            setCouponApplied(false);
                            setCouponDiscount(0);
                          }}
                          placeholder="Enter coupon code"
                          className="flex-1 h-12 rounded-xl border-2 border-slate-200 bg-white px-4 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 uppercase transition-all"
                          style={{ fontWeight: 600 }}
                        />
                        <button
                          onClick={applyCoupon}
                          disabled={couponLoading || !couponCode.trim()}
                          className="h-12 rounded-xl border-2 border-slate-200 bg-white px-6 text-sm text-slate-600 hover:bg-slate-50 disabled:opacity-40 transition-all"
                          style={{ fontWeight: 600 }}
                        >
                          {couponLoading ? "..." : couponApplied ? "✓ Applied" : "Apply"}
                        </button>
                      </div>
                      {couponApplied && (
                        <p className="mt-2 text-sm text-emerald-600 flex items-center gap-2" style={{ fontWeight: 600 }}>
                          <CheckCircle2 className="h-4 w-4" />
                          Saving ₹{couponDiscount}
                        </p>
                      )}
                    </div>

                    {/* Payment methods - Enhanced */}
                    <div className="mb-8">
                      <h3 className="text-lg text-slate-900 mb-4" style={{ fontWeight: 700 }}>Payment Method</h3>
                      <div className="space-y-3">
                        {PAYMENT_METHODS.map((pm) => (
                          <button
                            key={pm.id}
                            onClick={() => setPaymentMethod(pm.id)}
                            className={`w-full flex items-center gap-4 rounded-2xl border-2 p-4 text-left transition-all duration-300 hover:shadow-md ${
                              paymentMethod === pm.id
                                ? "border-primary bg-primary/5 shadow-lg"
                                : "border-slate-200 bg-white hover:border-slate-300"
                            }`}
                          >
                            <span className="text-2xl">{pm.icon}</span>
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-1">
                                <p className="text-sm text-slate-900" style={{ fontWeight: paymentMethod === pm.id ? 700 : 600 }}>
                                  {pm.label}
                                </p>
                                {pm.popular && (
                                  <span className="px-2 py-0.5 bg-primary text-white text-xs rounded-full" style={{ fontWeight: 600 }}>
                                    Popular
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-slate-500">{pm.desc}</p>
                              {pm.id === "upi" && pm.apps && (
                                <div className="mt-2 flex gap-2">
                                  {pm.apps.map((app) => (
                                    <span
                                      key={app}
                                      className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs text-slate-600"
                                      style={{ fontWeight: 600 }}
                                    >
                                      {app}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>
                            {paymentMethod === pm.id && (
                              <CheckCircle2 className="h-5 w-5 text-primary flex-shrink-0" />
                            )}
                          </button>
                        ))}
                      </div>
                      <p className="mt-3 text-xs text-slate-500 flex items-center gap-2">
                        <Shield className="h-4 w-4" />
                        Payments are processed securely. Doctor does not receive your payment details.
                      </p>
                    </div>

                    {/* Demo notice */}
                    <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 p-4 flex items-center gap-3">
                      <Info className="h-5 w-5 text-amber-600 flex-shrink-0" />
                      <p className="text-sm text-amber-700">Demo mode — no real money will be charged.</p>
                    </div>

                    {error && (
                      <div className="mb-6 p-4 rounded-xl border border-red-200 bg-red-50 text-sm text-red-600">
                        {error}
                      </div>
                    )}

                    <div className="flex gap-4">
                      <Button
                        variant="outline"
                        onClick={() => goToStep("details")}
                        className="h-12 rounded-xl px-6 text-sm border-slate-200"
                        style={{ fontWeight: 600 }}
                      >
                        Back
                      </Button>
                      <Button
                        onClick={handlePay}
                        disabled={loading}
                        className="h-12 flex-1 rounded-xl text-lg gradient-brand border-0 shadow-brand hover:shadow-xl hover:scale-105 transition-all duration-300 gap-3"
                        style={{ fontWeight: 700 }}
                        data-testid="booking-pay-btn"
                      >
                        <CreditCard className="h-5 w-5" />
                        {loading ? "Processing..." : `Pay ₹${total}`}
                      </Button>
                    </div>
                  </div>
                )}

                {/* ── STEP 5: Confirmation ── */}
                {step === "confirm" && booking && (
                  <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center shadow-sm" data-testid="booking-step-confirm">
                    {/* Success Animation */}
                    <div className="mb-6">
                      <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-r from-emerald-400 to-green-500 shadow-lg">
                        <CheckCircle2 className="h-10 w-10 text-white" />
                      </div>
                      <div className="mb-2">
                        <h2 className="text-3xl text-slate-900 mb-2" style={{ fontWeight: 900 }}>
                          🎉 Session Booked!
                        </h2>
                        <p className="text-lg text-slate-600">
                          Your session with Dr. {booking.doctor.name} is confirmed
                        </p>
                      </div>
                    </div>

                    {/* Booking Details - Enhanced */}
                    <div className="mb-8 p-6 bg-gradient-to-r from-slate-50 to-slate-100/50 rounded-2xl border border-slate-200 text-left">
                      <h3 className="text-lg text-slate-900 mb-4 text-center" style={{ fontWeight: 700 }}>Booking Details</h3>
                      <div className="grid gap-3 sm:grid-cols-2">
                        {[
                          { label: "Date & Time", value: `${booking.date} at ${booking.time}`, icon: Calendar },
                          { label: "Duration", value: `${booking.duration} minutes`, icon: Clock },
                          { label: "Mode", value: booking.mode, icon: Video },
                          { label: "Invoice ID", value: booking.invoiceId, icon: BookOpen },
                        ].map((row) => {
                          const IconComponent = row.icon;
                          return (
                            <div key={row.label} className="flex items-center gap-3">
                              <IconComponent className="h-5 w-5 text-primary flex-shrink-0" />
                              <div>
                                <p className="text-xs text-slate-500">{row.label}</p>
                                <p className="text-sm text-slate-900 capitalize" style={{ fontWeight: 600 }}>
                                  {row.value}
                                </p>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                      <div className="mt-4 pt-4 border-t border-slate-200 text-center">
                        <p className="text-sm text-slate-600">Amount Paid</p>
                        <p className="text-2xl text-emerald-600" style={{ fontWeight: 900 }}>
                          ₹{paidTotal || booking.amount}
                        </p>
                      </div>
                    </div>

                    {/* Action Buttons - Enhanced */}
                    <div className="space-y-4">
                      <a
                        href={`https://calendar.google.com/calendar/render?action=TEMPLATE&text=Therapy+Session+with+${encodeURIComponent(booking.doctor.name)}&dates=${booking.date.replace(/-/g, "")}T${booking.time.replace(":", "")}00/${calendarEndTime(booking.date, booking.time, booking.duration)}&details=MindGuard+Care+Session`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block"
                      >
                        <Button
                          variant="outline"
                          className="w-full h-12 rounded-xl text-sm border-slate-200 gap-3 hover:shadow-md transition-all"
                          style={{ fontWeight: 600 }}
                        >
                          <Calendar className="h-5 w-5" /> Add to Google Calendar
                        </Button>
                      </a>

                      <Link href="/bookings" data-testid="view-sessions-link" className="block">
                        <Button
                          className="w-full h-12 rounded-xl text-lg gradient-brand border-0 shadow-brand hover:shadow-xl hover:scale-105 transition-all duration-300 gap-3"
                          style={{ fontWeight: 700 }}
                        >
                          View My Sessions
                        </Button>
                      </Link>

                      <Button
                        variant="outline"
                        onClick={() => router.push("/dashboard")}
                        className="w-full h-12 rounded-xl text-sm border-slate-200"
                        style={{ fontWeight: 600 }}
                      >
                        Go to Dashboard
                      </Button>
                    </div>

                    <p className="mt-6 text-sm text-slate-400">
                      Redirecting to your sessions in {countdown}s…
                    </p>
                  </div>
                )}

              </div>{/* end main form column */}

              {/* Desktop persistent summary sidebar */}
              <div className="hidden lg:block w-80">
                <BookingSummaryPanel
                  doctor={doctor}
                  selectedDate={selectedDate}
                  selectedTime={selectedTime}
                  duration={duration}
                  mode={mode}
                  fee={fee}
                  tax={tax}
                  total={total}
                  couponDiscount={couponDiscount}
                  couponCode={couponCode}
                  step={step}
                  onEdit={(editStep) => setStep(editStep)}
                />
              </div>

            </div>{/* end two-column layout */}
          </div>
        </PageContainer>
      </main>
    </AuthGuard>
  );
}

