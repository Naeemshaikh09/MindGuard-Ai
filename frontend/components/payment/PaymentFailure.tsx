"use client";

import { XCircle, RefreshCw, ArrowLeft, AlertTriangle, HelpCircle, Phone, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";

// ─── Types ────────────────────────────────────────────────────────────────────
interface PaymentFailureProps {
  error: string;
  bookingId?: string;
  onRetry: () => void;
  onCancel: () => void;
}

// Common error messages and solutions
const ERROR_SOLUTIONS: Record<string, { title: string; solution: string; icon: string }> = {
  insufficient_funds: {
    title: "Insufficient Balance",
    solution: "Please check your account balance and try again with a different payment method.",
    icon: "💳",
  },
  card_declined: {
    title: "Card Declined",
    solution: "Your card was declined. Please try a different card or payment method.",
    icon: "🚫",
  },
  network_error: {
    title: "Network Error",
    solution: "Please check your internet connection and try again.",
    icon: "📡",
  },
  timeout: {
    title: "Payment Timeout",
    solution: "The payment took too long to process. Please try again.",
    icon: "⏱️",
  },
  cancelled: {
    title: "Payment Cancelled",
    solution: "You cancelled the payment. You can try again when ready.",
    icon: "❌",
  },
  default: {
    title: "Payment Failed",
    solution: "Something went wrong with your payment. Please try again or contact support.",
    icon: "⚠️",
  },
};

// ─── Component ────────────────────────────────────────────────────────────────
export default function PaymentFailure({
  error,
  bookingId,
  onRetry,
  onCancel,
}: PaymentFailureProps) {
  // Determine error type
  const getErrorInfo = () => {
    const errorLower = error.toLowerCase();
    if (errorLower.includes("insufficient") || errorLower.includes("balance")) {
      return ERROR_SOLUTIONS.insufficient_funds;
    }
    if (errorLower.includes("declined") || errorLower.includes("reject")) {
      return ERROR_SOLUTIONS.card_declined;
    }
    if (errorLower.includes("network") || errorLower.includes("connection")) {
      return ERROR_SOLUTIONS.network_error;
    }
    if (errorLower.includes("timeout") || errorLower.includes("expired")) {
      return ERROR_SOLUTIONS.timeout;
    }
    if (errorLower.includes("cancel")) {
      return ERROR_SOLUTIONS.cancelled;
    }
    return ERROR_SOLUTIONS.default;
  };

  const errorInfo = getErrorInfo();

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Error Header */}
      <div className="text-center space-y-4">
        <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-red-400 to-red-600 rounded-full">
          <XCircle className="w-12 h-12 text-white" />
        </div>
        <div>
          <h1 className="text-3xl font-bold text-slate-900 mb-2">Payment Failed</h1>
          <p className="text-lg text-slate-600">
            We couldn't process your payment
          </p>
        </div>
      </div>

      {/* Error Details Card */}
      <div className="bg-white rounded-xl border border-red-200 overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-red-500 to-red-600 px-6 py-4">
          <h2 className="text-white font-semibold text-lg flex items-center gap-2">
            <span>{errorInfo.icon}</span>
            {errorInfo.title}
          </h2>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          {/* Error Message */}
          <div className="bg-red-50 border border-red-100 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-red-600 mt-0.5 flex-shrink-0" />
              <div>
                <div className="text-sm font-medium text-red-900 mb-1">Error Details</div>
                <div className="text-sm text-red-700">{error}</div>
              </div>
            </div>
          </div>

          {/* Solution */}
          <div className="bg-blue-50 border border-blue-100 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <HelpCircle className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
              <div>
                <div className="text-sm font-medium text-blue-900 mb-1">What to do?</div>
                <div className="text-sm text-blue-700">{errorInfo.solution}</div>
              </div>
            </div>
          </div>

          {/* Booking ID */}
          {bookingId && (
            <div className="flex items-center justify-between bg-slate-50 rounded-lg p-3">
              <div>
                <div className="text-xs text-slate-500 mb-1">Booking ID</div>
                <div className="text-sm font-mono text-slate-900">{bookingId.slice(0, 12)}...</div>
              </div>
              <span className="text-xs text-amber-600 font-medium">Payment Pending</span>
            </div>
          )}
        </div>
      </div>

      {/* Action Buttons */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Button
          onClick={onCancel}
          variant="outline"
          className="h-12"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Go Back
        </Button>
        <Button
          onClick={onRetry}
          className="h-12 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
        >
          <RefreshCw className="w-4 h-4 mr-2" />
          Try Again
        </Button>
      </div>

      {/* Common Issues */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-6">
        <h3 className="font-semibold text-slate-900 mb-4">Common Payment Issues</h3>
        <div className="space-y-3">
          <div className="flex items-start gap-3">
            <div className="w-6 h-6 bg-purple-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
              <span className="text-xs font-bold text-purple-600">1</span>
            </div>
            <div className="text-sm text-slate-700">
              <span className="font-medium">Check your card details:</span> Ensure card number, expiry date, and CVV are correct
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="w-6 h-6 bg-purple-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
              <span className="text-xs font-bold text-purple-600">2</span>
            </div>
            <div className="text-sm text-slate-700">
              <span className="font-medium">Enable online transactions:</span> Some banks require you to enable online/international transactions
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="w-6 h-6 bg-purple-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
              <span className="text-xs font-bold text-purple-600">3</span>
            </div>
            <div className="text-sm text-slate-700">
              <span className="font-medium">Try a different payment method:</span> Use UPI, net banking, or a different card
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="w-6 h-6 bg-purple-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
              <span className="text-xs font-bold text-purple-600">4</span>
            </div>
            <div className="text-sm text-slate-700">
              <span className="font-medium">Check your internet connection:</span> Ensure you have a stable connection
            </div>
          </div>
        </div>
      </div>

      {/* Support Section */}
      <div className="bg-gradient-to-br from-purple-50 to-pink-50 border border-purple-100 rounded-xl p-6">
        <h3 className="font-semibold text-slate-900 mb-3">Need Help?</h3>
        <p className="text-sm text-slate-600 mb-4">
          Our support team is here to help you complete your booking
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <a
            href="mailto:support@mindguard.ai"
            className="flex items-center justify-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors text-sm font-medium text-slate-700"
          >
            <Mail className="w-4 h-4" />
            Email Support
          </a>
          <a
            href="tel:+918800000000"
            className="flex items-center justify-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors text-sm font-medium text-slate-700"
          >
            <Phone className="w-4 h-4" />
            Call Support
          </a>
        </div>
      </div>

      {/* Reassurance */}
      <div className="text-center text-sm text-slate-500">
        <p>Don't worry! Your booking is saved and no money was deducted.</p>
        <p className="mt-1">You can retry the payment anytime from your bookings page.</p>
      </div>
    </div>
  );
}
