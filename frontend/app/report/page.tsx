"use client";

import { useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Navbar from "@/components/layout/Navbar";
import PageContainer from "@/components/layout/PageContainer";
import AuthGuard from "@/components/auth/AuthGuard";
import { Button } from "@/components/ui/button";
import api from "@/lib/api";
import { Flag, CheckCircle2, ArrowLeft } from "lucide-react";
import { toast } from "@/lib/toast";

const REPORT_TYPES = [
  { id: "inappropriate_content", label: "Inappropriate Content" },
  { id: "harassment", label: "Harassment or Abuse" },
  { id: "spam", label: "Spam" },
  { id: "unprofessional_conduct", label: "Unprofessional Conduct" },
  { id: "safety_concern", label: "Safety Concern" },
  { id: "other", label: "Other" },
];

export default function ReportPage() {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div>}>
      <ReportContent />
    </Suspense>
  );
}

function ReportContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const doctorId = searchParams.get("doctorId");
  const userId = searchParams.get("userId");
  const bookingId = searchParams.get("bookingId");

  const [reportType, setReportType] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async () => {
    if (!reportType) return;
    setSubmitting(true);
    // Sanitize IDs from URL — only pass valid-looking ObjectIds
    const isValidId = (id: string | null) => id && /^[0-9a-fA-F]{24}$/.test(id);
    try {
      await api.post("/doctor/reports/create", {
        reportType,
        description,
        reportedDoctor: isValidId(doctorId) ? doctorId : undefined,
        reportedUser: isValidId(userId) ? userId : undefined,
        bookingId: isValidId(bookingId) ? bookingId : undefined,
      });
      setSubmitted(true);
    } catch { toast.error("Failed to submit report. Please try again."); }
    finally { setSubmitting(false); }
  };

  if (submitted) return (
    <AuthGuard>
      <main className="min-h-screen bg-slate-50/50">
        <Navbar />
        <PageContainer>
          <div className="flex min-h-[70vh] items-center justify-center">
            <div className="card p-10 text-center max-w-sm w-full">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50">
                <CheckCircle2 className="h-7 w-7 text-emerald-500" />
              </div>
              <h2 className="text-lg text-slate-900 mb-2" style={{ fontWeight: 800 }}>Report Submitted</h2>
              <p className="text-sm text-slate-500 mb-6">Our team will review your report within 24 hours. Thank you for helping keep MindGuard safe.</p>
              <Button onClick={() => router.back()} className="w-full h-10 rounded-xl text-sm gradient-brand border-0 shadow-brand hover:opacity-90" style={{ fontWeight: 700 }}>
                Go Back
              </Button>
            </div>
          </div>
        </PageContainer>
      </main>
    </AuthGuard>
  );

  return (
    <AuthGuard>
      <main className="min-h-screen bg-slate-50/50 pb-16">
        <Navbar />
        <PageContainer>
          <div className="py-6 max-w-lg mx-auto">
            <button onClick={() => router.back()} className="mb-5 inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-700">
              <ArrowLeft className="h-3.5 w-3.5" /> Back
            </button>

            <div className="card p-6">
              <div className="flex items-center gap-3 mb-5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-50">
                  <Flag className="h-5 w-5 text-red-500" />
                </div>
                <div>
                  <h1 className="text-base text-slate-900" style={{ fontWeight: 800 }}>Submit a Report</h1>
                  <p className="text-xs text-slate-500">Help us keep MindGuard safe for everyone.</p>
                </div>
              </div>

              {/* Report type */}
              <div className="mb-5">
                <label className="mb-3 block text-xs text-slate-700 uppercase tracking-wide" style={{ fontWeight: 600 }}>What are you reporting?</label>
                <div className="space-y-2">
                  {REPORT_TYPES.map(t => (
                    <button key={t.id} type="button" onClick={() => setReportType(t.id)}
                      className={`w-full flex items-center justify-between rounded-xl border px-4 py-3 text-sm transition-all ${
                        reportType === t.id ? "border-primary bg-primary/5 text-primary" : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                      }`} style={{ fontWeight: reportType === t.id ? 700 : 500 }}>
                      <span>{t.label}</span>
                      {reportType === t.id && <CheckCircle2 className="h-4 w-4" />}
                    </button>
                  ))}
                </div>
              </div>

              {/* Description */}
              <div className="mb-6">
                <label className="mb-1.5 block text-xs text-slate-700 uppercase tracking-wide" style={{ fontWeight: 600 }}>
                  Additional details <span className="text-slate-400 normal-case">(optional)</span>
                </label>
                <textarea value={description} onChange={e => setDescription(e.target.value)} rows={4}
                  maxLength={1000}
                  placeholder="Describe what happened..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-primary focus:bg-white resize-none transition-colors" />
              </div>

              <Button onClick={handleSubmit} disabled={!reportType || submitting}
                className="w-full h-10 rounded-xl text-sm gradient-brand border-0 shadow-brand hover:opacity-90 disabled:opacity-40" style={{ fontWeight: 700 }}>
                {submitting ? "Submitting..." : "Submit Report"}
              </Button>

              <p className="text-center text-xs text-slate-400 mt-3">
                Reports are reviewed within 24 hours. False reports may result in account action.
              </p>
            </div>
          </div>
        </PageContainer>
      </main>
    </AuthGuard>
  );
}
