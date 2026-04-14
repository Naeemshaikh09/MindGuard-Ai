"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Navbar from "@/components/layout/Navbar";
import PageContainer from "@/components/layout/PageContainer";
import AuthGuard from "@/components/auth/AuthGuard";
import { Button } from "@/components/ui/button";
import api from "@/lib/api";
import { toast } from "@/lib/toast";
import { ClipboardList, CheckCircle2, ArrowLeft } from "lucide-react";
import Link from "next/link";

export default function IntakeFormPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [form, setForm] = useState({
    primaryConcern: "",
    therapyGoals: "",
    currentMedications: "none",
    previousDiagnoses: "",
    previousTherapy: false,
    previousTherapyDetails: "",
    sleepPattern: "fair",
    exerciseFrequency: "rarely",
    substanceUse: "none",
    emergencyContactName: "",
    emergencyContactPhone: "",
    consentToRecord: false,
    additionalNotes: "",
  });

  useEffect(() => {
    api.get(`/intake/${id}`).then(r => {
      if (r.data.data.form) setForm(f => ({ ...f, ...r.data.data.form }));
    }).catch(() => {});
  }, [id]);

  const set = (key: string, value: any) => setForm(f => ({ ...f, [key]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post(`/intake/${id}`, form);
      setSaved(true);
      toast.success("Intake form submitted! Your therapist will review it before the session.");
      setTimeout(() => router.push("/bookings"), 2000);
    } catch { toast.error("Failed to save. Please try again."); }
    finally { setSaving(false); }
  };

  if (saved) return (
    <AuthGuard>
      <main className="min-h-screen bg-slate-50/50">
        <Navbar />
        <PageContainer>
          <div className="flex min-h-[70vh] items-center justify-center">
            <div className="card p-10 text-center max-w-sm w-full">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50">
                <CheckCircle2 className="h-7 w-7 text-emerald-500" />
              </div>
              <h2 className="text-lg text-slate-900 mb-2" style={{ fontWeight: 800 }}>Form Submitted!</h2>
              <p className="text-sm text-slate-500">Your therapist will review this before your session.</p>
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
          <div className="py-6 max-w-xl mx-auto">
            <Link href="/bookings" className="mb-5 inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-700">
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Sessions
            </Link>

            <div className="flex items-center gap-3 mb-5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl gradient-brand">
                <ClipboardList className="h-5 w-5 text-white" />
              </div>
              <div>
                <h1 className="text-lg text-slate-900" style={{ fontWeight: 800 }}>Pre-Session Intake Form</h1>
                <p className="text-xs text-slate-500">Help your therapist prepare for your session</p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Primary concern */}
              <div className="card p-5">
                <p className="text-sm text-slate-900 mb-3" style={{ fontWeight: 700 }}>What brings you here?</p>
                <textarea value={form.primaryConcern} onChange={e => set("primaryConcern", e.target.value)} rows={3}
                  maxLength={1000}
                  placeholder="Describe what you'd like to work on in this session..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-primary resize-none" />
              </div>

              {/* Goals */}
              <div className="card p-5">
                <p className="text-sm text-slate-900 mb-3" style={{ fontWeight: 700 }}>What are your therapy goals?</p>
                <textarea value={form.therapyGoals} onChange={e => set("therapyGoals", e.target.value)} rows={2}
                  maxLength={500}
                  placeholder="What would you like to achieve through therapy?"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-primary resize-none" />
              </div>

              {/* Medical */}
              <div className="card p-5 space-y-4">
                <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>Medical Background</p>
                <div>
                  <label className="mb-1.5 block text-xs text-slate-600" style={{ fontWeight: 600 }}>Current medications <span className="text-slate-400">(or "none")</span></label>
                  <input value={form.currentMedications} onChange={e => set("currentMedications", e.target.value)}
                    placeholder="List any medications you're currently taking"
                    maxLength={500}
                    className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:border-primary" />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs text-slate-600" style={{ fontWeight: 600 }}>Previous diagnoses <span className="text-slate-400">(optional)</span></label>
                  <input value={form.previousDiagnoses} onChange={e => set("previousDiagnoses", e.target.value)}
                    placeholder="Any previous mental health diagnoses"
                    maxLength={500}
                    className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:border-primary" />
                </div>
              </div>

              {/* Previous therapy */}
              <div className="card p-5 space-y-3">
                <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>Previous Therapy</p>
                <div className="flex gap-3">
                  {[{ val: false, label: "No, first time" }, { val: true, label: "Yes, I have" }].map(opt => (
                    <button key={String(opt.val)} type="button" onClick={() => set("previousTherapy", opt.val)}
                      className={`flex-1 rounded-xl border py-2.5 text-sm transition-all ${form.previousTherapy === opt.val ? "border-primary bg-primary/5 text-primary" : "border-slate-200 bg-white text-slate-600"}`}
                      style={{ fontWeight: form.previousTherapy === opt.val ? 700 : 500 }}>
                      {opt.label}
                    </button>
                  ))}
                </div>
                {form.previousTherapy && (
                  <textarea value={form.previousTherapyDetails} onChange={e => set("previousTherapyDetails", e.target.value)} rows={2}
                    maxLength={500}
                    placeholder="Brief details about previous therapy..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-primary resize-none" />
                )}
              </div>

              {/* Lifestyle */}
              <div className="card p-5 space-y-4">
                <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>Lifestyle</p>
                <div>
                  <label className="mb-2 block text-xs text-slate-600" style={{ fontWeight: 600 }}>Sleep quality</label>
                  <div className="flex gap-2">
                    {[{ val: "good", label: "Good" }, { val: "fair", label: "Fair" }, { val: "poor", label: "Poor" }].map(opt => (
                      <button key={opt.val} type="button" onClick={() => set("sleepPattern", opt.val)}
                        className={`flex-1 rounded-xl border py-2 text-xs transition-all ${form.sleepPattern === opt.val ? "border-primary bg-primary/5 text-primary" : "border-slate-200 bg-white text-slate-600"}`}
                        style={{ fontWeight: form.sleepPattern === opt.val ? 700 : 500 }}>
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="mb-2 block text-xs text-slate-600" style={{ fontWeight: 600 }}>Exercise frequency</label>
                  <div className="flex gap-2">
                    {[{ val: "daily", label: "Daily" }, { val: "weekly", label: "Weekly" }, { val: "rarely", label: "Rarely" }, { val: "never", label: "Never" }].map(opt => (
                      <button key={opt.val} type="button" onClick={() => set("exerciseFrequency", opt.val)}
                        className={`flex-1 rounded-xl border py-2 text-xs transition-all ${form.exerciseFrequency === opt.val ? "border-primary bg-primary/5 text-primary" : "border-slate-200 bg-white text-slate-600"}`}
                        style={{ fontWeight: form.exerciseFrequency === opt.val ? 700 : 500 }}>
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Emergency contact */}
              <div className="card p-5 space-y-3">
                <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>Emergency Contact <span className="text-slate-400 text-xs">(optional)</span></p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <input value={form.emergencyContactName} onChange={e => set("emergencyContactName", e.target.value)}
                    placeholder="Contact name"
                    maxLength={100}
                    className="h-9 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:border-primary" />
                  <input value={form.emergencyContactPhone} onChange={e => set("emergencyContactPhone", e.target.value)}
                    placeholder="+91 XXXXX XXXXX"
                    maxLength={20}
                    className="h-9 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:border-primary" />
                </div>
              </div>

              {/* Consent */}
              <div className="card p-5">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input type="checkbox" checked={form.consentToRecord} onChange={e => set("consentToRecord", e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-primary" />
                  <div>
                    <p className="text-xs text-slate-700" style={{ fontWeight: 600 }}>I consent to AI-assisted session notes</p>
                    <p className="text-[10px] text-slate-400">The AI will generate session notes to help your therapist. You can opt out anytime.</p>
                  </div>
                </label>
              </div>

              {/* Additional notes */}
              <div className="card p-5">
                <label className="mb-2 block text-xs text-slate-600" style={{ fontWeight: 600 }}>Anything else you'd like your therapist to know?</label>
                <textarea value={form.additionalNotes} onChange={e => set("additionalNotes", e.target.value)} rows={3}
                  maxLength={1000}
                  placeholder="Any additional context that might help..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-primary resize-none" />
              </div>

              <Button type="submit" disabled={saving}
                className="w-full h-11 rounded-xl text-sm gradient-brand border-0 shadow-brand hover:opacity-90" style={{ fontWeight: 700 }}>
                {saving ? "Saving..." : "Submit Intake Form"}
              </Button>
            </form>
          </div>
        </PageContainer>
      </main>
    </AuthGuard>
  );
}
