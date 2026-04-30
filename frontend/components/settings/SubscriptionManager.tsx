"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import api from "@/lib/api";
import { toast } from "@/lib/toast";
import { 
  CreditCard, 
  Calendar, 
  CheckCircle, 
  XCircle, 
  AlertTriangle,
  Zap,
  Shield,
  Heart,
  RefreshCw,
  Download,
  ExternalLink
} from "lucide-react";

type Subscription = {
  _id: string;
  plan: string;
  status: string;
  billingCycle?: string;
  amount?: number;
  startDate?: string;
  endDate?: string;
  autoRenew?: boolean;
  cancelledAt?: string;
  cancelReason?: string;
  paymentMethod?: string;
  razorpaySubscriptionId?: string;
  lastRenewedAt?: string;
};

type Usage = {
  dailyMessages: number;
  monthlyJournal: number;
  monthlyAssessments: number;
};

const PLAN_CONFIG = {
  free: {
    name: "Free",
    icon: Heart,
    color: "text-slate-600",
    bg: "bg-slate-50",
    border: "border-slate-200",
    features: ["20 AI chats/day", "Mood tracking", "5 journal entries/month", "Basic assessments"],
    limits: { dailyMessages: 20, monthlyJournal: 5, monthlyAssessments: 3 }
  },
  plus: {
    name: "Plus",
    icon: Zap,
    color: "text-violet-600",
    bg: "bg-violet-50",
    border: "border-violet-200",
    features: ["Unlimited AI chat", "Advanced analytics", "Unlimited journal", "Priority support"],
    limits: { dailyMessages: -1, monthlyJournal: -1, monthlyAssessments: -1 }
  },
  care: {
    name: "Care",
    icon: Shield,
    color: "text-sky-600",
    bg: "bg-sky-50",
    border: "border-sky-200",
    features: ["Everything in Plus", "1 therapy session/month", "Crisis support 24/7", "Family account"],
    limits: { dailyMessages: -1, monthlyJournal: -1, monthlyAssessments: -1 }
  }
};

const STATUS_CONFIG = {
  active: { label: "Active", color: "text-emerald-600", bg: "bg-emerald-50", icon: CheckCircle },
  cancelled: { label: "Cancelled", color: "text-red-600", bg: "bg-red-50", icon: XCircle },
  expired: { label: "Expired", color: "text-red-600", bg: "bg-red-50", icon: XCircle },
  past_due: { label: "Past Due", color: "text-amber-600", bg: "bg-amber-50", icon: AlertTriangle },
  trial: { label: "Trial", color: "text-blue-600", bg: "bg-blue-50", icon: CheckCircle }
};

export default function SubscriptionManager() {
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [usage, setUsage] = useState<Usage | null>(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);
  const [reactivating, setReactivating] = useState(false);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [subRes, usageRes] = await Promise.all([
        api.get("/subscription/my"),
        api.get("/analytics/usage").catch(() => ({ data: { data: { dailyMessages: 0, monthlyJournal: 0, monthlyAssessments: 0 } } }))
      ]);
      
      setSubscription(subRes.data.data.subscription);
      setUsage(usageRes.data.data);
    } catch (error) {
      console.error("Failed to load subscription data:", error);
      toast.error("Failed to load subscription information");
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = async () => {
    setCancelling(true);
    try {
      await api.post("/subscription/cancel", { reason: "User requested cancellation" });
      await loadData();
      toast.success("Subscription cancelled. You'll keep access until the end of your billing period.");
      setShowCancelConfirm(false);
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "Failed to cancel subscription");
    } finally {
      setCancelling(false);
    }
  };

  const handleReactivate = async () => {
    setReactivating(true);
    try {
      // For reactivation, we redirect to upgrade page
      window.location.href = "/upgrade";
    } catch (error: any) {
      toast.error("Failed to reactivate subscription");
    } finally {
      setReactivating(false);
    }
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return "N/A";
    return new Date(dateString).toLocaleDateString("en-IN", {
      year: "numeric",
      month: "short",
      day: "numeric"
    });
  };

  const formatAmount = (amount?: number, cycle?: string) => {
    if (!amount) return "Free";
    return `₹${amount.toLocaleString()}/${cycle === "annual" ? "year" : "month"}`;
  };

  const getUsagePercentage = (current: number, limit: number) => {
    if (limit === -1) return 0; // Unlimited
    return Math.min((current / limit) * 100, 100);
  };

  const getUsageColor = (percentage: number) => {
    if (percentage >= 90) return "bg-red-500";
    if (percentage >= 75) return "bg-amber-500";
    return "bg-emerald-500";
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <RefreshCw className="h-6 w-6 animate-spin text-slate-400" />
      </div>
    );
  }

  if (!subscription) {
    return (
      <div className="text-center py-8">
        <p className="text-sm text-slate-500 mb-4">No subscription found</p>
        <Button onClick={loadData} variant="outline" size="sm">
          <RefreshCw className="h-4 w-4 mr-2" />
          Retry
        </Button>
      </div>
    );
  }

  const planConfig = PLAN_CONFIG[subscription.plan as keyof typeof PLAN_CONFIG];
  const statusConfig = STATUS_CONFIG[subscription.status as keyof typeof STATUS_CONFIG];
  const PlanIcon = planConfig?.icon || Heart;
  const StatusIcon = statusConfig?.icon || CheckCircle;

  return (
    <div className="space-y-6">
      {/* Current Plan Card */}
      <div className="card p-6">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-xl ${planConfig?.bg || "bg-slate-50"}`}>
              <PlanIcon className={`h-5 w-5 ${planConfig?.color || "text-slate-600"}`} />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900 capitalize">
                {subscription.plan} Plan
              </h3>
              <p className="text-sm text-slate-500">
                {formatAmount(subscription.amount, subscription.billingCycle)}
              </p>
            </div>
          </div>
          <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full ${statusConfig?.bg || "bg-slate-50"}`}>
            <StatusIcon className={`h-3.5 w-3.5 ${statusConfig?.color || "text-slate-600"}`} />
            <span className={`text-xs font-semibold ${statusConfig?.color || "text-slate-600"}`}>
              {statusConfig?.label || subscription.status}
            </span>
          </div>
        </div>

        {/* Plan Features */}
        <div className="mb-4">
          <p className="text-sm font-semibold text-slate-700 mb-2">Included features:</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {planConfig?.features.map((feature, index) => (
              <div key={index} className="flex items-center gap-2 text-sm text-slate-600">
                <CheckCircle className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                {feature}
              </div>
            ))}
          </div>
        </div>

        {/* Billing Info */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-100">
          <div className="flex items-center gap-2 text-sm">
            <Calendar className="h-4 w-4 text-slate-400" />
            <span className="text-slate-500">Started:</span>
            <span className="font-medium text-slate-700">{formatDate(subscription.startDate)}</span>
          </div>
          {subscription.endDate && (
            <div className="flex items-center gap-2 text-sm">
              <Calendar className="h-4 w-4 text-slate-400" />
              <span className="text-slate-500">
                {subscription.status === "cancelled" ? "Ends:" : "Renews:"}
              </span>
              <span className="font-medium text-slate-700">{formatDate(subscription.endDate)}</span>
            </div>
          )}
        </div>
      </div>

      {/* Usage Limits (Free Plan Only) */}
      {subscription.plan === "free" && usage && (
        <div className="card p-6">
          <h3 className="text-lg font-bold text-slate-900 mb-4">Usage This Period</h3>
          <div className="space-y-4">
            {/* Daily Messages */}
            <div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-medium text-slate-700">AI Chat Messages</span>
                <span className="text-sm text-slate-500">
                  {usage.dailyMessages} / {planConfig?.limits.dailyMessages} today
                </span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2">
                <div 
                  className={`h-2 rounded-full transition-all ${getUsageColor(getUsagePercentage(usage.dailyMessages, planConfig?.limits.dailyMessages || 20))}`}
                  style={{ width: `${getUsagePercentage(usage.dailyMessages, planConfig?.limits.dailyMessages || 20)}%` }}
                />
              </div>
            </div>

            {/* Monthly Journal */}
            <div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-medium text-slate-700">Journal Entries</span>
                <span className="text-sm text-slate-500">
                  {usage.monthlyJournal} / {planConfig?.limits.monthlyJournal} this month
                </span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2">
                <div 
                  className={`h-2 rounded-full transition-all ${getUsageColor(getUsagePercentage(usage.monthlyJournal, planConfig?.limits.monthlyJournal || 5))}`}
                  style={{ width: `${getUsagePercentage(usage.monthlyJournal, planConfig?.limits.monthlyJournal || 5)}%` }}
                />
              </div>
            </div>

            {/* Monthly Assessments */}
            <div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-medium text-slate-700">Assessments</span>
                <span className="text-sm text-slate-500">
                  {usage.monthlyAssessments} / {planConfig?.limits.monthlyAssessments} this month
                </span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2">
                <div 
                  className={`h-2 rounded-full transition-all ${getUsageColor(getUsagePercentage(usage.monthlyAssessments, planConfig?.limits.monthlyAssessments || 3))}`}
                  style={{ width: `${getUsagePercentage(usage.monthlyAssessments, planConfig?.limits.monthlyAssessments || 3)}%` }}
                />
              </div>
            </div>
          </div>

          {/* Upgrade CTA */}
          <div className="mt-4 p-4 bg-gradient-to-r from-violet-50 to-sky-50 rounded-xl border border-violet-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-slate-900">Need more?</p>
                <p className="text-xs text-slate-600">Upgrade for unlimited access</p>
              </div>
              <Button 
                onClick={() => window.location.href = "/upgrade"}
                size="sm"
                className="bg-gradient-to-r from-violet-600 to-sky-600 hover:from-violet-700 hover:to-sky-700 text-white border-0"
              >
                Upgrade
                <ExternalLink className="h-3.5 w-3.5 ml-1" />
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Payment Method */}
      {subscription.plan !== "free" && (
        <div className="card p-6">
          <h3 className="text-lg font-bold text-slate-900 mb-4">Payment Method</h3>
          <div className="flex items-center gap-3">
            <div className="p-2 bg-slate-50 rounded-xl">
              <CreditCard className="h-5 w-5 text-slate-600" />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-700 capitalize">
                {subscription.paymentMethod || "Not specified"}
              </p>
              <p className="text-xs text-slate-500">
                Auto-renewal: {subscription.autoRenew ? "Enabled" : "Disabled"}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="card p-6">
        <h3 className="text-lg font-bold text-slate-900 mb-4">Manage Subscription</h3>
        <div className="flex flex-col sm:flex-row gap-3">
          {subscription.plan === "free" ? (
            <Button 
              onClick={() => window.location.href = "/upgrade"}
              className="bg-gradient-to-r from-violet-600 to-sky-600 hover:from-violet-700 hover:to-sky-700 text-white border-0"
            >
              <Zap className="h-4 w-4 mr-2" />
              Upgrade Plan
            </Button>
          ) : (
            <>
              {subscription.status === "active" ? (
                <>
                  <Button 
                    onClick={() => window.location.href = "/upgrade"}
                    variant="outline"
                  >
                    <Zap className="h-4 w-4 mr-2" />
                    Change Plan
                  </Button>
                  <Button 
                    onClick={() => setShowCancelConfirm(true)}
                    variant="outline"
                    className="text-red-600 border-red-200 hover:bg-red-50"
                  >
                    <XCircle className="h-4 w-4 mr-2" />
                    Cancel Subscription
                  </Button>
                </>
              ) : subscription.status === "cancelled" ? (
                <Button 
                  onClick={handleReactivate}
                  disabled={reactivating}
                  className="bg-gradient-to-r from-violet-600 to-sky-600 hover:from-violet-700 hover:to-sky-700 text-white border-0"
                >
                  {reactivating ? (
                    <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <CheckCircle className="h-4 w-4 mr-2" />
                  )}
                  Reactivate Subscription
                </Button>
              ) : (
                <Button 
                  onClick={() => window.location.href = "/upgrade"}
                  className="bg-gradient-to-r from-violet-600 to-sky-600 hover:from-violet-700 hover:to-sky-700 text-white border-0"
                >
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Renew Subscription
                </Button>
              )}
            </>
          )}
          
          <Button 
            onClick={() => window.location.href = "/pricing"}
            variant="outline"
          >
            <ExternalLink className="h-4 w-4 mr-2" />
            View All Plans
          </Button>
        </div>
      </div>

      {/* Cancel Confirmation Modal */}
      {showCancelConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-red-50">
                <XCircle className="h-6 w-6 text-red-600" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">Cancel Subscription?</h3>
              <p className="text-sm text-slate-600">
                You'll keep access to all {subscription.plan} features until{" "}
                <span className="font-semibold">{formatDate(subscription.endDate)}</span>.
                No refund will be provided for the remaining time.
              </p>
            </div>
            <div className="flex gap-3">
              <Button 
                onClick={handleCancel}
                disabled={cancelling}
                className="flex-1 bg-red-600 hover:bg-red-700 text-white border-0"
              >
                {cancelling ? (
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <XCircle className="h-4 w-4 mr-2" />
                )}
                Yes, Cancel
              </Button>
              <Button 
                onClick={() => setShowCancelConfirm(false)}
                variant="outline"
                className="flex-1"
              >
                Keep Plan
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}