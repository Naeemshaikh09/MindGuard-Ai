"use client";

import { useEffect, useState, Suspense } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import Navbar from "@/components/layout/Navbar";
import PageContainer from "@/components/layout/PageContainer";
import AuthGuard from "@/components/auth/AuthGuard";
import { Button } from "@/components/ui/button";
import api from "@/lib/api";
import Link from "next/link";
import { ArrowLeft, ArrowRight, CheckCircle2, Calendar, Clock, Video, Phone, MessageSquare, CreditCard } from "lucide-react";
import Stepper from "@/components/common/Stepper";

type Doctor = { _id: string; name: string; category: string; sessionFees: { thirtyMin: number; fortyFiveMin: number; sixtyMin: number }; sessionModes: string[]; languages: string[] };
type BookingResult = { id: string; date: string; time: string; duration: number; mode: string; amount: number; sessionLink: string; invoiceId: string; doctor: { name: string } };

type Step = "slot" | "details" | "payment" | "confirm";

const DURATIONS = [
  { value: 30, label: "30 min", key: "thirtyMin" as const },
  { value: 45, label: "45 min", key: "fortyFiveMin" as const },
  { value: 60, label: "60 min", key: "sixtyMin" as const },
];

const MODE_ICON: Record<string, React.ReactNode> = {
  video: <Video className="h-4 w-4" />, audio: <Phone className="h-4 w-4" />, chat: <MessageSquare className="h-4 w-4" />,
};

const PAYMENT_METHODS = [
  { id: "upi", label: "UPI", icon: "📱", desc: "Google Pay, PhonePe, Paytm" },
  { id: "card", label: "Card", icon: "💳", desc: "Credit / Debit card" },
  { id: "netbanking", label: "Net Banking", icon: "🏦", desc: "All major banks" },
];

// Next 7 days
function getNext7Days() {
  const days = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date();
    d.setDate(d.getDate() + i);
    days.push({
      date: d.toISOString().split("T")[0],
      label: i === 0 ? "Today" : i === 1 ? "Tomorrow" : d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" }),
      day: d.toLocaleDateString("en-US", { weekday: "long" }).toLowerCase(),
    });
  }
  return days;
}

// Compute Google Calendar end datetime string safely (handles minute overflow)
function calendarEndTime(date: string, startTime: string, durationMin: number): string {
  const [h, m] = startTime.split(":").map(Number);
  const totalMin = h * 60 + m + durationMin;
  const endH = Math.floor(totalMin / 60) % 24;
  const endM = totalMin % 60;
  return `${date.replace(/-/g, "")}T${String(endH).padStart(2, "0")}${String(endM).padStart(2, "0")}00`;
}

export default function BookSessionPage() {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div>}>
      <BookSessionContent />
    </Suspense>
  );
}

function BookSessionContent() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const isFollowUp = searchParams.get("followUp") === "true";
  const priorReason = searchParams.get("reason") || "";
  const [doctor, setDoctor] = useState<Doctor | null>(null);
  const [step, setStep] = useState<Step>("slot");
  const [loading, setLoading] = useState(false);
  const [booking, setBooking] = useState<BookingResult | null>(null);

  const [selectedDate, setSelectedDate] = useState("");
  const [selectedTime, setSelectedTime] = useState("");
  const [availableSlots, setAvailableSlots] = useState<string[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [duration, setDuration] = useState(30);
  const [mode, setMode] = useState("video");
  const [language, setLanguage] = useState("English");
  const [reason, setReason] = useState(priorReason || (isFollowUp ? "Follow-up session — continuing from previous session" : ""));
  const [paymentMethod, setPaymentMethod] = useState("upi");
  const [error, setError] = useState("");
  const [couponCode, setCouponCode] = useState("");
  const [couponDiscount, setCouponDiscount] = useState(0);
  const [couponApplied, setCouponApplied] = useState(false);
  const [couponLoading, setCouponLoading] = useState(false);
  const [paidTotal, setPaidTotal] = useState(0);
  const [countdown, setCountdown] = useState(5);

  const days = getNext7Days();

  // Auto-redirect to /bookings after 5s on confirmation screen
  useEffect(() => {
    if (step !== "confirm") return;
    if (countdown <= 0) { router.push("/bookings"); return; }
    const t = setTimeout(() => setCountdown(c => c - 1), 1000);
    return () => clearTimeout(t);
  }, [step, countdown, router]);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get(`/doctors/${id}`);
        const doc = res.data.data.doctor;
        setDoctor(doc);
        if (doc.sessionModes?.[0]) setMode(doc.sessionModes[0]);
        if (doc.languages?.[0]) setLanguage(doc.languages[0]);
      } catch { router.push("/doctors"); }
    };
    if (id) load();
  }, [id, router]);

  useEffect(() => {
    if (!selectedDate || !id) return;
    setSlotsLoading(true);
    api.get(`/doctors/${id}/slots?date=${selectedDate}`)
      .then(res => setAvailableSlots(res.data.data.slots || []))
      .catch(() => setAvailableSlots([]))
      .finally(() => setSlotsLoading(false));
  }, [selectedDate, id]);

  const fee = doctor ? (DURATIONS.find(d => d.value === duration)?.key ? doctor.sessionFees[DURATIONS.find(d => d.value === duration)!.key] : doctor.sessionFees.thirtyMin) : 0;
  const tax = Math.round(fee * 0.18);
  const total = Math.max(0, fee - couponDiscount) + tax;

  const applyCoupon = async () => {
    if (!couponCode.trim()) return;
    setCouponLoading(true);
    try {
      const res = await api.post("/coupons/validate", { code: couponCode, amount: fee, type: "booking" });
      setCouponDiscount(res.data.data.discount);
      setCouponApplied(true);
    } catch (e: any) {
      setError(e?.response?.data?.message || "Invalid coupon code.");
      setCouponDiscount(0);
      setCouponApplied(false);
    } finally { setCouponLoading(false); }
  };

  const handleBook = async () => {
    setLoading(true); setError("");
    try {
      const res = await api.post("/bookings/create", { doctorId: id, date: selectedDate, time: selectedTime, duration, mode, language, reason });
      setBooking(res.data.data.booking);
      setStep("payment");
    } catch (e: any) {
      setError(e?.response?.data?.message || "Booking failed. Please try again.");
    } finally { setLoading(false); }
  };

  const handlePay = async () => {
    if (!booking) return;
    setLoading(true); setError("");
    try {
      // Try Razorpay first
      const orderRes = await api.post("/payments/create-order", {
        bookingId: booking.id,
        discountAmount: couponDiscount, // pass discount so backend can apply it
      });
      const { orderId, amount, currency, keyId, isMock } = orderRes.data.data;

      if (isMock || !keyId || keyId === "mock_key") {
        // Mock payment flow
        await api.post("/payments/verify", { bookingId: booking.id, isMock: true });
        // Apply coupon usage if one was used
        if (couponApplied && couponCode.trim()) {
          await api.post("/coupons/apply", { code: couponCode }).catch(() => {});
        }
        setPaidTotal(total);
        // Store for optimistic UI on /bookings
        try { sessionStorage.setItem("mg_new_booking", JSON.stringify({ ...booking, _id: booking.id, status: "upcoming", paymentStatus: "paid", amount: total })); } catch { /* ignore */ }
        setStep("confirm");
        return;
      }

      // Real Razorpay checkout
      const Razorpay = (window as any).Razorpay;
      if (!Razorpay) {
        // Load Razorpay script dynamically
        await new Promise<void>((resolve, reject) => {
          const script = document.createElement("script");
          script.src = "https://checkout.razorpay.com/v1/checkout.js";
          script.onload = () => resolve();
          script.onerror = () => reject(new Error("Razorpay script failed to load"));
          document.body.appendChild(script);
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
            // Apply coupon usage if one was used
            if (couponApplied && couponCode.trim()) {
              await api.post("/coupons/apply", { code: couponCode }).catch(() => {});
            }
            setPaidTotal(total);
            // Store for optimistic UI on /bookings
            try { sessionStorage.setItem("mg_new_booking", JSON.stringify({ ...booking, _id: booking.id, status: "upcoming", paymentStatus: "paid", amount: total })); } catch { /* ignore */ }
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

  if (!doctor) return (
    <AuthGuard>
      <main className="min-h-screen bg-slate-50/50"><Navbar />
        <PageContainer><div className="py-16 flex justify-center"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div></PageContainer>
      </main>
    </AuthGuard>
  );

  return (
    <AuthGuard>
      <main className="min-h-screen bg-slate-50/50 pb-16">
        <Navbar />
        <PageContainer>
          <div className="mx-auto max-w-2xl py-6">
            <Link href={`/doctors/${id}`} className="mb-5 inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-700" style={{ fontWeight: 500 }}>
              <ArrowLeft className="h-3.5 w-3.5" /> Back to profile
            </Link>

            <div className="mb-5">
              <h1 className="text-lg text-slate-900" style={{ fontWeight: 800 }}>Book a Session</h1>
              <p className="text-xs text-slate-500">with {doctor.name}</p>
            </div>

            {/* Progress — shared Stepper component */}
            <div className="mb-6">
              <Stepper
                steps={["Date & Time", "Details", "Payment", "Confirmed"]}
                currentStep={["slot","details","payment","confirm"].indexOf(step) + 1}
                variant="numbered"
                data-testid="booking-progress"
              />
            </div>

            {/* Step: Slot Selection */}
            {step === "slot" && (
              <div className="card p-6 space-y-5" data-testid="booking-step-slot">
                <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>Choose Date & Time</p>

                {/* Date picker */}
                <div>
                  <p className="mb-2 text-xs text-slate-400 uppercase tracking-wider" style={{ fontWeight: 600 }}>Select Date</p>
                  <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
                    {days.map(d => (
                      <button key={d.date} onClick={() => { setSelectedDate(d.date); setSelectedTime(""); }}
                        className={`rounded-xl border p-2 text-center transition-all ${selectedDate === d.date ? "border-primary bg-primary/5 text-primary" : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"}`}>
                        <p className="text-[10px]" style={{ fontWeight: selectedDate === d.date ? 700 : 500 }}>{d.label}</p>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Time slots */}
                {selectedDate && (
                  <div>
                    <p className="mb-2 text-xs text-slate-400 uppercase tracking-wider" style={{ fontWeight: 600 }}>Available Slots</p>
                    {slotsLoading ? (
                      <div className="flex gap-2">{[1,2,3,4].map(i => <div key={i} className="h-9 w-20 skeleton rounded-xl" />)}</div>
                    ) : availableSlots.length === 0 ? (
                      <p className="text-xs text-slate-400">No slots available for this date. Please choose another day.</p>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {availableSlots.map(slot => (
                          <button key={slot} onClick={() => setSelectedTime(slot)}
                            className={`rounded-xl border px-4 py-2 text-xs transition-all ${selectedTime === slot ? "border-primary bg-primary/5 text-primary" : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"}`}
                            style={{ fontWeight: selectedTime === slot ? 700 : 500 }}>
                            {slot}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Duration */}
                <div>
                  <p className="mb-2 text-xs text-slate-400 uppercase tracking-wider" style={{ fontWeight: 600 }}>Duration</p>
                  <div className="flex gap-2">
                    {DURATIONS.map(d => (
                      <button key={d.value} onClick={() => setDuration(d.value)}
                        className={`flex-1 rounded-xl border py-2.5 text-center transition-all ${duration === d.value ? "border-primary bg-primary/5" : "border-slate-200 bg-white hover:border-slate-300"}`}>
                        <p className="text-xs" style={{ fontWeight: duration === d.value ? 700 : 500 }}>{d.label}</p>
                        <p className={`text-xs ${duration === d.value ? "text-primary" : "text-slate-400"}`} style={{ fontWeight: 700 }}>₹{doctor.sessionFees[d.key]}</p>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Mode */}
                <div>
                  <p className="mb-2 text-xs text-slate-400 uppercase tracking-wider" style={{ fontWeight: 600 }}>Session Mode</p>
                  <div className="flex gap-2">
                    {doctor.sessionModes.map(m => (
                      <button key={m} onClick={() => setMode(m)}
                        className={`flex items-center gap-1.5 rounded-xl border px-4 py-2 text-xs capitalize transition-all ${mode === m ? "border-primary bg-primary/5 text-primary" : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"}`}
                        style={{ fontWeight: mode === m ? 700 : 500 }}>
                        {MODE_ICON[m]} {m}
                      </button>
                    ))}
                  </div>
                </div>

                <Button onClick={() => setStep("details")} disabled={!selectedDate || !selectedTime}
                  className="w-full h-10 rounded-xl text-sm gradient-brand border-0 shadow-brand hover:opacity-90 gap-2" style={{ fontWeight: 700 }}
                  data-testid="booking-slot-continue">
                  Continue <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            )}

            {/* Step: Details */}
            {step === "details" && (
              <div className="card p-6 space-y-5" data-testid="booking-step-details">
                <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>Session Details</p>

                {/* Summary */}
                <div className="rounded-xl bg-slate-50 border border-slate-100 p-4 space-y-2">
                  <div className="flex items-center gap-2 text-xs text-slate-600">
                    <Calendar className="h-3.5 w-3.5 text-primary" />
                    <span style={{ fontWeight: 600 }}>{selectedDate}</span> at <span style={{ fontWeight: 600 }}>{selectedTime}</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-600">
                    <Clock className="h-3.5 w-3.5 text-primary" />
                    <span>{duration} minutes · {mode}</span>
                  </div>
                </div>

                {/* Language */}
                <div>
                  <label className="mb-1.5 block text-xs text-slate-700" style={{ fontWeight: 600 }}>Preferred Language</label>
                  <select value={language} onChange={e => setLanguage(e.target.value)}
                    className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:border-primary focus:bg-white">
                    {doctor.languages.map(l => <option key={l} value={l}>{l}</option>)}
                  </select>
                </div>

                {/* Reason */}
                <div>
                  <label className="mb-1.5 block text-xs text-slate-700" style={{ fontWeight: 600 }}>Reason for consultation <span className="text-slate-400">(optional)</span></label>
                  <textarea value={reason} onChange={e => setReason(e.target.value)} rows={3} maxLength={500}
                    placeholder="Briefly describe what you'd like to discuss..."
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-primary focus:bg-white resize-none" />
                </div>

                {error && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-600">{error}</p>}

                <div className="flex gap-3">
                  <Button variant="outline" onClick={() => setStep("slot")} className="h-10 flex-1 rounded-xl text-xs border-slate-200" style={{ fontWeight: 600 }}>Back</Button>
                  <Button onClick={handleBook} disabled={loading} className="h-10 flex-1 rounded-xl text-xs gradient-brand border-0 shadow-brand hover:opacity-90" style={{ fontWeight: 700 }}
                    data-testid="booking-confirm-btn">
                    {loading ? "Booking..." : "Confirm & Pay"}
                  </Button>
                </div>
              </div>
            )}

            {/* Step: Payment */}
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
                  <div className="flex justify-between text-xs text-slate-500">
                    <span>GST (18%)</span>
                    <span>₹{tax}</span>
                  </div>
                  <div className="flex justify-between border-t border-slate-200 pt-2 text-sm text-slate-900">
                    <span style={{ fontWeight: 700 }}>Total</span>
                    <span style={{ fontWeight: 900 }}>₹{total}</span>
                  </div>
                </div>

                {/* Coupon code */}
                <div>
                  <p className="mb-2 text-xs text-slate-400 uppercase tracking-wider" style={{ fontWeight: 600 }}>Have a coupon?</p>
                  <div className="flex gap-2">
                    <input value={couponCode} onChange={e => { setCouponCode(e.target.value.toUpperCase()); setCouponApplied(false); setCouponDiscount(0); }}
                      placeholder="Enter coupon code"
                      className="flex-1 h-9 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:border-primary uppercase" />
                    <button onClick={applyCoupon} disabled={couponLoading || !couponCode.trim()}
                      className="h-9 rounded-lg border border-slate-200 bg-white px-4 text-xs text-slate-600 hover:bg-slate-50 disabled:opacity-40 transition-colors" style={{ fontWeight: 600 }}>
                      {couponLoading ? "..." : couponApplied ? "✓ Applied" : "Apply"}
                    </button>
                  </div>
                  {couponApplied && (
                    <p className="mt-1 text-xs text-emerald-600" style={{ fontWeight: 600 }}>✓ Coupon applied — saving ₹{couponDiscount}</p>
                  )}
                </div>

                {/* Payment methods — PDF Section 24: show UPI/PhonePe/Paytm support */}
                <div>
                  <p className="mb-2 text-xs text-slate-400 uppercase tracking-wider" style={{ fontWeight: 600 }}>Payment Method</p>
                  <div className="space-y-2">
                    {PAYMENT_METHODS.map(pm => (
                      <button key={pm.id} onClick={() => setPaymentMethod(pm.id)}
                        className={`w-full flex items-center gap-3 rounded-xl border p-3 text-left transition-all ${paymentMethod === pm.id ? "border-primary bg-primary/5" : "border-slate-200 bg-white hover:border-slate-300"}`}>
                        <span className="text-xl">{pm.icon}</span>
                        <div className="flex-1">
                          <p className="text-xs text-slate-900" style={{ fontWeight: paymentMethod === pm.id ? 700 : 600 }}>{pm.label}</p>
                          <p className="text-[10px] text-slate-400">{pm.desc}</p>
                          {pm.id === "upi" && (
                            <div className="mt-1.5 flex gap-1.5">
                              {["GPay", "PhonePe", "Paytm", "BHIM"].map(app => (
                                <span key={app} className="rounded-md border border-slate-200 bg-white px-1.5 py-0.5 text-[9px] text-slate-500" style={{ fontWeight: 600 }}>{app}</span>
                              ))}
                            </div>
                          )}
                        </div>
                        {paymentMethod === pm.id && <CheckCircle2 className="ml-auto h-4 w-4 text-primary shrink-0" />}
                      </button>
                    ))}
                  </div>
                  {/* Trust note — PDF Section 24 */}
                  <p className="mt-2 text-[10px] text-slate-400">
                    Payments are processed securely via platform. Doctor does not receive your payment details directly.
                  </p>
                </div>

                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
                  <p className="text-xs text-amber-700">This is a demo payment. No real money will be charged.</p>
                </div>

                {error && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-600">{error}</p>}

                <Button onClick={handlePay} disabled={loading} className="w-full h-10 rounded-xl text-sm gradient-brand border-0 shadow-brand hover:opacity-90 gap-2" style={{ fontWeight: 700 }}
                  data-testid="booking-pay-btn">
                  <CreditCard className="h-4 w-4" />
                  {loading ? "Processing..." : `Pay ₹${total}`}
                </Button>
              </div>
            )}

            {/* Step: Confirmation */}
            {step === "confirm" && booking && (
              <div className="card p-8 text-center" data-testid="booking-step-confirm">
                <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50">
                  <CheckCircle2 className="h-8 w-8 text-emerald-500" />
                </div>
                <h2 className="mb-2 text-xl text-slate-900" style={{ fontWeight: 800 }}>Session Booked!</h2>
                <p className="mb-6 text-sm text-slate-500">Your session with {booking.doctor.name} is confirmed.</p>

                <div className="mb-6 rounded-xl bg-slate-50 border border-slate-100 p-4 text-left space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-500">Date & Time</span>
                    <span className="text-slate-900" style={{ fontWeight: 700 }}>{booking.date} at {booking.time}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-500">Duration</span>
                    <span className="text-slate-900" style={{ fontWeight: 600 }}>{booking.duration} minutes</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-500">Mode</span>
                    <span className="text-slate-900 capitalize" style={{ fontWeight: 600 }}>{booking.mode}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-500">Invoice ID</span>
                    <span className="text-slate-900" style={{ fontWeight: 600 }}>{booking.invoiceId}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-500">Amount Paid</span>
                    <span className="text-emerald-600" style={{ fontWeight: 700 }}>₹{paidTotal || booking.amount}</span>
                  </div>
                </div>

                <div className="flex flex-col gap-3">
                  {/* Add to Calendar */}
                  <a href={`https://calendar.google.com/calendar/render?action=TEMPLATE&text=Therapy+Session+with+${encodeURIComponent(booking.doctor.name)}&dates=${booking.date.replace(/-/g, "")}T${booking.time.replace(":", "")}00/${calendarEndTime(booking.date, booking.time, booking.duration)}&details=MindGuard+Care+Session&location=${booking.sessionLink}`}
                    target="_blank" rel="noopener noreferrer">
                    <Button variant="outline" className="w-full h-10 rounded-xl text-sm border-slate-200 gap-2" style={{ fontWeight: 600 }}>
                      <Calendar className="h-4 w-4" /> Add to Google Calendar
                    </Button>
                  </a>
                  <Link href="/bookings" data-testid="view-sessions-link">
                    <Button className="w-full h-10 rounded-xl text-sm gradient-brand border-0 shadow-brand hover:opacity-90" style={{ fontWeight: 700 }}>
                      View My Sessions
                    </Button>
                  </Link>
                  <Button variant="outline" onClick={() => router.push("/dashboard")} className="w-full h-10 rounded-xl text-sm border-slate-200" style={{ fontWeight: 600 }}>
                    Go to Dashboard
                  </Button>
                </div>

                <p className="mt-4 text-[10px] text-slate-400">
                  Redirecting to your sessions in {countdown}s...
                </p>
              </div>
            )}
          </div>
        </PageContainer>
      </main>
    </AuthGuard>
  );
}
