"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Download, Calendar, Clock, Video, Phone, MessageSquare, ArrowRight, Share2, Copy, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";

// canvas-confetti is loaded dynamically to avoid SSR issues and missing package errors
type ConfettiFn = (opts: Record<string, unknown>) => void;
let confetti: ConfettiFn | null = null;
if (typeof window !== 'undefined') {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  import('canvas-confetti' as any).then((m: any) => { confetti = m.default as ConfettiFn; }).catch(() => {});
}

// ─── Types ────────────────────────────────────────────────────────────────────
interface PaymentSuccessProps {
  bookingId: string;
  paymentId: string;
  amount: number;
  doctorName: string;
  date: string;
  time: string;
  duration: number;
  mode: string;
  invoiceId?: string;
  onDownloadInvoice?: () => void;
}

const MODE_ICONS = {
  video: Video,
  audio: Phone,
  chat: MessageSquare,
};

// ─── Component ────────────────────────────────────────────────────────────────
export default function PaymentSuccess({
  bookingId,
  paymentId,
  amount,
  doctorName,
  date,
  time,
  duration,
  mode,
  invoiceId,
  onDownloadInvoice,
}: PaymentSuccessProps) {
  const [copied, setCopied] = useState(false);

  // Celebration effect
  useEffect(() => {
    // Confetti animation
    const duration = 3000;
    const end = Date.now() + duration;

    const frame = () => {
      confetti?.({
        particleCount: 2,
        angle: 60,
        spread: 55,
        origin: { x: 0 },
        colors: ["#A855F7", "#F43F5E", "#14B8A6"],
      });
      confetti?.({
        particleCount: 2,
        angle: 120,
        spread: 55,
        origin: { x: 1 },
        colors: ["#A855F7", "#F43F5E", "#14B8A6"],
      });

      if (Date.now() < end) {
        requestAnimationFrame(frame);
      }
    };

    frame();
  }, []);

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString("en-IN", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const copyBookingId = () => {
    navigator.clipboard.writeText(bookingId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const ModeIcon = MODE_ICONS[mode as keyof typeof MODE_ICONS] || Video;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Success Header */}
      <div className="text-center space-y-4">
        <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-green-400 to-green-600 rounded-full animate-bounce">
          <CheckCircle2 className="w-12 h-12 text-white" />
        </div>
        <div>
          <h1 className="text-3xl font-bold text-slate-900 mb-2">Payment Successful!</h1>
          <p className="text-lg text-slate-600">
            Your therapy session has been confirmed
          </p>
        </div>
      </div>

      {/* Booking Details Card */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-purple-600 to-pink-600 px-6 py-4">
          <h2 className="text-white font-semibold text-lg">Booking Confirmed</h2>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          {/* Doctor */}
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <span className="text-sm text-slate-600">Therapist</span>
            <span className="font-semibold text-slate-900">{doctorName}</span>
          </div>

          {/* Date & Time */}
          <div className="grid grid-cols-2 gap-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 bg-purple-50 rounded-lg flex items-center justify-center flex-shrink-0">
                <Calendar className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <div className="text-xs text-slate-500 mb-1">Date</div>
                <div className="text-sm font-medium text-slate-900">{formatDate(date)}</div>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="w-10 h-10 bg-pink-50 rounded-lg flex items-center justify-center flex-shrink-0">
                <Clock className="w-5 h-5 text-pink-600" />
              </div>
              <div>
                <div className="text-xs text-slate-500 mb-1">Time</div>
                <div className="text-sm font-medium text-slate-900">{time}</div>
              </div>
            </div>
          </div>

          {/* Duration & Mode */}
          <div className="grid grid-cols-2 gap-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 bg-teal-50 rounded-lg flex items-center justify-center flex-shrink-0">
                <Clock className="w-5 h-5 text-teal-600" />
              </div>
              <div>
                <div className="text-xs text-slate-500 mb-1">Duration</div>
                <div className="text-sm font-medium text-slate-900">{duration} minutes</div>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center flex-shrink-0">
                <ModeIcon className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <div className="text-xs text-slate-500 mb-1">Mode</div>
                <div className="text-sm font-medium text-slate-900 capitalize">{mode}</div>
              </div>
            </div>
          </div>

          {/* Amount Paid */}
          <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-lg p-4 border border-green-100">
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-600">Amount Paid</span>
              <span className="text-2xl font-bold text-green-700">₹{amount.toLocaleString("en-IN")}</span>
            </div>
          </div>

          {/* Booking ID */}
          <div className="flex items-center justify-between bg-slate-50 rounded-lg p-3">
            <div>
              <div className="text-xs text-slate-500 mb-1">Booking ID</div>
              <div className="text-sm font-mono text-slate-900">{bookingId.slice(0, 12)}...</div>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={copyBookingId}
              className="h-8"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 mr-1 text-green-600" />
                  <span className="text-green-600">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 mr-1" />
                  Copy
                </>
              )}
            </Button>
          </div>

          {/* Payment ID */}
          {paymentId && (
            <div className="text-xs text-slate-500">
              Payment ID: <span className="font-mono">{paymentId}</span>
            </div>
          )}
        </div>
      </div>

      {/* Action Buttons */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {onDownloadInvoice && (
          <Button
            onClick={onDownloadInvoice}
            variant="outline"
            className="h-12"
          >
            <Download className="w-4 h-4 mr-2" />
            Download Invoice
          </Button>
        )}
        <Link href={`/bookings/${bookingId}`} className="w-full">
          <Button className="w-full h-12 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700">
            View Booking Details
            <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        </Link>
      </div>

      {/* Next Steps */}
      <div className="bg-blue-50 border border-blue-100 rounded-xl p-6">
        <h3 className="font-semibold text-slate-900 mb-3 flex items-center gap-2">
          <span className="text-blue-600">📋</span>
          What's Next?
        </h3>
        <ul className="space-y-2 text-sm text-slate-700">
          <li className="flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
            <span>You'll receive email and SMS reminders before your session</span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
            <span>Complete the intake form to help your therapist prepare</span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
            <span>Join the session 5 minutes early to test your connection</span>
          </li>
        </ul>
      </div>

      {/* Support */}
      <div className="text-center text-sm text-slate-500">
        Need help? Contact us at{" "}
        <a href="mailto:support@mindguard.ai" className="text-purple-600 hover:underline">
          support@mindguard.ai
        </a>
      </div>
    </div>
  );
}
