"use client";

import { useState, useEffect } from "react";
import { 
  X, AlertTriangle, Calendar, Clock, DollarSign, 
  RefreshCw, ArrowRight, CheckCircle2, Info, 
  MessageSquare, Star, User, Phone, Video
} from "lucide-react";
import { Button } from "@/components/ui/button";

// ─── Types ────────────────────────────────────────────────────────────────────
type Booking = {
  _id: string;
  date: string;
  time: string;
  duration: number;
  mode: string;
  amount: number;
  doctorId: {
    _id: string;
    name: string;
    category: string;
    photo?: string;
    rating?: number;
  };
};

type AlternativeSlot = {
  date: string;
  time: string;
  available: boolean;
};

type CancellationModalProps = {
  isOpen: boolean;
  onClose: () => void;
  booking: Booking;
  onConfirmCancel: (reason: string) => Promise<void>;
  onReschedule: (newDate: string, newTime: string) => Promise<void>;
  alternativeSlots?: AlternativeSlot[];
  loading?: boolean;
};

// ─── Helpers ──────────────────────────────────────────────────────────────────
function formatTime12Hour(time: string): string {
  const [hours, minutes] = time.split(":").map(Number);
  const period = hours >= 12 ? "PM" : "AM";
  const hour12 = hours % 12 || 12;
  return `${hour12}:${minutes.toString().padStart(2, "0")} ${period}`;
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr + "T00:00:00");
  return date.toLocaleDateString("en-IN", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function getRefundAmount(booking: Booking): { eligible: boolean; amount: number; reason: string } {
  const sessionDateTime = new Date(`${booking.date}T${booking.time}:00`);
  const now = new Date();
  const hoursUntilSession = (sessionDateTime.getTime() - now.getTime()) / (1000 * 60 * 60);

  if (hoursUntilSession < 0) {
    return { eligible: false, amount: 0, reason: "Session has already started" };
  } else if (hoursUntilSession < 12) {
    return { eligible: false, amount: 0, reason: "Less than 12 hours before session" };
  } else if (hoursUntilSession < 24) {
    return { eligible: true, amount: Math.round(booking.amount * 0.5), reason: "50% refund (12-24 hours before)" };
  } else {
    return { eligible: true, amount: booking.amount, reason: "Full refund (24+ hours before)" };
  }
}

// ─── Cancellation Reasons ────────────────────────────────────────────────────
const CANCELLATION_REASONS = [
  { id: "schedule_conflict", label: "Schedule conflict", icon: Calendar },
  { id: "emergency", label: "Personal emergency", icon: AlertTriangle },
  { id: "feeling_better", label: "Feeling better, don't need session", icon: CheckCircle2 },
  { id: "financial", label: "Financial constraints", icon: DollarSign },
  { id: "doctor_preference", label: "Want different therapist", icon: User },
  { id: "technical_issues", label: "Technical difficulties", icon: Phone },
  { id: "other", label: "Other reason", icon: MessageSquare },
];

// ─── Component ────────────────────────────────────────────────────────────────
export default function CancellationModal({
  isOpen,
  onClose,
  booking,
  onConfirmCancel,
  onReschedule,
  alternativeSlots = [],
  loading = false,
}: CancellationModalProps) {
  const [step, setStep] = useState<"reason" | "alternatives" | "confirm">("reason");
  const [selectedReason, setSelectedReason] = useState("");
  const [customReason, setCustomReason] = useState("");
  const [selectedAlternative, setSelectedAlternative] = useState<AlternativeSlot | null>(null);
  const [showRefundCalculator, setShowRefundCalculator] = useState(false);

  const refundInfo = getRefundAmount(booking);

  // Reset state when modal opens
  useEffect(() => {
    if (isOpen) {
      setStep("reason");
      setSelectedReason("");
      setCustomReason("");
      setSelectedAlternative(null);
      setShowRefundCalculator(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleReasonSelect = (reasonId: string) => {
    setSelectedReason(reasonId);
    if (reasonId === "schedule_conflict" && alternativeSlots.length > 0) {
      setStep("alternatives");
    } else {
      setStep("confirm");
    }
  };

  const handleReschedule = async () => {
    if (!selectedAlternative) return;
    try {
      await onReschedule(selectedAlternative.date, selectedAlternative.time);
      onClose();
    } catch (error) {
      console.error("Reschedule failed:", error);
    }
  };

  const handleCancel = async () => {
    const reason = selectedReason === "other" ? customReason : 
                  CANCELLATION_REASONS.find(r => r.id === selectedReason)?.label || "";
    try {
      await onConfirmCancel(reason);
      onClose();
    } catch (error) {
      console.error("Cancellation failed:", error);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-slate-200">
          <div>
            <h2 className="text-xl text-slate-900" style={{ fontWeight: 800 }}>
              {step === "alternatives" ? "Reschedule Session" : "Cancel Session"}
            </h2>
            <p className="text-sm text-slate-600">
              Session with Dr. {booking.doctorId.name}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-slate-100 transition-all"
          >
            <X className="h-5 w-5 text-slate-400" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {/* Session Details */}
          <div className="mb-6 p-4 bg-slate-50 rounded-2xl border border-slate-200">
            <div className="flex items-center gap-4 mb-3">
              <div className="relative h-12 w-12 rounded-xl overflow-hidden bg-slate-100">
                {booking.doctorId.photo ? (
                  <img 
                    src={booking.doctorId.photo} 
                    alt={booking.doctorId.name} 
                    className="h-full w-full object-cover" 
                  />
                ) : (
                  <div className="h-full w-full flex items-center justify-center text-slate-400 text-sm" style={{ fontWeight: 800 }}>
                    {booking.doctorId.name.charAt(0)}
                  </div>
                )}
              </div>
              <div>
                <h3 className="text-lg text-slate-900" style={{ fontWeight: 700 }}>
                  Dr. {booking.doctorId.name}
                </h3>
                <p className="text-sm text-slate-600">{booking.doctorId.category}</p>
                {booking.doctorId.rating && (
                  <div className="flex items-center gap-1 mt-1">
                    <Star className="h-3 w-3 text-amber-400 fill-current" />
                    <span className="text-xs text-slate-600" style={{ fontWeight: 600 }}>
                      {booking.doctorId.rating}/5
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="text-center p-3 bg-white rounded-xl">
                <Calendar className="h-4 w-4 text-primary mx-auto mb-1" />
                <p className="text-xs text-slate-900" style={{ fontWeight: 700 }}>
                  {formatDate(booking.date)}
                </p>
              </div>
              <div className="text-center p-3 bg-white rounded-xl">
                <Clock className="h-4 w-4 text-primary mx-auto mb-1" />
                <p className="text-xs text-slate-900" style={{ fontWeight: 700 }}>
                  {formatTime12Hour(booking.time)}
                </p>
              </div>
              <div className="text-center p-3 bg-white rounded-xl">
                <DollarSign className="h-4 w-4 text-primary mx-auto mb-1" />
                <p className="text-xs text-slate-900" style={{ fontWeight: 700 }}>
                  ₹{booking.amount}
                </p>
              </div>
            </div>
          </div>

          {/* Step 1: Reason Selection */}
          {step === "reason" && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg text-slate-900 mb-4" style={{ fontWeight: 700 }}>
                  Why do you want to cancel?
                </h3>
                <div className="grid gap-3 md:grid-cols-2">
                  {CANCELLATION_REASONS.map((reason) => {
                    const IconComponent = reason.icon;
                    return (
                      <button
                        key={reason.id}
                        onClick={() => handleReasonSelect(reason.id)}
                        className={`p-4 rounded-2xl border-2 text-left transition-all duration-300 hover:shadow-md ${
                          selectedReason === reason.id
                            ? "border-primary bg-primary/5 shadow-lg"
                            : "border-slate-200 bg-white hover:border-slate-300"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className={`p-2 rounded-lg ${
                            selectedReason === reason.id ? "bg-primary text-white" : "bg-slate-100"
                          }`}>
                            <IconComponent className={`h-5 w-5 ${
                              selectedReason === reason.id ? "text-white" : "text-slate-600"
                            }`} />
                          </div>
                          <span className={`text-sm ${
                            selectedReason === reason.id ? "text-primary" : "text-slate-900"
                          }`} style={{ fontWeight: 600 }}>
                            {reason.label}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {selectedReason === "other" && (
                  <div className="mt-4">
                    <textarea
                      value={customReason}
                      onChange={(e) => setCustomReason(e.target.value)}
                      placeholder="Please tell us more about your reason for cancelling..."
                      rows={3}
                      className="w-full rounded-xl border-2 border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 resize-none"
                    />
                  </div>
                )}
              </div>

              {/* Refund Calculator */}
              <div className="bg-slate-50 rounded-2xl border border-slate-200 p-4">
                <button
                  onClick={() => setShowRefundCalculator(!showRefundCalculator)}
                  className="flex items-center justify-between w-full text-left"
                >
                  <div className="flex items-center gap-2">
                    <DollarSign className="h-5 w-5 text-primary" />
                    <span className="text-sm text-slate-900" style={{ fontWeight: 700 }}>
                      Refund Information
                    </span>
                  </div>
                  <ArrowRight className={`h-4 w-4 text-slate-400 transition-transform ${
                    showRefundCalculator ? "rotate-90" : ""
                  }`} />
                </button>

                {showRefundCalculator && (
                  <div className="mt-4 pt-4 border-t border-slate-200">
                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-slate-600">Session fee</span>
                        <span className="text-sm text-slate-900" style={{ fontWeight: 600 }}>
                          ₹{booking.amount}
                        </span>
                      </div>
                      
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-slate-600">Refund amount</span>
                        <span className={`text-sm ${refundInfo.eligible ? "text-green-600" : "text-red-600"}`} style={{ fontWeight: 700 }}>
                          {refundInfo.eligible ? `₹${refundInfo.amount}` : "₹0"}
                        </span>
                      </div>
                      
                      <div className="pt-2 border-t border-slate-200">
                        <div className={`flex items-start gap-2 p-3 rounded-xl ${
                          refundInfo.eligible ? "bg-green-50 border border-green-200" : "bg-red-50 border border-red-200"
                        }`}>
                          <Info className={`h-4 w-4 mt-0.5 ${
                            refundInfo.eligible ? "text-green-600" : "text-red-600"
                          }`} />
                          <div>
                            <p className={`text-sm ${
                              refundInfo.eligible ? "text-green-700" : "text-red-700"
                            }`} style={{ fontWeight: 600 }}>
                              {refundInfo.reason}
                            </p>
                            <p className="text-xs text-slate-600 mt-1">
                              {refundInfo.eligible 
                                ? "Refund will be processed within 5-7 business days"
                                : "No refund available due to our cancellation policy"
                              }
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {selectedReason && selectedReason !== "other" && (
                <div className="flex gap-3">
                  <Button
                    onClick={onClose}
                    variant="outline"
                    className="flex-1 h-12 rounded-xl border-slate-200"
                    style={{ fontWeight: 600 }}
                  >
                    Keep Session
                  </Button>
                  <Button
                    onClick={() => setStep("confirm")}
                    className="flex-1 h-12 rounded-xl gradient-brand border-0 gap-2"
                    style={{ fontWeight: 700 }}
                  >
                    Continue
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              )}

              {selectedReason === "other" && customReason.trim() && (
                <div className="flex gap-3">
                  <Button
                    onClick={onClose}
                    variant="outline"
                    className="flex-1 h-12 rounded-xl border-slate-200"
                    style={{ fontWeight: 600 }}
                  >
                    Keep Session
                  </Button>
                  <Button
                    onClick={() => setStep("confirm")}
                    className="flex-1 h-12 rounded-xl gradient-brand border-0 gap-2"
                    style={{ fontWeight: 700 }}
                  >
                    Continue
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </div>
          )}

          {/* Step 2: Alternative Slots */}
          {step === "alternatives" && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg text-slate-900 mb-2" style={{ fontWeight: 700 }}>
                  Reschedule Instead?
                </h3>
                <p className="text-sm text-slate-600 mb-4">
                  We found some alternative slots with Dr. {booking.doctorId.name}. 
                  Rescheduling is free and you won't lose your booking.
                </p>

                {alternativeSlots.length > 0 ? (
                  <div className="grid gap-3 md:grid-cols-2">
                    {alternativeSlots.slice(0, 6).map((slot, index) => (
                      <button
                        key={index}
                        onClick={() => setSelectedAlternative(slot)}
                        disabled={!slot.available}
                        className={`p-4 rounded-2xl border-2 text-left transition-all duration-300 ${
                          !slot.available 
                            ? "border-slate-200 bg-slate-50 opacity-50 cursor-not-allowed"
                            : selectedAlternative === slot
                              ? "border-primary bg-primary/5 shadow-lg"
                              : "border-slate-200 bg-white hover:border-slate-300 hover:shadow-md"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-sm text-slate-900 mb-1" style={{ fontWeight: 700 }}>
                              {formatDate(slot.date)}
                            </p>
                            <p className="text-xs text-slate-600">
                              {formatTime12Hour(slot.time)} • {booking.duration} min
                            </p>
                          </div>
                          {selectedAlternative === slot && (
                            <CheckCircle2 className="h-5 w-5 text-primary" />
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <Calendar className="h-12 w-12 text-slate-300 mx-auto mb-3" />
                    <p className="text-slate-500 mb-1" style={{ fontWeight: 600 }}>
                      No alternative slots available
                    </p>
                    <p className="text-sm text-slate-400">
                      You can still cancel or try booking a new session later
                    </p>
                  </div>
                )}
              </div>

              <div className="flex gap-3">
                <Button
                  onClick={() => setStep("confirm")}
                  variant="outline"
                  className="flex-1 h-12 rounded-xl border-slate-200"
                  style={{ fontWeight: 600 }}
                >
                  Cancel Instead
                </Button>
                {selectedAlternative && (
                  <Button
                    onClick={handleReschedule}
                    disabled={loading}
                    className="flex-1 h-12 rounded-xl gradient-brand border-0 gap-2"
                    style={{ fontWeight: 700 }}
                  >
                    <RefreshCw className="h-4 w-4" />
                    {loading ? "Rescheduling..." : "Reschedule"}
                  </Button>
                )}
              </div>
            </div>
          )}

          {/* Step 3: Confirmation */}
          {step === "confirm" && (
            <div className="space-y-6">
              <div className="text-center">
                <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-red-100">
                  <AlertTriangle className="h-8 w-8 text-red-600" />
                </div>
                <h3 className="text-xl text-slate-900 mb-2" style={{ fontWeight: 800 }}>
                  Confirm Cancellation
                </h3>
                <p className="text-sm text-slate-600">
                  Are you sure you want to cancel your session with Dr. {booking.doctorId.name}?
                </p>
              </div>

              {/* Final Summary */}
              <div className="bg-slate-50 rounded-2xl border border-slate-200 p-4">
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-sm text-slate-600">Reason</span>
                    <span className="text-sm text-slate-900" style={{ fontWeight: 600 }}>
                      {selectedReason === "other" ? customReason : 
                       CANCELLATION_REASONS.find(r => r.id === selectedReason)?.label}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-slate-600">Refund amount</span>
                    <span className={`text-sm ${refundInfo.eligible ? "text-green-600" : "text-red-600"}`} style={{ fontWeight: 700 }}>
                      {refundInfo.eligible ? `₹${refundInfo.amount}` : "₹0"}
                    </span>
                  </div>
                  {refundInfo.eligible && (
                    <div className="pt-2 border-t border-slate-200">
                      <p className="text-xs text-slate-600">
                        Refund will be processed within 5-7 business days to your original payment method.
                      </p>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex gap-3">
                <Button
                  onClick={onClose}
                  variant="outline"
                  className="flex-1 h-12 rounded-xl border-slate-200"
                  style={{ fontWeight: 600 }}
                >
                  Keep Session
                </Button>
                <Button
                  onClick={handleCancel}
                  disabled={loading}
                  className="flex-1 h-12 rounded-xl bg-red-600 hover:bg-red-700 text-white border-0 gap-2"
                  style={{ fontWeight: 700 }}
                >
                  <X className="h-4 w-4" />
                  {loading ? "Cancelling..." : "Cancel Session"}
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}