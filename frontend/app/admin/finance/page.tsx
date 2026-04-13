"use client";
// Revenue & Finance
// Spec: admin-console/requirements.md — Requirement 9
import { useEffect, useState, useCallback } from "react";
import api from "@/lib/api";
import { toast } from "@/lib/toast";
import { DollarSign, RefreshCw } from "lucide-react";
import MetricTile from "../components/MetricTile";
import SkeletonPanel from "../components/SkeletonPanel";
import ErrorPanel from "../components/ErrorPanel";
import ConfirmDialog from "../components/ConfirmDialog";

type RevenueData = { grossAllTime: number; commissionAllTime: number; netDoctorsAllTime: number; totalRefunds: number; netPlatformRevenue: number; grossThisMonth: number; commissionThisMonth: number; grossLastMonth: number };
type PayoutDoctor = { _id: string; name: string; category: string; payoutLedger: { pendingPayout: number; completedPayout: number; lastPayoutDate?: string; lastPayoutAmount?: number }; payoutStatus: string };
type Coupon = { _id: string; code: string; discountType: string; discountValue: number; usedCount: number; maxUses: number; isActive: boolean; expiresAt?: string; description?: string };

const REFRESH = 120_000;

export default function FinancePage() {
  const [revenue, setRevenue] = useState<RevenueData | null>(null);
  const [payouts, setPayouts] = useState<PayoutDoctor[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [payoutDialog, setPayoutDialog] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [revRes, payRes, couRes] = await Promise.all([
        api.get("/admin/finance/revenue"),
        api.get("/admin/finance/payouts"),
        api.get("/admin/finance/coupons"),
      ]);
      setRevenue(revRes.data.data);
      setPayouts(payRes.data.data.doctors || []);
      setCoupons(couRes.data.data.coupons || []);
      setError("");
    } catch (e: any) {
      setError(e?.response?.data?.message || "Failed to load finance data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); const i = setInterval(load, REFRESH); return () => clearInterval(i); }, [load]);

  const processPayout = async (doctorId: string, reason: string) => {
    try {
      await api.post(`/admin/finance/payouts/${doctorId}/process`, { reason });
      toast.success("Payout processed.");
      setPayoutDialog(null);
      load();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "Failed to process payout.");
    }
  };

  const deactivateCoupon = async (id: string) => {
    try { await api.put(`/admin/finance/coupons/${id}/deactivate`); toast.success("Coupon deactivated."); load(); }
    catch { toast.error("Failed."); }
  };

  if (loading) return <SkeletonPanel rows={6} />;
  if (error) return <ErrorPanel message={error} onRetry={load} />;

  return (
    <div className="space-y-6" data-testid="admin-finance-page">
      {payoutDialog && (
        <ConfirmDialog
          title="Process Payout"
          description="Confirm payout to doctor. Bank details are masked for security."
          requireReason={false}
          requireConfirmPhrase="CONFIRM"
          onConfirm={(r) => processPayout(payoutDialog, r)}
          onCancel={() => setPayoutDialog(null)}
          confirmLabel="Process Payout"
          destructive={false}
        />
      )}

      <div className="flex items-center justify-between">
        <h1 className="text-lg text-slate-900" style={{ fontWeight: 800 }}>Revenue & Finance</h1>
        <button onClick={load} className="flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-600 hover:bg-slate-50">
          <RefreshCw className="h-3.5 w-3.5" /> Refresh
        </button>
      </div>

      {/* Revenue summary — spec 9.1 */}
      {revenue && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <MetricTile label="Gross Revenue (All Time)" value={`₹${revenue.grossAllTime.toLocaleString("en-IN")}`} icon={<DollarSign className="h-4 w-4" />} colorClass="bg-emerald-50 text-emerald-600" />
          <MetricTile label="Platform Commission" value={`₹${revenue.commissionAllTime.toLocaleString("en-IN")}`} colorClass="bg-violet-50 text-violet-600" sub="20% of gross" />
          <MetricTile label="Net to Doctors" value={`₹${revenue.netDoctorsAllTime.toLocaleString("en-IN")}`} colorClass="bg-blue-50 text-blue-600" sub="80% of gross" />
          <MetricTile label="Total Refunds" value={`₹${revenue.totalRefunds.toLocaleString("en-IN")}`} colorClass="bg-red-50 text-red-600" />
          <MetricTile label="Net Platform Revenue" value={`₹${revenue.netPlatformRevenue.toLocaleString("en-IN")}`} colorClass="bg-emerald-50 text-emerald-600" sub="After refunds" />
          <MetricTile label="This Month (Gross)" value={`₹${revenue.grossThisMonth.toLocaleString("en-IN")}`} colorClass="bg-teal-50 text-teal-600" />
          <MetricTile label="This Month (Commission)" value={`₹${revenue.commissionThisMonth.toLocaleString("en-IN")}`} colorClass="bg-violet-50 text-violet-600" />
          <MetricTile label="Last Month (Gross)" value={`₹${revenue.grossLastMonth.toLocaleString("en-IN")}`} colorClass="bg-slate-50 text-slate-600" />
        </div>
      )}

      {/* Payout status — spec 9.3 */}
      <div className="rounded-2xl border border-slate-100 bg-white p-5">
        <p className="text-sm text-slate-900 mb-3" style={{ fontWeight: 700 }}>Pending Payouts ({payouts.length})</p>
        {payouts.length === 0 ? (
          <p className="text-xs text-slate-400">No pending payouts.</p>
        ) : (
          <div className="space-y-2">
            {payouts.map(d => (
              <div key={d._id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3">
                <div>
                  <p className="text-xs text-slate-900" style={{ fontWeight: 700 }}>{d.name}</p>
                  <p className="text-[10px] text-slate-500 capitalize">{d.category?.replace(/_/g, " ")} · Last payout: {d.payoutLedger.lastPayoutDate ? new Date(d.payoutLedger.lastPayoutDate).toLocaleDateString("en-IN") : "Never"}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm text-emerald-700" style={{ fontWeight: 900 }}>₹{d.payoutLedger.pendingPayout.toLocaleString("en-IN")}</span>
                  <button onClick={() => setPayoutDialog(d._id)}
                    className="rounded-xl bg-violet-600 px-3 py-1.5 text-[10px] text-white hover:bg-violet-700" style={{ fontWeight: 700 }}
                    data-testid={`payout-btn-${d._id}`}>
                    Process
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Coupon management — spec 9.8 */}
      <div className="rounded-2xl border border-slate-100 bg-white p-5">
        <p className="text-sm text-slate-900 mb-3" style={{ fontWeight: 700 }}>Coupons ({coupons.length})</p>
        {coupons.length === 0 ? (
          <p className="text-xs text-slate-400">No coupons.</p>
        ) : (
          <div className="space-y-2">
            {coupons.map(c => (
              <div key={c._id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3">
                <div>
                  <div className="flex items-center gap-2 mb-0.5">
                    <p className="text-xs text-slate-900 font-mono" style={{ fontWeight: 700 }}>{c.code}</p>
                    <span className={`rounded-full border px-2 py-0.5 text-[10px] ${c.isActive ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-red-200 bg-red-50 text-red-600"}`} style={{ fontWeight: 600 }}>
                      {c.isActive ? "Active" : "Inactive"}
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-500">
                    {c.discountType === "percent" ? `${c.discountValue}% off` : `₹${c.discountValue} off`}
                    {" · "}{c.usedCount}/{c.maxUses} used
                    {c.expiresAt && ` · Expires ${new Date(c.expiresAt).toLocaleDateString("en-IN")}`}
                  </p>
                </div>
                {c.isActive && (
                  <button onClick={() => deactivateCoupon(c._id)}
                    className="rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-[10px] text-red-700 hover:bg-red-100" style={{ fontWeight: 600 }}>
                    Deactivate
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
