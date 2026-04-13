"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/layout/Navbar";
import PageContainer from "@/components/layout/PageContainer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import api from "@/lib/api";
import { getStoredUser, clearStorage } from "@/lib/storage";
import { toast } from "@/lib/toast";
import TwoFactorSetup from "@/components/settings/TwoFactorSetup";
import Link from "next/link";
import {
  User, Shield, CreditCard, FileText, Lock, ChevronRight,
  CheckCircle2, AlertCircle, Upload, X, LogOut, Star
} from "lucide-react";

type Tab = "profile" | "verification" | "fees" | "bank" | "documents" | "security";

const TABS: { id: Tab; label: string; icon: React.ReactNode }[] = [
  { id: "profile",      label: "Profile",           icon: <User className="h-4 w-4" /> },
  { id: "verification", label: "Verification",       icon: <Shield className="h-4 w-4" /> },
  { id: "fees",         label: "Fees & Availability",icon: <Star className="h-4 w-4" /> },
  { id: "bank",         label: "Bank & Payouts",     icon: <CreditCard className="h-4 w-4" /> },
  { id: "documents",    label: "Documents",          icon: <FileText className="h-4 w-4" /> },
  { id: "security",     label: "Security",           icon: <Lock className="h-4 w-4" /> },
];

const SPECIALIZATIONS = ["Anxiety","Depression","Trauma/PTSD","Relationships","Student Mental Health","Workplace Stress","Grief","OCD","Bipolar Disorder","Addiction","Women's Mental Health","Child & Adolescent","Career Anxiety","Sleep Issues","Burnout","Anger Management"];
const LANGUAGES = ["Hindi","English","Marathi","Tamil","Telugu","Bengali","Gujarati","Punjabi","Malayalam","Kannada"];
const DAYS = ["monday","tuesday","wednesday","thursday","friday","saturday","sunday"];
const MAX_FILE_SIZE = 5 * 1024 * 1024;

function FileUploadField({ label, hint, currentFile, onFile }: {
  label: string; hint?: string;
  currentFile?: { name: string; preview?: string } | null;
  onFile: (file: File | null, preview?: string) => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [err, setErr] = useState("");
  return (
    <div>
      <label className="mb-1.5 block text-xs text-slate-700" style={{ fontWeight: 600 }}>{label}</label>
      <div onClick={() => ref.current?.click()}
        className={`flex items-center gap-3 rounded-xl border-2 border-dashed p-3 cursor-pointer transition-all ${currentFile ? "border-emerald-300 bg-emerald-50" : "border-slate-200 bg-slate-50 hover:border-primary/40"}`}>
        <input ref={ref} type="file" accept="image/*,.pdf" className="hidden"
          onChange={e => {
            const f = e.target.files?.[0];
            if (!f) return;
            if (f.size > MAX_FILE_SIZE) { setErr("Max 5MB"); return; }
            setErr("");
            const preview = f.type.startsWith("image/") ? URL.createObjectURL(f) : undefined;
            onFile(f, preview);
          }} />
        {currentFile?.preview ? (
          <img src={currentFile.preview} alt="" className="h-10 w-10 rounded-lg object-cover shrink-0" />
        ) : (
          <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${currentFile ? "bg-emerald-100" : "bg-slate-200"}`}>
            {currentFile ? <CheckCircle2 className="h-5 w-5 text-emerald-600" /> : <Upload className="h-4 w-4 text-slate-400" />}
          </div>
        )}
        <div className="flex-1 min-w-0">
          {currentFile ? <p className="text-xs text-emerald-700 truncate" style={{ fontWeight: 600 }}>{currentFile.name}</p>
            : <p className="text-xs text-slate-500">Click to upload</p>}
          <p className="text-[10px] text-slate-400">{hint || "PDF, JPG, PNG — max 5MB"}</p>
        </div>
        {currentFile && (
          <button type="button" onClick={e => { e.stopPropagation(); onFile(null); }}
            className="shrink-0 text-slate-400 hover:text-red-500">
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
      {err && <p className="mt-1 text-xs text-red-500">{err}</p>}
    </div>
  );
}

export default function DoctorProfilePage() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("profile");
  const [doctor, setDoctor] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [twoFAEnabled, setTwoFAEnabled] = useState(false);
  const [msg, setMsg] = useState("");

  // Profile state
  const [form, setForm] = useState({
    name: "", bio: "", approachStyle: "", sessionExpectations: "",
    languages: [] as string[], specializations: [] as string[],
    sessionModes: [] as string[],
  });
  const [photoFile, setPhotoFile] = useState<{ file: File; preview: string } | null>(null);

  // Fees state
  const [fees, setFees] = useState({ thirtyMin: "", fortyFiveMin: "", sixtyMin: "" });
  const [availability, setAvailability] = useState<{ day: string; slots: string[] }[]>([]);

  // Bank state
  const [bank, setBank] = useState({ accountName: "", accountNumber: "", ifscCode: "", panNumber: "", upiId: "" });

  // Documents state
  const [docs, setDocs] = useState<Record<string, { file: File; name: string } | null>>({
    degreeCertificate: null, registrationProof: null, governmentId: null, panCard: null,
  });

  useEffect(() => {
    if (msg) { const t = setTimeout(() => setMsg(""), 4000); return () => clearTimeout(t); }
  }, [msg]);

  useEffect(() => {
    const user = getStoredUser();
    if (!user || user.role !== "doctor") { router.replace("/doctor-login"); return; }
    loadDoctor();
    api.get("/2fa/status").then(r => setTwoFAEnabled(r.data.data.enabled)).catch(() => {});
  }, []);

  const loadDoctor = async () => {
    try {
      const res = await api.get("/doctor/dashboard");
      const d = res.data.data.doctor;
      setDoctor(d);
      setForm({
        name: d.name || "", bio: d.bio || "",
        approachStyle: d.approachStyle || "", sessionExpectations: d.sessionExpectations || "",
        languages: d.languages || [], specializations: d.specializations || [],
        sessionModes: d.sessionModes || [],
      });
      setFees({
        thirtyMin: String(d.sessionFees?.thirtyMin || ""),
        fortyFiveMin: String(d.sessionFees?.fortyFiveMin || ""),
        sixtyMin: String(d.sessionFees?.sixtyMin || ""),
      });
      setAvailability(d.availability || []);
    } catch { /* silent */ }
    finally { setLoading(false); }
  };

  const toggle = (key: "languages" | "specializations" | "sessionModes", val: string) => {
    setForm(f => ({
      ...f,
      [key]: f[key].includes(val) ? f[key].filter(v => v !== val) : [...f[key], val],
    }));
  };

  const saveProfile = async () => {
    setSaving(true);
    try {
      let photoUrl = doctor?.photo;
      if (photoFile) {
        const fd = new FormData();
        fd.append("file", photoFile.file);
        fd.append("folder", "doctor-photos");
        try {
          const r = await api.post("/upload/single", fd, { headers: { "Content-Type": "multipart/form-data" } });
          photoUrl = r.data.data.url || photoUrl;
        } catch { /* silent */ }
      }
      await api.put("/doctor/profile", { ...form, photo: photoUrl });
      toast.success("Profile updated.");
      setMsg("Profile saved.");
      loadDoctor();
    } catch { toast.error("Failed to save."); }
    finally { setSaving(false); }
  };

  const saveFees = async () => {
    setSaving(true);
    try {
      await api.put("/doctor/profile", {
        sessionFees: {
          thirtyMin: Number(fees.thirtyMin),
          fortyFiveMin: Number(fees.fortyFiveMin),
          sixtyMin: Number(fees.sixtyMin),
        },
        availability,
      });
      toast.success("Fees & availability saved.");
    } catch { toast.error("Failed to save."); }
    finally { setSaving(false); }
  };

  const saveBank = async () => {
    setSaving(true);
    try {
      await api.put("/doctor/bank-details", bank);
      toast.success("Bank details saved.");
    } catch { toast.error("Failed to save."); }
    finally { setSaving(false); }
  };

  const saveDocs = async () => {
    setSaving(true);
    try {
      const docUrls: Record<string, string> = {};
      for (const [key, val] of Object.entries(docs)) {
        if (val) {
          const fd = new FormData();
          fd.append("file", val.file);
          fd.append("folder", "doctor-documents");
          try {
            const r = await api.post("/upload/single", fd, { headers: { "Content-Type": "multipart/form-data" } });
            docUrls[key] = r.data.data.url || "";
          } catch { /* silent */ }
        }
      }
      if (Object.keys(docUrls).length > 0) {
        await api.put("/doctor/profile", { documents: docUrls });
        toast.success("Documents uploaded.");
      }
    } catch { toast.error("Failed to upload."); }
    finally { setSaving(false); }
  };

  const handleLogout = () => { clearStorage(); router.replace("/doctor-login"); };

  if (loading) return (
    <main className="min-h-screen bg-slate-50/50">
      <Navbar />
      <PageContainer><div className="py-8 space-y-3">{[1,2,3].map(i => <div key={i} className="card h-20 skeleton" />)}</div></PageContainer>
    </main>
  );

  const verif = doctor?.identityVerification;
  const cred = doctor?.credentialVerification;
  const plat = doctor?.platformApproval;

  return (
    <main className="min-h-screen bg-slate-50/50 pb-20">
      <Navbar />
      <PageContainer>
        <div className="py-6">
          {/* Header */}
          <div className="mb-6 flex items-center gap-4">
            <div className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-slate-100 overflow-hidden">
              {doctor?.photo && (doctor.photo.startsWith("http://") || doctor.photo.startsWith("https://")) ? (
                <img src={doctor.photo} alt={doctor.name} className="h-full w-full object-cover" />
              ) : (
                <span className="text-2xl text-slate-400" style={{ fontWeight: 800 }}>{doctor?.name?.charAt(0) || "D"}</span>
              )}
            </div>
            <div className="flex-1">
              <h1 className="text-lg text-slate-900" style={{ fontWeight: 800 }}>Dr. {doctor?.name}</h1>
              <p className="text-xs text-slate-500 capitalize">{doctor?.category?.replace("_", " ")} · {doctor?.degree}</p>
              <div className="flex items-center gap-2 mt-1">
                {doctor?.isVerified ? (
                  <span className="flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] text-emerald-700" style={{ fontWeight: 600 }}>
                    <CheckCircle2 className="h-3 w-3" /> Verified
                  </span>
                ) : (
                  <span className="flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] text-amber-700" style={{ fontWeight: 600 }}>
                    <AlertCircle className="h-3 w-3" /> Pending Verification
                  </span>
                )}
                <span className="text-[10px] text-slate-400">
                  {doctor?.rating ? `★ ${doctor.rating} (${doctor.reviewCount} reviews)` : "No reviews yet"}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Link href="/doctor-dashboard">
                <Button variant="outline" size="sm" className="h-8 rounded-xl text-xs border-slate-200" style={{ fontWeight: 600 }}>
                  Dashboard
                </Button>
              </Link>
              <button onClick={handleLogout}
                className="flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs text-slate-500 hover:text-red-600 hover:border-red-200 hover:bg-red-50 transition-all"
                style={{ fontWeight: 600 }}>
                <LogOut className="h-3.5 w-3.5" /> Sign out
              </button>
            </div>
          </div>

          {msg && (
            <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-700" style={{ fontWeight: 500 }}>
              {msg}
            </div>
          )}

          <div className="grid gap-5 lg:grid-cols-[220px_1fr]">
            {/* Sidebar */}
            <div className="space-y-1">
              {TABS.map(t => (
                <button key={t.id} onClick={() => setTab(t.id)}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-all ${tab === t.id ? "bg-primary text-white" : "text-slate-600 hover:bg-slate-100"}`}
                  style={{ fontWeight: tab === t.id ? 700 : 500 }}>
                  {t.icon} {t.label}
                  {tab !== t.id && <ChevronRight className="ml-auto h-3.5 w-3.5 text-slate-300" />}
                </button>
              ))}
            </div>

            {/* Content */}
            <div className="space-y-4">

              {/* PROFILE TAB */}
              {tab === "profile" && (
                <div className="space-y-4">
                  <div className="card p-5">
                    <p className="mb-3 text-sm text-slate-900" style={{ fontWeight: 700 }}>Profile Photo</p>
                    <FileUploadField
                      label="Professional Photo"
                      hint="JPG, PNG — max 5MB. Clear professional headshot."
                      currentFile={photoFile ? { name: photoFile.file.name, preview: photoFile.preview } : (doctor?.photo ? { name: "Current photo", preview: doctor.photo } : null)}
                      onFile={(file, preview) => { if (file && preview) setPhotoFile({ file, preview }); else setPhotoFile(null); }}
                    />
                  </div>
                  <div className="card p-5 space-y-4">
                    <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>Basic Information</p>
                    <div>
                      <label className="mb-1.5 block text-xs text-slate-700" style={{ fontWeight: 600 }}>Full Name</label>
                      <Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                        placeholder="Dr. Full Name" className="h-10 rounded-xl border-slate-200 bg-slate-50 text-sm" />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs text-slate-700" style={{ fontWeight: 600 }}>Professional Bio</label>
                      <textarea value={form.bio} onChange={e => setForm(f => ({ ...f, bio: e.target.value }))} rows={4}
                        maxLength={1000}
                        placeholder="Describe your background, expertise, and approach..."
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-primary resize-none" />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs text-slate-700" style={{ fontWeight: 600 }}>Therapy Approach</label>
                      <Input value={form.approachStyle} onChange={e => setForm(f => ({ ...f, approachStyle: e.target.value }))}
                        placeholder="CBT, Mindfulness, DBT..." className="h-10 rounded-xl border-slate-200 bg-slate-50 text-sm" />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs text-slate-700" style={{ fontWeight: 600 }}>What patients can expect</label>
                      <textarea value={form.sessionExpectations} onChange={e => setForm(f => ({ ...f, sessionExpectations: e.target.value }))} rows={2}
                        maxLength={500}
                        placeholder="Describe your session structure..."
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-primary resize-none" />
                    </div>
                  </div>
                  <div className="card p-5">
                    <p className="mb-3 text-sm text-slate-900" style={{ fontWeight: 700 }}>Specializations</p>
                    <div className="flex flex-wrap gap-2">
                      {SPECIALIZATIONS.map(s => (
                        <button key={s} type="button" onClick={() => toggle("specializations", s)}
                          className={`rounded-full px-3 py-1.5 text-xs transition-all ${form.specializations.includes(s) ? "bg-primary text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}
                          style={{ fontWeight: 600 }}>{s}</button>
                      ))}
                    </div>
                  </div>
                  <div className="card p-5">
                    <p className="mb-3 text-sm text-slate-900" style={{ fontWeight: 700 }}>Languages</p>
                    <div className="flex flex-wrap gap-2">
                      {LANGUAGES.map(l => (
                        <button key={l} type="button" onClick={() => toggle("languages", l)}
                          className={`rounded-full px-3 py-1.5 text-xs transition-all ${form.languages.includes(l) ? "bg-primary text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}
                          style={{ fontWeight: 600 }}>{l}</button>
                      ))}
                    </div>
                  </div>
                  <div className="card p-5">
                    <p className="mb-3 text-sm text-slate-900" style={{ fontWeight: 700 }}>Session Modes</p>
                    <div className="flex gap-3">
                      {["video", "audio", "chat"].map(m => (
                        <button key={m} type="button" onClick={() => toggle("sessionModes", m)}
                          className={`rounded-xl px-5 py-2.5 text-xs capitalize transition-all ${form.sessionModes.includes(m) ? "bg-primary text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}
                          style={{ fontWeight: 600 }}>{m}</button>
                      ))}
                    </div>
                  </div>
                  <Button onClick={saveProfile} disabled={saving}
                    className="h-10 rounded-xl px-8 text-sm gradient-brand border-0 shadow-brand hover:opacity-90" style={{ fontWeight: 700 }}>
                    {saving ? "Saving..." : "Save Profile"}
                  </Button>
                </div>
              )}

              {/* VERIFICATION TAB */}
              {tab === "verification" && (
                <div className="space-y-4">
                  <div className="card p-5">
                    <p className="mb-1 text-sm text-slate-900" style={{ fontWeight: 700 }}>Verification Status</p>
                    <p className="text-xs text-slate-500 mb-4">Your credentials are verified in 3 layers by the MindGuard team.</p>
                    <div className="space-y-3">
                      {[
                        { label: "Layer 1 — Identity Verification", status: verif?.identityStatus, notes: verif?.identityNotes,
                          items: ["Aadhaar submitted", "PAN submitted", "Selfie submitted", "Phone verified", "Email verified"],
                          done: [verif?.aadhaarSubmitted, verif?.panSubmitted, verif?.selfieSubmitted, verif?.phoneVerified, verif?.emailVerified] },
                        { label: "Layer 2 — Credential Verification", status: cred?.credentialStatus, notes: cred?.credentialNotes,
                          items: ["Degree verified", "Registration verified", "Institution verified"],
                          done: [cred?.degreeVerified, cred?.registrationVerified, cred?.institutionVerified] },
                        { label: "Layer 3 — Platform Approval", status: plat?.adminReviewed ? "verified" : "pending", notes: plat?.approvalNotes,
                          items: ["Admin reviewed", "Profile complete"],
                          done: [plat?.adminReviewed, plat?.profileComplete] },
                      ].map((layer, i) => (
                        <div key={i} className={`rounded-xl border p-4 ${
                          layer.status === "verified" ? "border-emerald-200 bg-emerald-50/50" :
                          layer.status === "rejected" ? "border-red-200 bg-red-50/50" :
                          "border-amber-200 bg-amber-50/50"
                        }`}>
                          <div className="flex items-center justify-between mb-2">
                            <p className="text-xs text-slate-900" style={{ fontWeight: 700 }}>{layer.label}</p>
                            <span className={`rounded-full border px-2 py-0.5 text-[10px] capitalize ${
                              layer.status === "verified" ? "bg-emerald-50 border-emerald-200 text-emerald-700" :
                              layer.status === "rejected" ? "bg-red-50 border-red-200 text-red-700" :
                              "bg-amber-50 border-amber-200 text-amber-700"
                            }`} style={{ fontWeight: 600 }}>{layer.status || "pending"}</span>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {layer.items.map((item, j) => (
                              <span key={item} className={`flex items-center gap-1 text-[10px] ${layer.done[j] ? "text-emerald-600" : "text-slate-400"}`} style={{ fontWeight: 500 }}>
                                {layer.done[j] ? <CheckCircle2 className="h-3 w-3" /> : <AlertCircle className="h-3 w-3" />}
                                {item}
                              </span>
                            ))}
                          </div>
                          {layer.notes && <p className="mt-2 text-[10px] text-slate-500 italic">{layer.notes}</p>}
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="card p-5">
                    <p className="mb-1 text-sm text-slate-900" style={{ fontWeight: 700 }}>Registration Details</p>
                    <div className="mt-3 space-y-2">
                      {[
                        { label: "Registration Number", value: doctor?.registrationNumber },
                        { label: "Issuing Authority", value: doctor?.issuingAuthority },
                        { label: "Degree", value: doctor?.degree },
                        { label: "University", value: doctor?.university },
                        { label: "Years of Experience", value: doctor?.yearsOfExperience ? `${doctor.yearsOfExperience} years` : null },
                      ].map(item => item.value ? (
                        <div key={item.label} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2">
                          <span className="text-xs text-slate-500" style={{ fontWeight: 500 }}>{item.label}</span>
                          <span className="text-xs text-slate-900" style={{ fontWeight: 600 }}>{item.value}</span>
                        </div>
                      ) : null)}
                    </div>
                  </div>
                </div>
              )}

              {/* FEES & AVAILABILITY TAB */}
              {tab === "fees" && (
                <div className="space-y-4">
                  <div className="card p-5">
                    <p className="mb-3 text-sm text-slate-900" style={{ fontWeight: 700 }}>Session Fees (₹)</p>
                    <div className="grid gap-3 sm:grid-cols-3">
                      {[{ key: "thirtyMin", label: "30 minutes" }, { key: "fortyFiveMin", label: "45 minutes" }, { key: "sixtyMin", label: "60 minutes" }].map(f => (
                        <div key={f.key} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                          <label className="mb-1.5 block text-[10px] text-slate-500" style={{ fontWeight: 600 }}>{f.label}</label>
                          <div className="flex items-center gap-1">
                            <span className="text-sm text-slate-400">₹</span>
                            <Input type="number" value={(fees as any)[f.key]}
                              onChange={e => setFees(prev => ({ ...prev, [f.key]: e.target.value }))}
                              className="h-9 rounded-lg border-slate-200 bg-white text-sm" />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="card p-5">
                    <p className="mb-3 text-sm text-slate-900" style={{ fontWeight: 700 }}>Weekly Availability</p>
                    <div className="space-y-2">
                      {DAYS.map(day => {
                        const avail = availability.find(a => a.day === day);
                        const isActive = !!avail;
                        return (
                          <div key={day} className={`flex items-center gap-3 rounded-xl border p-3 transition-all ${isActive ? "border-primary/20 bg-primary/5" : "border-slate-200 bg-slate-50"}`}>
                            <button type="button" onClick={() => {
                              if (isActive) setAvailability(prev => prev.filter(a => a.day !== day));
                              else setAvailability(prev => [...prev, { day, slots: ["10:00", "14:00"] }]);
                            }}
                              className={`h-5 w-5 rounded-full border-2 transition-all ${isActive ? "border-primary bg-primary" : "border-slate-300"}`}>
                              {isActive && <span className="flex h-full w-full items-center justify-center text-white text-[8px]">✓</span>}
                            </button>
                            <span className="text-xs capitalize text-slate-700 w-20" style={{ fontWeight: isActive ? 700 : 500 }}>{day}</span>
                            {isActive && (
                              <Input value={avail?.slots.join(", ")}
                                onChange={e => setAvailability(prev => prev.map(a => a.day === day ? { ...a, slots: e.target.value.split(",").map(s => s.trim()) } : a))}
                                placeholder="10:00, 14:00, 16:00" className="h-8 flex-1 rounded-lg border-slate-200 bg-white text-xs" />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                  <Button onClick={saveFees} disabled={saving}
                    className="h-10 rounded-xl px-8 text-sm gradient-brand border-0 shadow-brand hover:opacity-90" style={{ fontWeight: 700 }}>
                    {saving ? "Saving..." : "Save Fees & Availability"}
                  </Button>
                </div>
              )}

              {/* BANK & PAYOUTS TAB */}
              {tab === "bank" && (
                <div className="space-y-4">
                  <div className="card p-5">
                    <p className="mb-1 text-sm text-slate-900" style={{ fontWeight: 700 }}>Bank Account Details</p>
                    <p className="text-xs text-slate-500 mb-4">Your bank details are AES-256 encrypted. Used only for session payouts.</p>
                    <div className="grid gap-3 sm:grid-cols-2">
                      {[
                        { key: "accountName", label: "Account Holder Name", placeholder: "Dr. Full Name" },
                        { key: "accountNumber", label: "Account Number", placeholder: "1234567890" },
                        { key: "ifscCode", label: "IFSC Code", placeholder: "SBIN0001234" },
                        { key: "panNumber", label: "PAN Number", placeholder: "ABCDE1234F" },
                        { key: "upiId", label: "UPI ID (optional)", placeholder: "name@upi" },
                      ].map(f => (
                        <div key={f.key}>
                          <label className="mb-1.5 block text-xs text-slate-700" style={{ fontWeight: 600 }}>{f.label}</label>
                          <Input value={(bank as any)[f.key]}
                            onChange={e => setBank(prev => ({ ...prev, [f.key]: e.target.value }))}
                            placeholder={f.placeholder} className="h-10 rounded-xl border-slate-200 bg-slate-50 text-sm" />
                        </div>
                      ))}
                    </div>
                  </div>
                  <Button onClick={saveBank} disabled={saving}
                    className="h-10 rounded-xl px-8 text-sm gradient-brand border-0 shadow-brand hover:opacity-90" style={{ fontWeight: 700 }}>
                    {saving ? "Saving..." : "Save Bank Details"}
                  </Button>
                </div>
              )}

              {/* DOCUMENTS TAB */}
              {tab === "documents" && (
                <div className="space-y-4">
                  <div className="card p-5">
                    <p className="mb-1 text-sm text-slate-900" style={{ fontWeight: 700 }}>Verification Documents</p>
                    <p className="text-xs text-slate-500 mb-4">Upload from your device. All documents are encrypted and only accessible to our verification team. Max 5MB per file.</p>
                    <div className="space-y-3">
                      {[
                        { key: "degreeCertificate", label: "Degree Certificate", hint: "Your highest degree certificate" },
                        { key: "registrationProof", label: "Registration Proof (RCI/MCI)", hint: "Your professional registration certificate" },
                        { key: "governmentId", label: "Government ID (Aadhaar/Passport)", hint: "Clear photo of your ID" },
                        { key: "panCard", label: "PAN Card", hint: "Clear photo or scan of PAN card" },
                      ].map(f => (
                        <FileUploadField key={f.key} label={f.label} hint={f.hint}
                          currentFile={docs[f.key] ? { name: docs[f.key]!.name } : null}
                          onFile={file => setDocs(prev => ({ ...prev, [f.key]: file ? { file, name: file.name } : null }))}
                        />
                      ))}
                    </div>
                  </div>
                  {/* Current document status */}
                  {doctor?.documents && (
                    <div className="card p-5">
                      <p className="mb-3 text-sm text-slate-900" style={{ fontWeight: 700 }}>Current Document Status</p>
                      <div className="space-y-2">
                        {[
                          { label: "Degree Certificate", url: doctor.documents.degreeCertificate },
                          { label: "Registration Proof", url: doctor.documents.registrationProof },
                          { label: "Government ID", url: doctor.documents.governmentId },
                          { label: "PAN Card", url: doctor.documents.panCard },
                        ].map(d => (
                          <div key={d.label} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2">
                            <span className="text-xs text-slate-600" style={{ fontWeight: 500 }}>{d.label}</span>
                            {d.url ? (
                              <span className="flex items-center gap-1 text-[10px] text-emerald-600" style={{ fontWeight: 600 }}>
                                <CheckCircle2 className="h-3 w-3" /> Uploaded
                              </span>
                            ) : (
                              <span className="text-[10px] text-slate-400">Not uploaded</span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  <Button onClick={saveDocs} disabled={saving || Object.values(docs).every(d => !d)}
                    className="h-10 rounded-xl px-8 text-sm gradient-brand border-0 shadow-brand hover:opacity-90 disabled:opacity-40" style={{ fontWeight: 700 }}>
                    {saving ? "Uploading..." : "Upload Documents"}
                  </Button>
                </div>
              )}

              {/* SECURITY TAB */}
              {tab === "security" && (
                <div className="space-y-4">
                  <div className="card p-5">
                    <p className="mb-1 text-sm text-slate-900" style={{ fontWeight: 700 }}>Account Security</p>
                    <p className="text-xs text-slate-500 mb-4">Protect your doctor account and patient data.</p>
                    <div className="space-y-2">
                      {[
                        { label: "Verification Status", value: doctor?.isVerified ? "Verified ✓" : "Pending", color: doctor?.isVerified ? "text-emerald-600" : "text-amber-600" },
                        { label: "2FA", value: twoFAEnabled ? "Enabled ✓" : "Disabled", color: twoFAEnabled ? "text-emerald-600" : "text-slate-400" },
                        { label: "Account Type", value: "Doctor / Therapist", color: "text-slate-600" },
                        { label: "Platform", value: "MindGuard Care", color: "text-slate-600" },
                      ].map(item => (
                        <div key={item.label} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2">
                          <span className="text-xs text-slate-600" style={{ fontWeight: 500 }}>{item.label}</span>
                          <span className={`text-xs ${item.color}`} style={{ fontWeight: 600 }}>{item.value}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <TwoFactorSetup enabled={twoFAEnabled} required={false} onStatusChange={setTwoFAEnabled} />
                  <div className="card p-5">
                    <p className="mb-3 text-sm text-slate-900" style={{ fontWeight: 700 }}>Security Best Practices</p>
                    <ul className="space-y-2 text-xs text-slate-500">
                      {[
                        "Enable 2FA to protect patient data",
                        "Never share your login credentials",
                        "Log out from shared devices",
                        "Use a strong, unique password",
                        "Report suspicious activity immediately",
                        "Keep your profile and documents up to date",
                      ].map(tip => (
                        <li key={tip} className="flex items-start gap-2">
                          <span className="mt-0.5 h-1.5 w-1.5 rounded-full bg-emerald-400 shrink-0" />
                          {tip}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </PageContainer>
    </main>
  );
}
