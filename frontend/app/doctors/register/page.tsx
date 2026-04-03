"use client";

import { useState } from "react";
import Navbar from "@/components/layout/Navbar";
import PageContainer from "@/components/layout/PageContainer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import api from "@/lib/api";
import { CheckCircle2, ArrowRight, ArrowLeft } from "lucide-react";

type Step = 1 | 2 | 3 | 4;

const SPECIALIZATIONS = ["Anxiety", "Depression", "Trauma/PTSD", "Relationships", "Student Mental Health", "Workplace Stress", "Grief", "OCD", "Bipolar Disorder", "Addiction", "Women's Mental Health", "Child & Adolescent", "Career Anxiety", "Sleep Issues"];
const LANGUAGES = ["Hindi", "English", "Marathi", "Tamil", "Telugu", "Bengali", "Gujarati", "Punjabi", "Malayalam", "Kannada"];
const MODES = ["video", "audio", "chat"];
const DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];

export default function DoctorRegisterPage() {
  const [step, setStep] = useState<Step>(1);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [doctorId, setDoctorId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    name: "", email: "", phone: "", photo: "",
    category: "psychologist", degree: "", university: "", registrationNumber: "", issuingAuthority: "", yearsOfExperience: "0",
    bio: "", approachStyle: "", sessionExpectations: "",
    specializations: [] as string[], languages: ["Hindi", "English"], sessionModes: ["video"],
    sessionFees: { thirtyMin: "399", fortyFiveMin: "599", sixtyMin: "799" },
    availability: DAYS.slice(0, 5).map(day => ({ day, slots: ["10:00", "14:00"] })),
    bankDetails: { accountNumber: "", ifscCode: "", accountName: "", panNumber: "" },
  });

  const set = (key: string, value: any) => setForm(f => ({ ...f, [key]: value }));
  const toggleArr = (key: string, val: string) => {
    const arr = (form as any)[key] as string[];
    set(key, arr.includes(val) ? arr.filter(v => v !== val) : [...arr, val]);
  };

  const handleSubmit = async () => {
    setLoading(true); setError("");
    try {
      const res = await api.post("/doctors/register", {
        ...form,
        yearsOfExperience: Number(form.yearsOfExperience),
        sessionFees: { thirtyMin: Number(form.sessionFees.thirtyMin), fortyFiveMin: Number(form.sessionFees.fortyFiveMin), sixtyMin: Number(form.sessionFees.sixtyMin) },
      });
      setDoctorId(res.data.data.doctorId);
      setDone(true);
    } catch (e: any) {
      setError(e?.response?.data?.message || "Registration failed. Please try again.");
    } finally { setLoading(false); }
  };

  if (done) return (
    <main className="min-h-screen bg-slate-50/50">
      <Navbar />
      <PageContainer>
        <div className="mx-auto max-w-md py-16 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50">
            <CheckCircle2 className="h-8 w-8 text-emerald-500" />
          </div>
          <h1 className="mb-2 text-xl text-slate-900" style={{ fontWeight: 800 }}>Registration Submitted!</h1>
          <p className="text-sm text-slate-500 mb-4">Our team will review your profile within 2-3 business days. You&apos;ll receive an email once approved.</p>

          {/* Prompt to set up login password */}
          <div className="card p-5 text-left mb-5">
            <p className="text-sm text-slate-900 mb-1" style={{ fontWeight: 700 }}>Set up your login password</p>
            <p className="text-xs text-slate-500 mb-3">Create a password now so you can access your doctor dashboard once approved.</p>
            <a href={`/doctor-login?tab=setup&doctorId=${doctorId}&email=${encodeURIComponent(form.email)}`}>
              <Button className="w-full h-9 rounded-xl text-sm gradient-brand border-0 shadow-brand hover:opacity-90" style={{ fontWeight: 700 }}>
                Set Up Password →
              </Button>
            </a>
          </div>

          <Button variant="outline" onClick={() => window.location.href = "/"} className="h-10 rounded-xl px-8 text-sm border-slate-200" style={{ fontWeight: 600 }}>
            Go to Home
          </Button>
        </div>
      </PageContainer>
    </main>
  );

  return (
    <main className="min-h-screen bg-slate-50/50 pb-16">
      <Navbar />
      <PageContainer>
        <div className="mx-auto max-w-2xl py-6">
          <div className="mb-6">
            <h1 className="text-lg text-slate-900" style={{ fontWeight: 800 }}>Register as a Therapist</h1>
            <p className="text-xs text-slate-500">Join MindGuard Care and connect with patients who need your expertise.</p>
          </div>

          {/* Progress */}
          <div className="mb-6">
            <div className="flex items-center gap-2 mb-2">
              {[1,2,3,4].map(i => (
                <div key={i} className={`h-1.5 flex-1 rounded-full transition-all ${step >= i ? "bg-primary" : "bg-slate-200"}`} />
              ))}
            </div>
            <p className="text-xs text-slate-400" style={{ fontWeight: 500 }}>
              Step {step} of 4 — {["Personal Info", "Professional Details", "Session Setup", "Bank Details"][step - 1]}
            </p>
          </div>

          <div className="card p-6 space-y-4">
            {/* Step 1: Personal */}
            {step === 1 && (
              <>
                <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>Personal Information</p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs text-slate-700" style={{ fontWeight: 600 }}>Full Name *</label>
                    <Input value={form.name} onChange={e => set("name", e.target.value)} placeholder="Dr. Your Name" className="h-10 rounded-lg border-slate-200 bg-slate-50 text-sm focus:bg-white" />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs text-slate-700" style={{ fontWeight: 600 }}>Email *</label>
                    <Input type="email" value={form.email} onChange={e => set("email", e.target.value)} placeholder="doctor@example.com" className="h-10 rounded-lg border-slate-200 bg-slate-50 text-sm focus:bg-white" />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs text-slate-700" style={{ fontWeight: 600 }}>Phone</label>
                    <Input value={form.phone} onChange={e => set("phone", e.target.value)} placeholder="+91 98765 43210" className="h-10 rounded-lg border-slate-200 bg-slate-50 text-sm focus:bg-white" />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs text-slate-700" style={{ fontWeight: 600 }}>Category *</label>
                    <select value={form.category} onChange={e => set("category", e.target.value)}
                      className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:border-primary focus:bg-white">
                      <option value="counselor">Counselor</option>
                      <option value="psychologist">Psychologist</option>
                      <option value="clinical_psychologist">Clinical Psychologist</option>
                      <option value="psychiatrist">Psychiatrist</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs text-slate-700" style={{ fontWeight: 600 }}>Profile Photo URL <span className="text-slate-400">(optional)</span></label>
                  <Input value={form.photo} onChange={e => set("photo", e.target.value)}
                    placeholder="https://example.com/your-photo.jpg"
                    className="h-10 rounded-lg border-slate-200 bg-slate-50 text-sm focus:bg-white" />
                  <p className="mt-1 text-xs text-slate-400">Paste a direct link to your professional photo. Patients will see this on your profile.</p>
                  {form.photo && (
                    <div className="mt-2 flex items-center gap-2">
                      <img src={form.photo} alt="Preview" className="h-12 w-12 rounded-xl object-cover border border-slate-200" onError={e => (e.currentTarget.style.display = "none")} />
                      <span className="text-xs text-emerald-600" style={{ fontWeight: 500 }}>Preview loaded</span>
                    </div>
                  )}
                </div>
                <div>
                  <label className="mb-1.5 block text-xs text-slate-700" style={{ fontWeight: 600 }}>Languages Spoken</label>
                  <div className="flex flex-wrap gap-2">
                    {LANGUAGES.map(l => (
                      <button key={l} type="button" onClick={() => toggleArr("languages", l)}
                        className={`rounded-full px-3 py-1 text-xs transition-all ${form.languages.includes(l) ? "bg-primary text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}
                        style={{ fontWeight: 600 }}>{l}</button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* Step 2: Professional */}
            {step === 2 && (
              <>
                <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>Professional Details</p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs text-slate-700" style={{ fontWeight: 600 }}>Degree *</label>
                    <Input value={form.degree} onChange={e => set("degree", e.target.value)} placeholder="M.Phil Clinical Psychology" className="h-10 rounded-lg border-slate-200 bg-slate-50 text-sm focus:bg-white" />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs text-slate-700" style={{ fontWeight: 600 }}>University/Institute</label>
                    <Input value={form.university} onChange={e => set("university", e.target.value)} placeholder="NIMHANS, Bangalore" className="h-10 rounded-lg border-slate-200 bg-slate-50 text-sm focus:bg-white" />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs text-slate-700" style={{ fontWeight: 600 }}>Registration Number *</label>
                    <Input value={form.registrationNumber} onChange={e => set("registrationNumber", e.target.value)} placeholder="RCI/2020/12345" className="h-10 rounded-lg border-slate-200 bg-slate-50 text-sm focus:bg-white" />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs text-slate-700" style={{ fontWeight: 600 }}>Years of Experience</label>
                    <Input type="number" min="0" value={form.yearsOfExperience} onChange={e => set("yearsOfExperience", e.target.value)} className="h-10 rounded-lg border-slate-200 bg-slate-50 text-sm focus:bg-white" />
                  </div>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs text-slate-700" style={{ fontWeight: 600 }}>Bio (max 1000 chars)</label>
                  <textarea value={form.bio} onChange={e => set("bio", e.target.value)} rows={3} maxLength={1000}
                    placeholder="Tell patients about yourself, your approach, and what they can expect..."
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-primary focus:bg-white resize-none" />
                </div>
                <div>
                  <label className="mb-2 block text-xs text-slate-700" style={{ fontWeight: 600 }}>Specializations</label>
                  <div className="flex flex-wrap gap-2">
                    {SPECIALIZATIONS.map(s => (
                      <button key={s} type="button" onClick={() => toggleArr("specializations", s)}
                        className={`rounded-full px-3 py-1 text-xs transition-all ${form.specializations.includes(s) ? "bg-primary text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}
                        style={{ fontWeight: 600 }}>{s}</button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* Step 3: Session Setup */}
            {step === 3 && (
              <>
                <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>Session Setup</p>
                <div>
                  <label className="mb-2 block text-xs text-slate-700" style={{ fontWeight: 600 }}>Session Modes</label>
                  <div className="flex gap-2">
                    {MODES.map(m => (
                      <button key={m} type="button" onClick={() => toggleArr("sessionModes", m)}
                        className={`rounded-xl px-4 py-2 text-xs capitalize transition-all ${form.sessionModes.includes(m) ? "bg-primary text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}
                        style={{ fontWeight: 600 }}>{m}</button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="mb-2 block text-xs text-slate-700" style={{ fontWeight: 600 }}>Session Fees (₹)</label>
                  <div className="grid gap-3 sm:grid-cols-3">
                    {[{ key: "thirtyMin", label: "30 min" }, { key: "fortyFiveMin", label: "45 min" }, { key: "sixtyMin", label: "60 min" }].map(f => (
                      <div key={f.key}>
                        <label className="mb-1 block text-[10px] text-slate-400" style={{ fontWeight: 500 }}>{f.label}</label>
                        <Input type="number" value={(form.sessionFees as any)[f.key]}
                          onChange={e => set("sessionFees", { ...form.sessionFees, [f.key]: e.target.value })}
                          className="h-9 rounded-lg border-slate-200 bg-slate-50 text-sm focus:bg-white" />
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs text-slate-700" style={{ fontWeight: 600 }}>Approach Style</label>
                  <Input value={form.approachStyle} onChange={e => set("approachStyle", e.target.value)} placeholder="CBT + Mindfulness" className="h-10 rounded-lg border-slate-200 bg-slate-50 text-sm focus:bg-white" />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs text-slate-700" style={{ fontWeight: 600 }}>Session Expectations</label>
                  <Input value={form.sessionExpectations} onChange={e => set("sessionExpectations", e.target.value)} placeholder="What patients can expect from sessions..." className="h-10 rounded-lg border-slate-200 bg-slate-50 text-sm focus:bg-white" />
                </div>
              </>
            )}

            {/* Step 4: Bank Details */}
            {step === 4 && (
              <>
                <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>Bank Details (for payouts)</p>
                <p className="text-xs text-slate-400">Your bank details are encrypted and only used for session payouts.</p>
                <div className="grid gap-4 sm:grid-cols-2">
                  {[
                    { key: "accountName", label: "Account Holder Name", placeholder: "Dr. Your Name" },
                    { key: "accountNumber", label: "Account Number", placeholder: "1234567890" },
                    { key: "ifscCode", label: "IFSC Code", placeholder: "SBIN0001234" },
                    { key: "panNumber", label: "PAN Number", placeholder: "ABCDE1234F" },
                  ].map(f => (
                    <div key={f.key}>
                      <label className="mb-1.5 block text-xs text-slate-700" style={{ fontWeight: 600 }}>{f.label}</label>
                      <Input value={(form.bankDetails as any)[f.key]}
                        onChange={e => set("bankDetails", { ...form.bankDetails, [f.key]: e.target.value })}
                        placeholder={f.placeholder} className="h-10 rounded-lg border-slate-200 bg-slate-50 text-sm focus:bg-white" />
                    </div>
                  ))}
                </div>
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
                  <p className="text-xs text-amber-700">By submitting, you confirm that all information provided is accurate. False information will result in rejection.</p>
                </div>
              </>
            )}

            {error && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-600" style={{ fontWeight: 500 }}>{error}</p>}

            {/* Navigation */}
            <div className="flex gap-3 pt-2">
              {step > 1 && (
                <Button type="button" variant="outline" onClick={() => setStep(s => (s - 1) as Step)}
                  className="h-10 flex-1 rounded-xl text-xs border-slate-200 gap-1.5" style={{ fontWeight: 600 }}>
                  <ArrowLeft className="h-3.5 w-3.5" /> Back
                </Button>
              )}
              {step < 4 ? (
                <Button type="button" onClick={() => setStep(s => (s + 1) as Step)}
                  className="h-10 flex-1 rounded-xl text-xs gradient-brand border-0 shadow-brand hover:opacity-90 gap-1.5" style={{ fontWeight: 700 }}>
                  Continue <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              ) : (
                <Button type="button" onClick={handleSubmit} disabled={loading}
                  className="h-10 flex-1 rounded-xl text-xs gradient-brand border-0 shadow-brand hover:opacity-90" style={{ fontWeight: 700 }}>
                  {loading ? "Submitting..." : "Submit Registration"}
                </Button>
              )}
            </div>
          </div>
        </div>
      </PageContainer>
    </main>
  );
}
