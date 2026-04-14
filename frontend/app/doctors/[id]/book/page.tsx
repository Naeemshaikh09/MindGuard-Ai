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
  if (!selectedDate || !selectedTime || step === "slot" || step === "confirm") return null;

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
  const [step, setStep] = useState<Step>("slot");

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

  const stepIndex = ["slot", "details", "review", "payment", "confirm"].indexOf(step);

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

                {/* ── STEP 1: Slot ── */}
                {step === "slot" && (
                  <div className="card p-6 space-y-5" data-testid="booking-step-slot">
                    <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>Choose Date & Time</p>

                    {/* Slot conflict inline error */}
                    {slotConflict && (
                      <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 flex items-start gap-2">
                        <span className="text-red-500 mt-0.5">⚠️</span>
                        <div>
                          <p className="text-xs text-red-700" style={{ fontWeight: 700 }}>Slot no longer available</p>
                          <p className="text-xs text-red-600">Someone just booked that slot. Please choose another time.</p>
                        </div>
                      </div>
                    )}

                    {/* Date picker */}
                    <div>
                      <p className="mb-2 text-[10px] text-slate-400 uppercase tracking-wider" style={{ fontWeight: 600 }}>
                        Select Date
                      </p>
                      <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
                        {days.map((d) => (
                          <button
                            key={d.date}
                            onClick={() => { setSelectedDate(d.date); setSlotConflict(false); }}
                            className={`rounded-xl border p-2 text-center transition-all ${
                              selectedDate === d.date
                                ? "border-primary bg-primary/5 text-primary"
                                : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                            }`}
                          >
                            <p className="text-[10px]" style={{ fontWeight: selectedDate === d.date ? 700 : 500 }}>
                              {d.label}
                            </p>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Time slots */}
                    {selectedDate && (
                      <div>
                        <p className="mb-2 text-[10px] text-slate-400 uppercase tracking-wider" style={{ fontWeight: 600 }}>
                          Available Slots
                        </p>
                        {slotsLoading ? (
                          <div className="flex gap-2">
                            {[1, 2, 3, 4].map((i) => (
                              <div key={i} className="h-9 w-20 skeleton rounded-xl" />
                            ))}
                          </div>
                        ) : availableSlots.length === 0 ? (
                          <p className="text-xs text-slate-400">
                            No slots available for this date. Please choose another day.
                          </p>
                        ) : (
                          <div className="flex flex-wrap gap-2">
                            {availableSlots.map((slot) => (
                              <button
                                key={slot}
                                onClick={() => { setSelectedTime(slot); setSlotConflict(false); }}
                                className={`rounded-xl border px-4 py-2 text-xs transition-all ${
                                  selectedTime === slot
                                    ? "border-primary bg-primary/5 text-primary"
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

                    {/* Duration */}
                    <div>
                      <p className="mb-2 text-[10px] text-slate-400 uppercase tracking-wider" style={{ fontWeight: 600 }}>
                        Duration
                      </p>
                      <div className="flex gap-2">
                        {DURATIONS.map((d) => (
                          <button
                            key={d.value}
                            onClick={() => setDuration(d.value)}
                            className={`flex-1 rounded-xl border py-2.5 text-center transition-all ${
                              duration === d.value
                                ? "border-primary bg-primary/5"
                                : "border-slate-200 bg-white hover:border-slate-300"
                            }`}
                          >
                            <p className="text-xs" style={{ fontWeight: duration === d.value ? 700 : 500 }}>
                              {d.label}
                            </p>
                            <p
                              className={`text-xs ${duration === d.value ? "text-primary" : "text-slate-400"}`}
                              style={{ fontWeight: 700 }}
                            >
                              ₹{doctor.sessionFees[d.key]}
                            </p>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Mode */}
                    <div>
                      <p className="mb-2 text-[10px] text-slate-400 uppercase tracking-wider" style={{ fontWeight: 600 }}>
                        Session Mode
                      </p>
                      <div className="flex gap-2">
                        {doctor.sessionModes.map((m) => (
                          <button
                            key={m}
                            onClick={() => setMode(m)}
                            className={`flex items-center gap-1.5 rounded-xl border px-4 py-2 text-xs capitalize transition-all ${
                              mode === m
                                ? "border-primary bg-primary/5 text-primary"
                                : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                            }`}
                            style={{ fontWeight: mode === m ? 700 : 500 }}
                          >
                            {MODE_ICON[m]} {m}
                          </button>
                        ))}
                      </div>
                    </div>

                    <Button
                      onClick={() => goToStep("details")}
                      disabled={!selectedDate || !selectedTime}
                      className="w-full h-10 rounded-xl text-sm gradient-brand border-0 shadow-brand hover:opacity-90 gap-2"
                      style={{ fontWeight: 700 }}
                      data-testid="booking-slot-continue"
                    >
                      Continue <ArrowRight className="h-4 w-4" />
                    </Button>
                  </div>
                )}

                {/* ── STEP 2: Details ── */}
                {step === "details" && (
                  <div className="card p-6 space-y-5" data-testid="booking-step-details">
                    <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>Session Details</p>

                    {/* Selection recap */}
                    <div className="rounded-xl bg-slate-50 border border-slate-100 p-4 space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-xs text-slate-600">
                          <Calendar className="h-3.5 w-3.5 text-primary" />
                          <span style={{ fontWeight: 600 }}>{selectedDate}</span>
                          <span className="text-slate-400">at</span>
                          <span style={{ fontWeight: 600 }}>{selectedTime}</span>
                        </div>
                        <button
                          onClick={() => setStep("slot")}
                          className="flex items-center gap-1 text-[10px] text-primary hover:underline"                          style={{ fontWeight: 600 }}
                        >
                          <Edit2 className="h-3 w-3" /> Edit
                        </button>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-slate-600">
                        <Clock className="h-3.5 w-3.5 text-primary" />
                        <span>{duration} minutes · <span className="capitalize">{mode}</span></span>
                      </div>
                    </div>

                    {/* Language */}
                    <div>
                      <label className="mb-1.5 block text-xs text-slate-700" style={{ fontWeight: 600 }}>
                        Preferred Language
                      </label>
                      <select
                        value={language}
                        onChange={(e) => setLanguage(e.target.value)}
                        className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:border-primary focus:bg-white"
                      >
                        {doctor.languages.map((l) => (
                          <option key={l} value={l}>{l}</option>
                        ))}
                      </select>
                    </div>

                    {/* Reason */}
                    <div>
                      <label className="mb-1.5 block text-xs text-slate-700" style={{ fontWeight: 600 }}>
                        Reason for consultation{" "}
                        <span className="text-slate-400 font-normal">(optional)</span>
                      </label>
                      <textarea
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        rows={3}
                        maxLength={500}
                        placeholder="Briefly describe what you'd like to discuss..."
                        className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-primary focus:bg-white resize-none"
                      />
                      <p className="mt-1 text-[10px] text-slate-400 text-right">{reason.length}/500</p>
                    </div>

                    <div className="flex gap-3">
                      <Button
                        variant="outline"
                        onClick={() => goToStep("slot")}
                        className="h-10 flex-1 rounded-xl text-xs border-slate-200"
                        style={{ fontWeight: 600 }}
                      >
                        Back
                      </Button>
                      <Button
                        onClick={() => goToStep("review")}
                        className="h-10 flex-1 rounded-xl text-xs gradient-brand border-0 shadow-brand hover:opacity-90 gap-1"
                        style={{ fontWeight: 700 }}
                        data-testid="booking-details-continue"
                      >
                        Review Booking <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                )}                {/* ── STEP 3: Review ── */}
                {step === "review" && (
                  <div className="card p-6 space-y-5" data-testid="booking-step-review">
                    <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>Review Your Booking</p>

                    {/* Full summary */}
                    <div className="rounded-xl border border-slate-100 bg-slate-50 divide-y divide-slate-100">
                      {[
                        { label: "Therapist", value: doctor.name },
                        { label: "Date", value: selectedDate },
                        { label: "Time", value: selectedTime },
                        { label: "Duration", value: `${duration} minutes` },
                        { label: "Mode", value: mode },
                        { label: "Language", value: language },
                        ...(reason ? [{ label: "Reason", value: reason }] : []),
                      ].map((row) => (
                        <div key={row.label} className="flex justify-between px-4 py-2.5 text-xs">
                          <span className="text-slate-500">{row.label}</span>
                          <span className="text-slate-900 capitalize text-right max-w-[60%]" style={{ fontWeight: 600 }}>
                            {row.value}
                          </span>
                        </div>
                      ))}
                    </div>

                    {/* Fee breakdown */}
                    <div className="rounded-xl border border-slate-100 bg-white p-4 space-y-2">
                      <p className="text-[10px] text-slate-400 uppercase tracking-wider mb-2" style={{ fontWeight: 600 }}>
                        Fee Breakdown
                      </p>
                      <div className="flex justify-between text-xs text-slate-600">
                        <span>Session fee ({duration} min)</span>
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
                      <div className="flex justify-between border-t border-slate-100 pt-2 text-sm text-slate-900">
                        <span style={{ fontWeight: 700 }}>Total</span>
                        <span style={{ fontWeight: 900 }}>₹{total}</span>
                      </div>
                    </div>

                    <p className="text-[10px] text-slate-400 text-center">
                      By proceeding you agree to our cancellation policy — full refund if cancelled 24+ hours before session.
                    </p>

                    <div className="flex gap-3">
                      <Button
                        variant="outline"
                        onClick={() => goToStep("details")}
                        className="h-10 flex-1 rounded-xl text-xs border-slate-200"
                        style={{ fontWeight: 600 }}
                      >
                        Back
                      </Button>
                      <Button
                        onClick={handleBook}
                        disabled={loading}
                        className="h-10 flex-1 rounded-xl text-xs gradient-brand border-0 shadow-brand hover:opacity-90"
                        style={{ fontWeight: 700 }}
                        data-testid="booking-confirm-btn"
                      >
                        {loading ? "Confirming..." : "Confirm & Pay →"}
                      </Button>
                    </div>

                    {error && (
                      <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-600">
                        {error}
                      </p>
                    )}
                  </div>
                )}

                {/* ── STEP 4: Payment ── */}
                {step === "payment" && booking && (
                  <div className="card p-6 space-y-5" data-testid="booking-step-payment">
                    <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>Payment</p>

                    {/* Order summary */}
                    <div className="rounded-xl bg-slate-50 border border-slate-100 p-4 space-y-2">
                      <div className="flex justify-between text-xs text-slate-600">
                        <span>Session fee ({duration} min)</span>
                        <span style={{ fontWeight: 600 }}>₹{fee}</span>
                      </div>
                      {couponDiscount > 0 && (
                        <div className="flex justify-between text-xs text-emerald-600">
                          <span>Coupon discount ({couponCode})</span>
                          <span style={{ fontWeight: 600 }}>-₹{couponDiscount}</span>
                        </div>
                      )}
                      <div className="flex justify-between text-xs text-slate-400">
                        <span>GST (18%)</span>
                        <span>₹{tax}</span>
                      </div>
                      <div className="flex justify-between border-t border-slate-200 pt-2 text-sm text-slate-900">
                        <span style={{ fontWeight: 700 }}>Total</span>
                        <span style={{ fontWeight: 900 }}>₹{total}</span>
                      </div>
                    </div>

                    {/* Coupon */}
                    <div>
                      <p className="mb-2 text-[10px] text-slate-400 uppercase tracking-wider" style={{ fontWeight: 600 }}>
                        Have a coupon?
                      </p>
                      <div className="flex gap-2">
                        <input
                          value={couponCode}
                          onChange={(e) => {
                            setCouponCode(e.target.value.toUpperCase());
                            setCouponApplied(false);
                            setCouponDiscount(0);
                          }}
                          placeholder="Enter coupon code"
                          className="flex-1 h-9 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:border-primary uppercase"
                        />
                        <button
                          onClick={applyCoupon}
                          disabled={couponLoading || !couponCode.trim()}
                          className="h-9 rounded-lg border border-slate-200 bg-white px-4 text-xs text-slate-600 hover:bg-slate-50 disabled:opacity-40 transition-colors"
                          style={{ fontWeight: 600 }}
                        >
                          {couponLoading ? "..." : couponApplied ? "✓ Applied" : "Apply"}
                        </button>
                      </div>
                      {couponApplied && (
                        <p className="mt-1 text-xs text-emerald-600" style={{ fontWeight: 600 }}>
                          ✓ Saving ₹{couponDiscount}
                        </p>
                      )}
                    </div>

                    {/* Payment methods */}
                    <div>
                      <p className="mb-2 text-[10px] text-slate-400 uppercase tracking-wider" style={{ fontWeight: 600 }}>
                        Payment Method
                      </p>
                      <div className="space-y-2">
                        {PAYMENT_METHODS.map((pm) => (
                          <button
                            key={pm.id}
                            onClick={() => setPaymentMethod(pm.id)}
                            className={`w-full flex items-center gap-3 rounded-xl border p-3 text-left transition-all ${
                              paymentMethod === pm.id
                                ? "border-primary bg-primary/5"
                                : "border-slate-200 bg-white hover:border-slate-300"
                            }`}
                          >
                            <span className="text-xl">{pm.icon}</span>
                            <div className="flex-1">
                              <p className="text-xs text-slate-900" style={{ fontWeight: paymentMethod === pm.id ? 700 : 600 }}>
                                {pm.label}
                              </p>
                              <p className="text-[10px] text-slate-400">{pm.desc}</p>
                              {pm.id === "upi" && pm.apps && (
                                <div className="mt-1.5 flex gap-1.5">
                                  {pm.apps.map((app) => (
                                    <span
                                      key={app}
                                      className="rounded-md border border-slate-200 bg-white px-1.5 py-0.5 text-[9px] text-slate-500"
                                      style={{ fontWeight: 600 }}
                                    >
                                      {app}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>
                            {paymentMethod === pm.id && (
                              <CheckCircle2 className="ml-auto h-4 w-4 text-primary shrink-0" />
                            )}
                          </button>
                        ))}
                      </div>
                      <p className="mt-2 text-[10px] text-slate-400">
                        Payments are processed securely. Doctor does not receive your payment details.
                      </p>
                    </div>

                    <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
                      <p className="text-xs text-amber-700">Demo mode — no real money will be charged.</p>
                    </div>

                    {error && (
                      <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-600">
                        {error}
                      </p>
                    )}

                    <div className="flex gap-3">
                      <Button
                        variant="outline"
                        onClick={() => goToStep("review")}
                        className="h-10 rounded-xl px-5 text-xs border-slate-200"
                        style={{ fontWeight: 600 }}
                      >
                        Back
                      </Button>
                      <Button
                        onClick={handlePay}
                        disabled={loading}
                        className="h-10 flex-1 rounded-xl text-sm gradient-brand border-0 shadow-brand hover:opacity-90 gap-2"
                        style={{ fontWeight: 700 }}
                        data-testid="booking-pay-btn"
                      >
                        <CreditCard className="h-4 w-4" />
                        {loading ? "Processing..." : `Pay ₹${total}`}
                      </Button>
                    </div>
                  </div>
                )}

                {/* ── STEP 5: Confirmation ── */}
                {step === "confirm" && booking && (
                  <div className="card p-8 text-center" data-testid="booking-step-confirm">
                    <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50">
                      <CheckCircle2 className="h-8 w-8 text-emerald-500" />
                    </div>
                    <h2 className="mb-1 text-xl text-slate-900" style={{ fontWeight: 800 }}>Session Booked!</h2>
                    <p className="mb-6 text-sm text-slate-500">
                      Your session with {booking.doctor.name} is confirmed.
                    </p>

                    <div className="mb-6 rounded-xl bg-slate-50 border border-slate-100 p-4 text-left space-y-2">
                      {[
                        { label: "Date & Time", value: `${booking.date} at ${booking.time}` },
                        { label: "Duration",    value: `${booking.duration} minutes` },
                        { label: "Mode",        value: booking.mode },
                        { label: "Invoice ID",  value: booking.invoiceId },
                        { label: "Amount Paid", value: `₹${paidTotal || booking.amount}`, highlight: true },
                      ].map((row) => (
                        <div key={row.label} className="flex justify-between text-xs">
                          <span className="text-slate-500">{row.label}</span>
                          <span
                            className={`capitalize ${row.highlight ? "text-emerald-600" : "text-slate-900"}`}
                            style={{ fontWeight: row.highlight ? 700 : 600 }}
                          >
                            {row.value}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="flex flex-col gap-3">
                      <a
                        href={`https://calendar.google.com/calendar/render?action=TEMPLATE&text=Therapy+Session+with+${encodeURIComponent(booking.doctor.name)}&dates=${booking.date.replace(/-/g, "")}T${booking.time.replace(":", "")}00/${calendarEndTime(booking.date, booking.time, booking.duration)}&details=MindGuard+Care+Session`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <Button
                          variant="outline"
                          className="w-full h-10 rounded-xl text-sm border-slate-200 gap-2"
                          style={{ fontWeight: 600 }}
                        >
                          <Calendar className="h-4 w-4" /> Add to Google Calendar
                        </Button>
                      </a>

                      <Link href="/bookings" data-testid="view-sessions-link">
                        <Button
                          className="w-full h-10 rounded-xl text-sm gradient-brand border-0 shadow-brand hover:opacity-90"
                          style={{ fontWeight: 700 }}
                        >
                          View My Sessions
                        </Button>
                      </Link>

                      <Button
                        variant="outline"
                        onClick={() => router.push("/dashboard")}
                        className="w-full h-10 rounded-xl text-sm border-slate-200"
                        style={{ fontWeight: 600 }}
                      >
                        Go to Dashboard
                      </Button>
                    </div>

                    <p className="mt-4 text-[10px] text-slate-400">
                      Redirecting to your sessions in {countdown}s…
                    </p>
                  </div>
                )}

              </div>{/* end main form column */}

              {/* Desktop persistent summary sidebar */}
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
              />

            </div>{/* end two-column layout */}
          </div>
        </PageContainer>
      </main>
    </AuthGuard>
  );
}

