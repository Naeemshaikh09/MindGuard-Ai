"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import api from "@/lib/api";
import { toast } from "@/lib/toast";
import { Tag, Check, X, RefreshCw } from "lucide-react";

type CouponInputProps = {
  amount: number;
  type?: "booking" | "subscription";
  onCouponApplied: (discount: number, finalAmount: number, couponCode: string) => void;
  onCouponRemoved: () => void;
  appliedCoupon?: {
    code: string;
    discount: number;
    finalAmount: number;
  } | null;
};

export default function CouponInput({ 
  amount, 
  type = "subscription", 
  onCouponApplied, 
  onCouponRemoved,
  appliedCoupon 
}: CouponInputProps) {
  const [couponCode, setCouponCode] = useState("");
  const [validating, setValidating] = useState(false);
  const [error, setError] = useState("");

  const validateCoupon = async () => {
    if (!couponCode.trim()) {
      setError("Please enter a coupon code");
      return;
    }

    setValidating(true);
    setError("");

    try {
      const response = await api.post("/coupons/validate", {
        code: couponCode.trim(),
        amount,
        type
      });

      const { discount, finalAmount, code } = response.data.data;
      
      onCouponApplied(discount, finalAmount, code);
      toast.success(`Coupon applied! You saved ₹${discount}`);
      setCouponCode("");
    } catch (error: any) {
      const message = error?.response?.data?.message || "Invalid coupon code";
      setError(message);
      toast.error(message);
    } finally {
      setValidating(false);
    }
  };

  const removeCoupon = () => {
    onCouponRemoved();
    setCouponCode("");
    setError("");
    toast.success("Coupon removed");
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      validateCoupon();
    }
  };

  if (appliedCoupon) {
    return (
      <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-100 rounded-lg">
              <Check className="h-4 w-4 text-emerald-600" />
            </div>
            <div>
              <p className="text-sm font-semibold text-emerald-900">
                Coupon "{appliedCoupon.code}" applied
              </p>
              <p className="text-xs text-emerald-700">
                You saved ₹{appliedCoupon.discount.toLocaleString()}
              </p>
            </div>
          </div>
          <button
            onClick={removeCoupon}
            className="p-1 rounded-lg hover:bg-emerald-100 transition-colors"
            title="Remove coupon"
          >
            <X className="h-4 w-4 text-emerald-600" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Tag className="h-4 w-4 text-slate-400" />
        <span className="text-sm font-medium text-slate-700">Have a coupon code?</span>
      </div>
      
      <div className="flex gap-2">
        <div className="flex-1">
          <Input
            value={couponCode}
            onChange={(e) => {
              setCouponCode(e.target.value.toUpperCase());
              setError("");
            }}
            onKeyPress={handleKeyPress}
            placeholder="Enter coupon code"
            className="h-10 rounded-xl border-slate-200 bg-slate-50 text-sm uppercase"
            disabled={validating}
          />
          {error && (
            <p className="text-xs text-red-600 mt-1">{error}</p>
          )}
        </div>
        <Button
          onClick={validateCoupon}
          disabled={!couponCode.trim() || validating}
          variant="outline"
          className="h-10 rounded-xl px-4"
        >
          {validating ? (
            <RefreshCw className="h-4 w-4 animate-spin" />
          ) : (
            "Apply"
          )}
        </Button>
      </div>

      <div className="text-xs text-slate-500">
        <p>• Student discount: Use code STUDENT40 for 40% off</p>
        <p>• First-time users: Use code WELCOME20 for 20% off</p>
      </div>
    </div>
  );
}