"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { CreditCard, Loader2, Shield, Lock, CheckCircle2 } from "lucide-react";
import api from "@/lib/api";

// ─── Types ────────────────────────────────────────────────────────────────────
interface RazorpayCheckoutProps {
  bookingId: string;
  amount: number;
  couponCode?: string;
  onSuccess: (paymentId: string) => void;
  onFailure: (error: string) => void;
}

interface RazorpayResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

declare global {
  interface Window {
    Razorpay: any;
  }
}

// ─── Component ────────────────────────────────────────────────────────────────
export default function RazorpayCheckout({
  bookingId,
  amount,
  couponCode,
  onSuccess,
  onFailure,
}: RazorpayCheckoutProps) {
  const [loading, setLoading] = useState(false);
  const [scriptLoaded, setScriptLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load Razorpay script
  useEffect(() => {
    if (window.Razorpay) {
      setScriptLoaded(true);
      return;
    }

    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => setScriptLoaded(true);
    script.onerror = () => {
      setError("Failed to load payment gateway. Please refresh and try again.");
    };
    document.body.appendChild(script);

    return () => {
      if (script.parentNode) {
        script.parentNode.removeChild(script);
      }
    };
  }, []);

  const handlePayment = async () => {
    if (!scriptLoaded) {
      setError("Payment gateway is still loading. Please wait...");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // Step 1: Create Razorpay order
      const orderRes = await api.post("/payments/create-order", {
        bookingId,
        couponCode: couponCode || "",
      });

      if (!orderRes.data.success) {
        throw new Error(orderRes.data.message || "Failed to create payment order");
      }

      const { orderId, amount: orderAmount, currency, keyId, isMock } = orderRes.data.data;

      // Mock payment for testing
      if (isMock) {
        const verifyRes = await api.post("/payments/verify", {
          bookingId,
          razorpay_order_id: orderId,
          razorpay_payment_id: `mock_payment_${Date.now()}`,
          razorpay_signature: "mock_signature",
          isMock: true,
          method: "mock",
        });

        if (verifyRes.data.success) {
          onSuccess(`mock_payment_${Date.now()}`);
        } else {
          throw new Error(verifyRes.data.message || "Payment verification failed");
        }
        return;
      }

      // Step 2: Open Razorpay checkout
      const options = {
        key: keyId,
        amount: orderAmount,
        currency: currency,
        name: "MindGuard Care",
        description: "Therapy Session Booking",
        order_id: orderId,
        handler: async (response: RazorpayResponse) => {
          try {
            // Step 3: Verify payment on backend
            const verifyRes = await api.post("/payments/verify", {
              bookingId,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              isMock: false,
            });

            if (verifyRes.data.success) {
              onSuccess(response.razorpay_payment_id);
            } else {
              throw new Error(verifyRes.data.message || "Payment verification failed");
            }
          } catch (err: any) {
            onFailure(err.response?.data?.message || err.message || "Payment verification failed");
          }
        },
        modal: {
          ondismiss: () => {
            setLoading(false);
            onFailure("Payment cancelled by user");
          },
        },
        prefill: {
          name: "",
          email: "",
          contact: "",
        },
        theme: {
          color: "#A855F7", // Purple theme
        },
        retry: {
          enabled: true,
          max_count: 3,
        },
      };

      const razorpay = new window.Razorpay(options);
      razorpay.open();
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || "Failed to initiate payment");
      onFailure(err.response?.data?.message || err.message || "Failed to initiate payment");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Payment Amount Display */}
      <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-xl p-6 border border-purple-100">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm text-slate-600">Total Amount</span>
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-green-600" />
            <span className="text-xs text-green-600 font-medium">Secure Payment</span>
          </div>
        </div>
        <div className="text-3xl font-bold text-slate-900">₹{amount.toLocaleString("en-IN")}</div>
        {couponCode && (
          <div className="mt-2 flex items-center gap-2 text-sm text-green-600">
            <CheckCircle2 className="w-4 h-4" />
            <span>Coupon "{couponCode}" applied</span>
          </div>
        )}
      </div>

      {/* Security Features */}
      <div className="grid grid-cols-2 gap-3">
        <div className="flex items-center gap-2 text-xs text-slate-600">
          <Lock className="w-4 h-4 text-slate-400" />
          <span>256-bit SSL Encrypted</span>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-600">
          <Shield className="w-4 h-4 text-slate-400" />
          <span>PCI-DSS Compliant</span>
        </div>
      </div>

      {/* Error Display */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Payment Button */}
      <Button
        onClick={handlePayment}
        disabled={loading || !scriptLoaded}
        className="w-full h-12 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-semibold text-base"
      >
        {loading ? (
          <>
            <Loader2 className="w-5 h-5 mr-2 animate-spin" />
            Processing...
          </>
        ) : !scriptLoaded ? (
          <>
            <Loader2 className="w-5 h-5 mr-2 animate-spin" />
            Loading Payment Gateway...
          </>
        ) : (
          <>
            <CreditCard className="w-5 h-5 mr-2" />
            Pay ₹{amount.toLocaleString("en-IN")}
          </>
        )}
      </Button>

      {/* Payment Methods Info */}
      <div className="text-center text-xs text-slate-500">
        Supports UPI, Cards, Net Banking, and Wallets
      </div>
    </div>
  );
}
