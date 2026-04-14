"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Navbar from "@/components/layout/Navbar";
import PageContainer from "@/components/layout/PageContainer";
import AuthGuard from "@/components/auth/AuthGuard";
import { Button } from "@/components/ui/button";
import api from "@/lib/api";
import { ArrowLeft, Download, CheckCircle2 } from "lucide-react";
import { getToken } from "@/lib/storage";
import { toast } from "@/lib/toast";

type Invoice = {
  invoiceId: string; date: string; sessionDate: string; sessionTime: string;
  duration: number; mode: string; patient: string; doctor: string; doctorCategory: string;
  amount: number; currency: string; tax: number; total: number;
  paymentStatus: string; paymentMethod: string; platform: string;
};

export default function InvoicePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get(`/bookings/${id}/invoice`);
        setInvoice(res.data.data.invoice);
      } catch { router.push("/bookings"); }
      finally { setLoading(false); }
    };
    if (id) load();
  }, [id, router]);

  const handleDownload = async () => {
    try {
      const token = getToken();
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"}/bookings/${id}/invoice/download`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Download failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = `invoice-${invoice?.invoiceId}.pdf`; a.click();
      // Defer revocation — immediate revoke can cancel the download on some browsers
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    } catch {
      toast.error("PDF download failed. Please try again.");
    }
  };

  if (loading) return (
    <AuthGuard>
      <main className="min-h-screen bg-slate-50/50"><Navbar />
        <PageContainer><div className="py-16 flex justify-center"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div></PageContainer>
      </main>
    </AuthGuard>
  );

  if (!invoice) return null;

  return (
    <AuthGuard>
      <main className="min-h-screen bg-slate-50/50 pb-16">
        <Navbar />
        <PageContainer>
          <div className="mx-auto max-w-lg py-6">
            <button onClick={() => router.back()} className="mb-5 inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-700" style={{ fontWeight: 500 }}>
              <ArrowLeft className="h-3.5 w-3.5" /> Back
            </button>

            {/* Invoice card */}
            <div className="card overflow-hidden">
              {/* Header */}
              <div className="gradient-brand p-6 text-white">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs opacity-80 uppercase tracking-wider" style={{ fontWeight: 600 }}>Tax Invoice</p>
                    <p className="text-lg mt-0.5" style={{ fontWeight: 800 }}>{invoice.invoiceId}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs opacity-80">MindGuard Care</p>
                    <p className="text-xs opacity-60">{new Date(invoice.date).toLocaleDateString("en-IN")}</p>
                  </div>
                </div>
              </div>

              <div className="p-6 space-y-5">
                {/* Parties */}
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <p className="text-[10px] text-slate-400 uppercase tracking-wider mb-1" style={{ fontWeight: 600 }}>Patient</p>
                    <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>{invoice.patient}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-400 uppercase tracking-wider mb-1" style={{ fontWeight: 600 }}>Therapist</p>
                    <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>{invoice.doctor}</p>
                    <p className="text-xs text-slate-400 capitalize">{invoice.doctorCategory?.replace("_", " ")}</p>
                  </div>
                </div>

                {/* Session details */}
                <div className="rounded-xl bg-slate-50 border border-slate-100 p-4">
                  <p className="text-[10px] text-slate-400 uppercase tracking-wider mb-3" style={{ fontWeight: 600 }}>Session Details</p>
                  <div className="space-y-1.5">
                    {[
                      { label: "Date", value: invoice.sessionDate },
                      { label: "Time", value: invoice.sessionTime },
                      { label: "Duration", value: `${invoice.duration} minutes` },
                      { label: "Mode", value: invoice.mode },
                    ].map(r => (
                      <div key={r.label} className="flex justify-between text-xs">
                        <span className="text-slate-500">{r.label}</span>
                        <span className="text-slate-900 capitalize" style={{ fontWeight: 600 }}>{r.value}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Billing */}
                <div>
                  <p className="text-[10px] text-slate-400 uppercase tracking-wider mb-3" style={{ fontWeight: 600 }}>Billing</p>
                  <div className="space-y-2">
                    <div className="flex justify-between text-xs text-slate-600">
                      <span>Session fee ({invoice.duration} min)</span>
                      <span style={{ fontWeight: 600 }}>₹{invoice.amount}</span>
                    </div>
                    <div className="flex justify-between text-xs text-slate-500">
                      <span>GST @ 18%</span>
                      <span>₹{invoice.tax}</span>
                    </div>
                    <div className="flex justify-between border-t border-slate-200 pt-2 text-sm text-slate-900">
                      <span style={{ fontWeight: 700 }}>Total Amount</span>
                      <span style={{ fontWeight: 900 }}>₹{invoice.total}</span>
                    </div>
                  </div>
                </div>

                {/* Payment status */}
                <div className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                  <div>
                    <p className="text-xs text-emerald-700" style={{ fontWeight: 700 }}>Payment {invoice.paymentStatus}</p>
                    <p className="text-[10px] text-emerald-600 capitalize">{invoice.paymentMethod}</p>
                  </div>
                </div>

                <Button onClick={handleDownload} variant="outline" className="w-full h-10 rounded-xl text-sm border-slate-200 gap-2" style={{ fontWeight: 600 }}>
                  <Download className="h-4 w-4" /> Download Invoice
                </Button>

                <p className="text-center text-[10px] text-slate-400">This is a computer-generated invoice. No signature required.</p>
              </div>
            </div>
          </div>
        </PageContainer>
      </main>
    </AuthGuard>
  );
}
