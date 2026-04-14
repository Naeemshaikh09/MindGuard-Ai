"use client";

import { useState, useRef } from "react";
import Navbar from "@/components/layout/Navbar";
import PageContainer from "@/components/layout/PageContainer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import api from "@/lib/api";
import { CheckCircle2, ArrowRight, ArrowLeft, Upload, AlertCircle, Camera, FileText, X } from "lucide-react";

type Step = 1 | 2 | 3 | 4 | 5;

const SPECIALIZATIONS = ["Anxiety", "Depression", "Trauma/PTSD", "Relationships", "Student Mental Health", "Workplace Stress", "Grief", "OCD", "Bipolar Disorder", "Addiction", "Women's Mental Health", "Child & Adolescent", "Career Anxiety", "Sleep Issues", "Eating Disorders", "Anger Management", "Phobias", "Schizophrenia"];
const LANGUAGES = ["Hindi", "English", "Marathi", "Tamil", "Telugu", "Bengali", "Gujarati", "Punjabi", "Malayalam", "Kannada", "Odia", "Assamese"];
const MODES = ["video", "audio", "chat"];
const DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

// File upload component
function FileUploadField({ label, required, accept, onFile, currentFile, hint }: {
  label: string; required?: boolean; accept?: string;
  onFile: (file: File | null, preview?: string) => void;
  currentFile?: { name: string; preview?: string } | null;
  hint?: string;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_FILE_SIZE) { setError("File too large. Max 5MB allowed."); return; }
    // Validate MIME type — don't trust file extension alone
    const allowedMimes = new Set(["image/jpeg", "image/jpg", "image/png", "image/webp", "application/pdf"]);
    if (!allowedMimes.has(file.type.toLowerCase())) { setError("Only PDF, JPG, PNG, WEBP files are allowed."); return; }
    setError("");
    const preview = file.type.startsWith("image/") ? URL.createObjectURL(file) : undefined;
    onFile(file, preview);
  };

  return (
    <div>
      <label className="mb-1.5 block text-xs text-slate-700" style={{ fontWeight: 600 }}>
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      <div
        onClick={() => ref.current?.click()}
        className={`relative flex items-center gap-3 rounded-xl border-2 border-dashed p-3 cursor-pointer transition-all ${
          currentFile ? "border-emerald-300 bg-emerald-50" : "border-slate-200 bg-slate-50 hover:border-primary/40 hover:bg-primary/5"
        }`}>
        <input ref={ref} type="file" accept={accept || "image/*,.pdf"} onChange={handleChange} className="hidden" />
        {currentFile?.preview ? (
          <img src={currentFile.preview} alt="preview" className="h-10 w-10 rounded-lg object-cover border border-slate-200 shrink-0" />
        ) : (
          <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${currentFile ? "bg-emerald-100" : "bg-slate-200"}`}>
            {currentFile ? <CheckCircle2 className="h-5 w-5 text-emerald-600" /> : <Upload className="h-4 w-4 text-slate-400" />}
          </div>
        )}
        <div className="flex-1 min-w-0">
          {currentFile ? (
            <p className="text-xs text-emerald-700 truncate" style={{ fontWeight: 600 }}>{currentFile.name}</p>
          ) : (
            <p className="text-xs text-slate-500">Click to upload or drag & drop</p>
          )}
          <p className="text-[10px] text-slate-400">{hint || "PDF, JPG, PNG — max 5MB"}</p>
        </div>
        {currentFile && (
          <button type="button" onClick={e => { e.stopPropagation(); onFile(null); }}
            className="shrink-0 text-slate-400 hover:text-red-500 transition-colors">
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
  );
}

export default function DoctorRegisterPage() {
  const [step, setStep] = useState<Step>(1);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [doctorId, setDoctorId] = useState<string | null>(null);
  const [error, setError] = useState("");

  // File state for uploads
  const [photoFile, setPhotoFile] = useState<{ file: File; preview: string } | null>(null);
  const [docFiles, setDocFiles] = useState<{
    degreeCertificate: { file: File; name: string } | null;
    registrationProof: { file: File; name: string } | null;
    governmentId: { file: File; name: string } | null;
    panCard: { file: File; name: string } | null;
  }>({ degreeCertificate: null, registrationProof: null, governmentId: null, panCard: null });

  const [form, setForm] = useState({
    name: "", email: "", phone: "", photo: "", gender: "prefer_not_to_say",
    category: "psychologist", degree: "", university: "", registrationNumber: "",
    issuingAuthority: "", yearsOfExperience: "0", bio: "", approachStyle: "", sessionExpectations: "",
    specializations: [] as string[], languages: ["Hindi", "English"], sessionModes: ["video"],
    sessionFees: { thirtyMin: "399", fortyFiveMin: "599", sixtyMin: "799" },
    availability: DAYS.slice(0, 5).map(day => ({ day, slots: ["10:00", "14:00"] })),
    documents: { degreeCertificate: "", registrationProof: "", governmentId: "", panCard: "" },
    bankDetails: { accountNumber: "", ifscCode: "", accountName: "", panNumber: "", upiId: "", phonePeNumber: "", paytmNumber: "" },
  });

  const set = (key: string, value: any) => setForm(f => ({ ...f, [key]: value }));
  const toggleArr = (key: string, val: string) => {
    const arr = (form as any)[key] as string[];
    set(key, arr.includes(val) ? arr.filter(v => v !== val) : [...arr, val]);
  };

  const handleSubmit = async () => {
    setLoading(true); setError("");
    try {
      // Upload photo if selected
      let photoUrl = form.photo;
      if (photoFile) {
        const fd = new FormData();
        fd.append("file", photoFile.file);
        fd.append("folder", "doctor-photos");
        try {
          const uploadRes = await api.post("/upload/single", fd, { headers: { "Content-Type": "multipart/form-data" } });
          photoUrl = uploadRes.data.data.url || photoUrl;
        } catch { /* use existing URL */ }
      }

      // Upload documents if selected
      const docUrls = { ...form.documents };
      for (const [key, val] of Object.entries(docFiles)) {
        if (val) {
          const fd = new FormData();
          fd.append("file", val.file);
          fd.append("folder", "doctor-documents");
          try {
            const uploadRes = await api.post("/upload/single", fd, { headers: { "Content-Type": "multipart/form-data" } });
            (docUrls as any)[key] = uploadRes.data.data.url || "";
          } catch { /* silent */ }
        }
      }

      const res = await api.post("/doctors/register", {
        ...form,
        photo: photoUrl,
        documents: docUrls,
        yearsOfExperience: Number(form.yearsOfExperience),
        sessionFees: {
          thirtyMin: Number(form.sessionFees.thirtyMin),
          fortyFiveMin: Number(form.sessionFees.fortyFiveMin),
          sixtyMin: Number(form.sessionFees.sixtyMin),
        },
      });
      setDoctorId(res.data.data.doctorId);
      setDone(true);
    } catch (e: any) {
      setError(e?.response?.data?.message || "Registration failed. Please try again.");
    } finally { setLoading(false); }
  };

  const STEPS = ["Personal Info", "Credentials", "Specializations", "Session Setup", "Documents & Bank"];

  if (done) return (
    <main className="min-h-screen bg-slate-50/50">
      <Navbar />
      <PageContainer>
        <div className="mx-auto max-w-md py-16 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50">
            <CheckCircle2 className="h-8 w-8 text-emerald-500" />
          </div>
          <h1 className="mb-2 text-xl text-slate-900" style={{ fontWeight: 800 }}>Registration Submitted!</h1>
          <p className="text-sm text-slate-500 mb-4">Our team will verify your credentials within 2-3 business days. You'll receive an email once approved.</p>
          <div className="card p-5 text-left mb-5">
            <p className="text-sm text-slate-900 mb-1" style={{ fontWeight: 700 }}>Set up your login password</p>
            <p className="text-xs text-slate-500 mb-3">Create a password to access your doctor dashboard once approved.</p>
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
            <p className="text-xs text-slate-500">All fields marked * are required. Your credentials will be verified before approval.</p>
          </div>

          {/* Progress */}
          <div className="mb-6">
            <div className="flex items-center gap-1.5 mb-2">
              {[1,2,3,4,5].map(i => (
                <div key={i} className={`h-1.5 flex-1 rounded-full transition-all ${step >= i ? "bg-primary" : "bg-slate-200"}`} />
              ))}
            </div>
            <p className="text-xs text-slate-400" style={{ fontWeight: 500 }}>
              Step {step} of 5 — {STEPS[step - 1]}
            </p>
          </div>

          <div className="card p-6 space-y-4">

            {/* STEP 1: Personal Information */}
            {step === 1 && (
              <>
                <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>Personal Information</p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs text-slate-700" style={{ fontWeight: 600 }}>Full Name *</label>
                    <Input value={form.name} onChange={e => set("name", e.target.value)} placeholder="Dr. Priya Sharma" className="h-10 rounded-lg border-slate-200 bg-slate-50 text-sm focus:bg-white" required />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs text-slate-700" style={{ fontWeight: 600 }}>Email Address *</label>
                    <Input type="email" value={form.email} onChange={e => set("email", e.target.value)} placeholder="doctor@example.com" className="h-10 rounded-lg border-slate-200 bg-slate-50 text-sm focus:bg-white" required />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs text-slate-700" style={{ fontWeight: 600 }}>Phone Number *</label>
                    <Input value={form.phone} onChange={e => set("phone", e.target.value)} placeholder="+91 98765 43210" className="h-10 rounded-lg border-slate-200 bg-slate-50 text-sm focus:bg-white" required />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs text-slate-700" style={{ fontWeight: 600 }}>Gender *</label>
                    <select value={form.gender} onChange={e => set("gender", e.target.value)}
                      className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:border-primary focus:bg-white">
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other</option>
                      <option value="prefer_not_to_say">Prefer not to say</option>
                    </select>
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
                  <div>
                    <label className="mb-1.5 block text-xs text-slate-700" style={{ fontWeight: 600 }}>Profile Photo</label>
                    <FileUploadField
                      label="Profile Photo"
                      accept="image/*"
                      hint="JPG, PNG — max 5MB. Clear professional photo."
                      currentFile={photoFile ? { name: photoFile.file.name, preview: photoFile.preview } : null}
                      onFile={(file, preview) => {
                        if (file && preview) setPhotoFile({ file, preview });
                        else setPhotoFile(null);
                      }}
                    />
                    {photoFile && (
                      <div className="mt-2 flex items-center gap-3 rounded-xl border border-emerald-100 bg-emerald-50 p-2">
                        <img src={photoFile.preview} alt="Preview" className="h-12 w-12 rounded-xl object-cover border border-emerald-200" />
                        <span className="text-xs text-emerald-600" style={{ fontWeight: 600 }}>Photo ready to upload</span>
                      </div>
                    )}
                  </div>
                </div>
                <div>
                  <label className="mb-2 block text-xs text-slate-700" style={{ fontWeight: 600 }}>Languages Spoken *</label>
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

            {/* STEP 2: Professional Credentials */}
            {step === 2 && (
              <>
                <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>Professional Credentials</p>
                <div className="rounded-xl border border-blue-100 bg-blue-50 p-3 flex gap-2">
                  <AlertCircle className="h-4 w-4 text-blue-500 shrink-0 mt-0.5" />
                  <p className="text-xs text-blue-700">All credentials will be verified by our team. Please provide accurate information matching your official documents.</p>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs text-slate-700" style={{ fontWeight: 600 }}>Highest Degree *</label>
                    <Input value={form.degree} onChange={e => set("degree", e.target.value)} placeholder="M.Phil Clinical Psychology" className="h-10 rounded-lg border-slate-200 bg-slate-50 text-sm focus:bg-white" required />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs text-slate-700" style={{ fontWeight: 600 }}>University / Institute *</label>
                    <Input value={form.university} onChange={e => set("university", e.target.value)} placeholder="NIMHANS, Bangalore" className="h-10 rounded-lg border-slate-200 bg-slate-50 text-sm focus:bg-white" required />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs text-slate-700" style={{ fontWeight: 600 }}>Registration Number *</label>
                    <Input value={form.registrationNumber} onChange={e => set("registrationNumber", e.target.value)} placeholder="RCI/2020/12345" className="h-10 rounded-lg border-slate-200 bg-slate-50 text-sm focus:bg-white" required />
                    <p className="mt-1 text-[10px] text-slate-400">RCI / MCI / State Council registration number</p>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs text-slate-700" style={{ fontWeight: 600 }}>Issuing Authority *</label>
                    <Input value={form.issuingAuthority} onChange={e => set("issuingAuthority", e.target.value)} placeholder="Rehabilitation Council of India" className="h-10 rounded-lg border-slate-200 bg-slate-50 text-sm focus:bg-white" required />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs text-slate-700" style={{ fontWeight: 600 }}>Years of Experience *</label>
                    <Input type="number" min="0" max="50" value={form.yearsOfExperience} onChange={e => set("yearsOfExperience", e.target.value)} className="h-10 rounded-lg border-slate-200 bg-slate-50 text-sm focus:bg-white" required />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs text-slate-700" style={{ fontWeight: 600 }}>Approach Style</label>
                    <Input value={form.approachStyle} onChange={e => set("approachStyle", e.target.value)} placeholder="CBT, Mindfulness, DBT" className="h-10 rounded-lg border-slate-200 bg-slate-50 text-sm focus:bg-white" />
                  </div>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs text-slate-700" style={{ fontWeight: 600 }}>Professional Bio * <span className="text-slate-400">(max 1000 chars)</span></label>
                  <textarea value={form.bio} onChange={e => set("bio", e.target.value)} rows={4} maxLength={1000} required
                    placeholder="Tell patients about your background, expertise, and therapeutic approach. This appears on your public profile."
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-primary focus:bg-white resize-none" />
                  <p className="mt-1 text-[10px] text-slate-400">{form.bio.length}/1000 characters</p>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs text-slate-700" style={{ fontWeight: 600 }}>What patients can expect from sessions</label>
                  <textarea value={form.sessionExpectations} onChange={e => set("sessionExpectations", e.target.value)} rows={2}
                    maxLength={500}
                    placeholder="Describe your session structure, what you focus on, and how you help patients..."
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-primary focus:bg-white resize-none" />
                </div>
              </>
            )}

            {/* STEP 3: Specializations */}
            {step === 3 && (
              <>
                <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>Specializations & Session Modes</p>
                <div>
                  <label className="mb-2 block text-xs text-slate-700" style={{ fontWeight: 600 }}>Areas of Specialization * <span className="text-slate-400">(select all that apply)</span></label>
                  <div className="flex flex-wrap gap-2">
                    {SPECIALIZATIONS.map(s => (
                      <button key={s} type="button" onClick={() => toggleArr("specializations", s)}
                        className={`rounded-full px-3 py-1.5 text-xs transition-all ${form.specializations.includes(s) ? "bg-primary text-white shadow-sm" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}
                        style={{ fontWeight: 600 }}>{s}</button>
                    ))}
                  </div>
                  {form.specializations.length === 0 && <p className="mt-2 text-xs text-amber-600">Please select at least one specialization</p>}
                </div>
                <div>
                  <label className="mb-2 block text-xs text-slate-700" style={{ fontWeight: 600 }}>Session Modes *</label>
                  <div className="flex gap-3">
                    {MODES.map(m => (
                      <button key={m} type="button" onClick={() => toggleArr("sessionModes", m)}
                        className={`rounded-xl px-5 py-2.5 text-xs capitalize transition-all ${form.sessionModes.includes(m) ? "bg-primary text-white shadow-sm" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}
                        style={{ fontWeight: 600 }}>{m}</button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* STEP 4: Session Fees */}
            {step === 4 && (
              <>
                <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>Session Fees & Availability</p>
                <div>
                  <label className="mb-2 block text-xs text-slate-700" style={{ fontWeight: 600 }}>Session Fees (₹) *</label>
                  <div className="grid gap-3 sm:grid-cols-3">
                    {[{ key: "thirtyMin", label: "30 minutes" }, { key: "fortyFiveMin", label: "45 minutes" }, { key: "sixtyMin", label: "60 minutes" }].map(f => (
                      <div key={f.key} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                        <label className="mb-1.5 block text-[10px] text-slate-500" style={{ fontWeight: 600 }}>{f.label}</label>
                        <div className="flex items-center gap-1">
                          <span className="text-sm text-slate-400">₹</span>
                          <Input type="number" value={(form.sessionFees as any)[f.key]}
                            onChange={e => set("sessionFees", { ...form.sessionFees, [f.key]: e.target.value })}
                            className="h-9 rounded-lg border-slate-200 bg-white text-sm focus:bg-white" />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="mb-2 block text-xs text-slate-700" style={{ fontWeight: 600 }}>Weekly Availability *</label>
                  <div className="space-y-2">
                    {DAYS.map(day => {
                      const avail = form.availability.find(a => a.day === day);
                      const isActive = !!avail;
                      return (
                        <div key={day} className={`flex items-center gap-3 rounded-xl border p-3 transition-all ${isActive ? "border-primary/20 bg-primary/5" : "border-slate-200 bg-slate-50"}`}>
                          <button type="button" onClick={() => {
                            if (isActive) set("availability", form.availability.filter(a => a.day !== day));
                            else set("availability", [...form.availability, { day, slots: ["10:00", "14:00"] }]);
                          }}
                            className={`h-5 w-5 rounded-full border-2 transition-all ${isActive ? "border-primary bg-primary" : "border-slate-300"}`}>
                            {isActive && <span className="flex h-full w-full items-center justify-center text-white text-[8px]">✓</span>}
                          </button>
                          <span className="text-xs capitalize text-slate-700 w-20" style={{ fontWeight: isActive ? 700 : 500 }}>{day}</span>
                          {isActive && (
                            <Input value={avail?.slots.join(", ")} onChange={e => set("availability", form.availability.map(a => a.day === day ? { ...a, slots: e.target.value.split(",").map(s => s.trim()) } : a))}
                              placeholder="10:00, 14:00, 16:00" className="h-8 flex-1 rounded-lg border-slate-200 bg-white text-xs focus:bg-white" />
                          )}
                        </div>
                      );
                    })}
                  </div>
                  <p className="mt-2 text-[10px] text-slate-400">Enter time slots as comma-separated values (e.g., 10:00, 14:00, 16:00)</p>
                </div>
              </>
            )}

            {/* STEP 5: Documents & Bank */}
            {step === 5 && (
              <>
                <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>Documents & Bank Details</p>
                <div className="rounded-xl border border-emerald-100 bg-emerald-50 p-3 flex gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                  <p className="text-xs text-emerald-700">Upload documents directly from your device. All files are encrypted (AES-256) and only accessible to our verification team. Max 5MB per file.</p>
                </div>

                <div className="space-y-3">
                  <p className="text-xs text-slate-700" style={{ fontWeight: 700 }}>Verification Documents *</p>
                  <p className="text-[10px] text-slate-400">Upload from your device. All documents are encrypted and only accessible to our verification team.</p>
                  {[
                    { key: "degreeCertificate" as const, label: "Degree Certificate", hint: "Your highest degree certificate — PDF or image" },
                    { key: "registrationProof" as const, label: "Registration Proof (RCI/MCI/State Council)", hint: "Your professional registration certificate" },
                    { key: "governmentId" as const, label: "Government ID (Aadhaar / Passport)", hint: "Clear photo of your Aadhaar card or passport" },
                    { key: "panCard" as const, label: "PAN Card", hint: "Clear photo or scan of your PAN card" },
                  ].map(f => (
                    <FileUploadField
                      key={f.key}
                      label={f.label}
                      required
                      hint={f.hint}
                      currentFile={docFiles[f.key] ? { name: docFiles[f.key]!.name } : null}
                      onFile={(file) => {
                        setDocFiles(prev => ({ ...prev, [f.key]: file ? { file, name: file.name } : null }));
                      }}
                    />
                  ))}
                </div>

                <div className="space-y-3 pt-2">
                  <p className="text-xs text-slate-700" style={{ fontWeight: 700 }}>Bank Details (for session payouts)</p>
                  <p className="text-[10px] text-slate-400">Your bank details are encrypted and only used for transferring session earnings.</p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {[
                      { key: "accountName", label: "Account Holder Name *", placeholder: "Dr. Priya Sharma" },
                      { key: "accountNumber", label: "Account Number *", placeholder: "1234567890" },
                      { key: "ifscCode", label: "IFSC Code *", placeholder: "SBIN0001234" },
                      { key: "panNumber", label: "PAN Number *", placeholder: "ABCDE1234F" },
                    ].map(f => (
                      <div key={f.key}>
                        <label className="mb-1.5 block text-xs text-slate-700" style={{ fontWeight: 600 }}>{f.label}</label>
                        <Input value={(form.bankDetails as any)[f.key]}
                          onChange={e => set("bankDetails", { ...form.bankDetails, [f.key]: e.target.value })}
                          placeholder={f.placeholder} className="h-10 rounded-lg border-slate-200 bg-slate-50 text-sm focus:bg-white" />
                      </div>
                    ))}
                  </div>

                  <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <p className="text-xs text-slate-700 mb-3" style={{ fontWeight: 700 }}>UPI / Digital Payment (optional but recommended)</p>
                    <p className="text-[10px] text-slate-400 mb-3">Link your UPI for faster payouts. At least one payment method required.</p>
                    <div className="grid gap-3 sm:grid-cols-3">
                      <div>
                        <label className="mb-1.5 block text-xs text-slate-700" style={{ fontWeight: 600 }}>UPI ID</label>
                        <Input value={form.bankDetails.upiId}
                          onChange={e => set("bankDetails", { ...form.bankDetails, upiId: e.target.value })}
                          placeholder="name@upi" className="h-10 rounded-lg border-slate-200 bg-white text-sm focus:bg-white" />
                      </div>
                      <div>
                        <label className="mb-1.5 block text-xs text-slate-700" style={{ fontWeight: 600 }}>PhonePe Number</label>
                        <Input value={form.bankDetails.phonePeNumber}
                          onChange={e => set("bankDetails", { ...form.bankDetails, phonePeNumber: e.target.value })}
                          placeholder="+91 98765 43210" className="h-10 rounded-lg border-slate-200 bg-white text-sm focus:bg-white" />
                      </div>
                      <div>
                        <label className="mb-1.5 block text-xs text-slate-700" style={{ fontWeight: 600 }}>Paytm Number</label>
                        <Input value={form.bankDetails.paytmNumber}
                          onChange={e => set("bankDetails", { ...form.bankDetails, paytmNumber: e.target.value })}
                          placeholder="+91 98765 43210" className="h-10 rounded-lg border-slate-200 bg-white text-sm focus:bg-white" />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs text-slate-700 mb-2" style={{ fontWeight: 700 }}>Declaration</p>
                  <p className="text-xs text-slate-500">By submitting this registration, I confirm that:</p>
                  <ul className="mt-2 space-y-1">
                    {[
                      "All information provided is accurate and truthful",
                      "I hold valid professional credentials as stated",
                      "I agree to MindGuard's therapist code of conduct",
                      "I understand that false information will result in permanent rejection",
                    ].map(item => (
                      <li key={item} className="flex items-start gap-2 text-xs text-slate-500">
                        <span className="h-1.5 w-1.5 rounded-full bg-primary shrink-0 mt-1.5" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              </>
            )}

            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-600 flex gap-2" style={{ fontWeight: 500 }}>
                <AlertCircle className="h-4 w-4 shrink-0" /> {error}
              </div>
            )}

            {/* Navigation */}
            <div className="flex gap-3 pt-2">
              {step > 1 && (
                <Button type="button" variant="outline" onClick={() => setStep(s => (s - 1) as Step)}
                  className="h-10 flex-1 rounded-xl text-xs border-slate-200 gap-1.5" style={{ fontWeight: 600 }}>
                  <ArrowLeft className="h-3.5 w-3.5" /> Back
                </Button>
              )}
              {step < 5 ? (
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
