"use client";

import { useEffect, useState } from "react";
import Navbar from "@/components/layout/Navbar";
import PageContainer from "@/components/layout/PageContainer";
import { Button } from "@/components/ui/button";
import api from "@/lib/api";
import Link from "next/link";
import { toast } from "@/lib/toast";
import {
  Calendar, Clock, Users, IndianRupee, FileText, CheckCircle2,
  Star, Video, Phone, MessageSquare,
  ChevronRight, Settings, ShieldCheck, Download, Bell
} from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import TwoFactorSetup from "@/components/settings/TwoFactorSetup";
import PhotoUpload from "@/components/doctor/PhotoUpload";

type Session = {
  _id: string; date: string; time: string; duration: number; mode: string;
  amount: number; status: string; sessionLink: string;
  userId?: { displayName: string; avatar: string; currentRiskLevel: string };
};
type Patient = {
  user: { _id: string; displayName: string; avatar: string; currentRiskLevel: string; wellnessScore: number };
  sessionCount: number; lastSession: string; totalSpent: number;
};
type Earnings = {
  monthly: { month: string; sessions: number; gross: number; net: number; commission: number }[];
  totalNet: number; totalGross: number; totalCommission: number;
  pendingPayout: number; completedPayout: number;
  lastPayoutDate: string | null; lastPayoutAmount: number;
  payoutHistory: { date: string; amount: number; status: string }[];
  commissionRate: string; payoutStatus: string; payoutCycle: string;
  bankDetailsAdded: boolean; upiId: string;
};

const MODE_ICON: Record<string, React.ReactNode> = {
  video: <Video className="h-3 w-3" />,
  audio: <Phone className="h-3 w-3" />,
  chat: <MessageSquare className="h-3 w-3" />,
};
const RISK_COLOR: Record<string, string> = {
  low: "bg-emerald-50 text-emerald-700 border-emerald-200",
  moderate: "bg-amber-50 text-amber-700 border-amber-200",
  high: "bg-orange-50 text-orange-700 border-orange-200",
  critical: "bg-red-50 text-red-700 border-red-200",
};

// ─── AI Intake Handoff Card — Feature 4 (PDF) ────────────────────────────────
function IntakeHandoffCard({ bookingId, patientName, sessionDate, sessionTime }: {
  bookingId: string; patientName: string; sessionDate: string; sessionTime: string;
}) {
  const [summary, setSummary] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const generate = async () => {
    setLoading(true);
    try {
      const res = await api.post("/intake/generate", { bookingId });
      setSummary(res.data.data.summary);
      setExpanded(true);
    } catch { setSummary("Unable to generate summary. Patient intake form may not be filled yet."); setExpanded(true); }
    finally { setLoading(false); }
  };

  useEffect(() => {
    api.get(`/intake/${bookingId}`)
      .then(r => { if (r.data.data.form?.aiHandoffSummary) setSummary(r.data.data.form.aiHandoffSummary); })
      .catch(() => {});
  }, [bookingId]);

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs text-slate-900" style={{ fontWeight: 700 }}>{patientName}</p>
          <p className="text-[10px] text-slate-400">{sessionDate} at {sessionTime}</p>
        </div>
        <button onClick={summary ? () => setExpanded(e => !e) : generate} disabled={loading}
          className="shrink-0 rounded-lg border border-violet-200 bg-violet-50 px-3 py-1.5 text-[10px] text-violet-700 hover:bg-violet-100 transition-colors disabled:opacity-50"
          style={{ fontWeight: 700 }}>
          {loading ? "Generating..." : summary ? (expanded ? "Hide" : "View Summary") : "Generate AI Summary"}
        </button>
      </div>
      {expanded && summary && (
        <div className="mt-3 rounded-lg bg-violet-50 border border-violet-100 p-3">
          <p className="text-[10px] text-violet-600 uppercase tracking-wide mb-1" style={{ fontWeight: 600 }}>AI Patient Intake Summary</p>
          <p className="text-xs text-slate-700 leading-relaxed">{summary}</p>
          <p className="text-[10px] text-slate-400 mt-2">This is a support summary, not a clinical diagnosis.</p>
        </div>
      )}
    </div>
  );
}

// SOAP Notes modal
function NotesModal({ bookingId, onClose }: { bookingId: string; onClose: () => void }) {
  const [notes, setNotes] = useState({ subjective: "", objective: "", assessment: "", plan: "" });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      await api.put(`/sessions/${bookingId}/doctor-notes`, notes);
      setSaved(true);
      setTimeout(onClose, 1200);
    } catch { toast.error("Failed to save notes."); }
    finally { setSaving(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
      <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <p className="text-sm text-slate-900" style={{ fontWeight: 800 }}>SOAP Notes</p>
          <button onClick={onClose} className="text-xs text-slate-400 hover:text-slate-600">✕</button>
        </div>
        <div className="space-y-3 mb-5">
          {(["subjective", "objective", "assessment", "plan"] as const).map(f => (
            <div key={f}>
              <label className="block text-[10px] text-slate-500 uppercase tracking-wider mb-1" style={{ fontWeight: 600 }}>
                {f === "subjective" ? "S — Subjective" : f === "objective" ? "O — Objective" : f === "assessment" ? "A — Assessment" : "P — Plan"}
              </label>
              <textarea rows={2} value={notes[f]} onChange={e => setNotes(n => ({ ...n, [f]: e.target.value }))}
                maxLength={2000}
                placeholder={f === "subjective" ? "Patient's reported feelings..." : f === "objective" ? "Observable behaviors..." : f === "assessment" ? "Clinical impression..." : "Treatment plan..."}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 outline-none focus:border-primary resize-none" />
            </div>
          ))}
        </div>
        <div className="flex gap-3">
          <Button onClick={save} disabled={saving}
            className="flex-1 h-9 rounded-xl text-sm gradient-brand border-0 shadow-brand hover:opacity-90" style={{ fontWeight: 700 }}>
            {saving ? "Saving..." : saved ? "✓ Saved!" : "Save Notes"}
          </Button>
          <Button onClick={onClose} variant="outline" className="h-9 rounded-xl px-4 text-sm border-slate-200" style={{ fontWeight: 600 }}>Cancel</Button>
        </div>
      </div>
    </div>
  );
}

const TABS = ["overview", "sessions", "patients", "earnings", "availability", "messages", "security"] as const;
type Tab = typeof TABS[number];

export default function DoctorDashboardPage() {
  const [tab, setTab] = useState<Tab>("overview");
  const [dashboard, setDashboard] = useState<any>(null);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [earnings, setEarnings] = useState<Earnings | null>(null);
  const [loading, setLoading] = useState(true);
  const [sessionFilter, setSessionFilter] = useState("upcoming");
  const [notesFor, setNotesFor] = useState<string | null>(null);
  const [completeness, setCompleteness] = useState<{ score: number; missing: string[]; completed?: number; total?: number } | null>(null);
  const [twoFAEnabled, setTwoFAEnabled] = useState(false);
  const [conversations, setConversations] = useState<any[]>([]);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await api.get("/doctor/dashboard");
        setDashboard(res.data.data);
        // Load completeness score
        const doctorId = res.data.data?.doctor?._id;
        if (doctorId) {
          api.get(`/doctors/${doctorId}/completeness`)
            .then(r => {
              const data = r.data.data;
              setCompleteness({
                score: data.score ?? 0,
                missing: data.missing ?? (data.checks?.filter((c: any) => !c.done).map((c: any) => c.label) ?? []),
              });
            })
            .catch(() => {});
        }
        // Load 2FA status
        api.get('/2fa/status').then(r => setTwoFAEnabled(r.data.data.enabled)).catch(() => {});
      } catch { /* silent */ }
      finally { setLoading(false); }
    };
    load();
  }, []);

  useEffect(() => {
    if (tab === "sessions") {
      api.get(`/doctor/sessions?status=${sessionFilter}`).then(r => setSessions(r.data.data.sessions || [])).catch(() => {});
    }
    if (tab === "patients") {
      api.get("/doctor/patients").then(r => setPatients(r.data.data.patients || [])).catch(() => {});
    }
    if (tab === "earnings") {
      api.get("/doctor/earnings").then(r => setEarnings(r.data.data)).catch(() => {});
    }
    if (tab === "messages") {
      api.get("/doctor/conversations").then(r => setConversations(r.data.data.conversations || [])).catch(() => {});
    }
  }, [tab, sessionFilter]);

  const stats = dashboard?.stats;
  const doctor = dashboard?.doctor;

  return (
    <main className="min-h-screen bg-slate-50/50 pb-16">
      <Navbar />
      <PageContainer>
        <div className="py-6 space-y-5">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <PhotoUpload
                currentPhoto={doctor?.photo}
                doctorName={doctor?.name || "D"}
                onUploaded={(url) => setDashboard((d: any) => d ? { ...d, doctor: { ...d.doctor, photo: url } } : d)}
              />
              <div>
                <h1 className="text-lg text-slate-900" style={{ fontWeight: 800 }}>
                  {doctor ? `Dr. ${doctor.name}` : "Doctor Dashboard"}
                </h1>
                <p className="text-xs text-slate-500 capitalize">{doctor?.category?.replace("_", " ")}{doctor?.degree ? ` · ${doctor.degree}` : ""}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {doctor?.isVerified && (
                <div className="flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  <span className="text-xs text-emerald-700" style={{ fontWeight: 600 }}>Verified</span>
                </div>
              )}
              <div className="flex items-center gap-1 text-xs text-amber-600">
                <Star className="h-3.5 w-3.5 fill-amber-400 stroke-amber-400" />
                <span style={{ fontWeight: 700 }}>{doctor?.rating || "—"}</span>
                <span className="text-slate-400">({doctor?.reviewCount || 0})</span>
              </div>
              <Link href="/doctor-profile">
                <Button variant="outline" size="sm" className="h-8 rounded-xl px-3 text-xs border-slate-200" style={{ fontWeight: 600 }}>
                  Edit Profile
                </Button>
              </Link>
            </div>
          </div>

          {/* Today's date bar */}
          {!loading && stats && (
            <div className="rounded-2xl border border-slate-200 bg-white px-5 py-3 flex flex-wrap items-center gap-x-6 gap-y-2">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <Calendar className="h-3.5 w-3.5 text-primary" />
                <span style={{ fontWeight: 600 }}>{new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</span>
              </div>
              <div className="flex items-center gap-1.5 text-xs text-slate-600">
                <span className="h-2 w-2 rounded-full bg-blue-400" />
                <span><span style={{ fontWeight: 700 }}>{stats.todaySessions}</span> sessions today</span>
              </div>
              <div className="flex items-center gap-1.5 text-xs text-slate-600">
                <span className="h-2 w-2 rounded-full bg-amber-400" />
                <span><span style={{ fontWeight: 700 }}>{stats.pendingNotes}</span> notes pending</span>
              </div>
              <div className="flex items-center gap-1.5 text-xs text-slate-600">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                <span><span style={{ fontWeight: 700 }}>₹{stats.totalEarnings.toLocaleString()}</span> total earned</span>
              </div>
            </div>
          )}
          {/* Tabs */}
          <div className="flex gap-1 overflow-x-auto pb-1">
            {TABS.map(t => (
              <button key={t} onClick={() => setTab(t)}
                className={`shrink-0 rounded-full px-4 py-1.5 text-xs capitalize transition-all ${tab === t ? "bg-primary text-white" : "bg-white border border-slate-200 text-slate-600 hover:border-slate-300"}`}
                style={{ fontWeight: tab === t ? 700 : 500 }}>
                {t}
              </button>
            ))}
          </div>

          {/* Verification status banner — PDF Section 29/92 */}
          {!loading && doctor && doctor.verificationStatus !== "approved" && (
            <div className={`rounded-2xl border p-5 ${
              doctor.verificationStatus === "rejected" ? "border-red-200 bg-red-50"
              : doctor.verificationStatus === "needs_correction" ? "border-amber-200 bg-amber-50"
              : "border-blue-200 bg-blue-50"
            }`}>
              <div className="flex items-start gap-3">
                <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xl ${
                  doctor.verificationStatus === "rejected" ? "bg-red-100"
                  : doctor.verificationStatus === "needs_correction" ? "bg-amber-100"
                  : "bg-blue-100"
                }`}>
                  {doctor.verificationStatus === "rejected" ? "❌" : doctor.verificationStatus === "needs_correction" ? "⚠️" : "⏳"}
                </div>
                <div className="flex-1">
                  <p className={`text-sm mb-1 ${
                    doctor.verificationStatus === "rejected" ? "text-red-800"
                    : doctor.verificationStatus === "needs_correction" ? "text-amber-800"
                    : "text-blue-800"
                  }`} style={{ fontWeight: 800 }}>
                    {doctor.verificationStatus === "rejected" ? "Application Rejected"
                      : doctor.verificationStatus === "needs_correction" ? "Correction Required"
                      : doctor.verificationStatus === "under_review" ? "Under Review"
                      : "Verification Pending"}
                  </p>
                  <p className={`text-xs leading-relaxed ${
                    doctor.verificationStatus === "rejected" ? "text-red-700"
                    : doctor.verificationStatus === "needs_correction" ? "text-amber-700"
                    : "text-blue-700"
                  }`}>
                    {doctor.verificationStatus === "rejected"
                      ? `Your application was not approved. ${doctor.verificationNotes ? `Reason: ${doctor.verificationNotes}` : "Please contact support for details."}`
                      : doctor.verificationStatus === "needs_correction"
                      ? `Please update your documents. ${doctor.verificationNotes ? `Note: ${doctor.verificationNotes}` : ""}`
                      : doctor.verificationStatus === "under_review"
                      ? "Our team is reviewing your credentials. This typically takes 2–3 business days. You'll receive an email once approved."
                      : "Your registration is submitted. Our team will verify your credentials within 2–3 business days. You'll receive an email once approved."}
                  </p>
                  {doctor.verificationStatus !== "rejected" && (
                    <div className="mt-3 flex flex-wrap gap-2 text-[10px]">
                      {[
                        { label: "Identity Docs", done: doctor.identityVerification?.aadhaarSubmitted },
                        { label: "Degree Certificate", done: !!doctor.documents?.degreeCertificate },
                        { label: "Registration Proof", done: !!doctor.documents?.registrationProof },
                        { label: "Admin Review", done: doctor.verificationStatus === "approved" },
                      ].map(item => (
                        <span key={item.label} className={`flex items-center gap-1 rounded-full px-2.5 py-1 border ${item.done ? "bg-emerald-50 border-emerald-200 text-emerald-700" : "bg-white border-slate-200 text-slate-500"}`} style={{ fontWeight: 600 }}>
                          {item.done ? "✓" : "○"} {item.label}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {loading ? (
            <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="card h-24 skeleton" />)}</div>
          ) : (
            <>
              {/* OVERVIEW TAB */}
              {tab === "overview" && stats && (
                <div className="space-y-4">
                  {/* Stats grid */}
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {[
                      { label: "Today's Sessions", value: stats.todaySessions, icon: Calendar, color: "bg-blue-50 text-blue-600" },
                      { label: "Upcoming", value: stats.upcomingSessions, icon: Clock, color: "bg-violet-50 text-violet-600" },
                      { label: "Completed", value: stats.completedSessions, icon: CheckCircle2, color: "bg-emerald-50 text-emerald-600" },
                      { label: "Total Patients", value: stats.totalSessions, icon: Users, color: "bg-indigo-50 text-indigo-600" },
                      { label: "Pending Notes", value: stats.pendingNotes, icon: FileText, color: "bg-amber-50 text-amber-600" },
                      { label: "Net Earnings", value: `₹${stats.totalEarnings.toLocaleString()}`, icon: IndianRupee, color: "bg-emerald-50 text-emerald-600" },
                    ].map((s, i) => {
                      const Icon = s.icon;
                      return (
                        <div key={i} className="card p-4">
                          <div className={`mb-2 flex h-8 w-8 items-center justify-center rounded-lg ${s.color}`}><Icon className="h-4 w-4" /></div>
                          <p className="text-xs text-slate-400" style={{ fontWeight: 500 }}>{s.label}</p>
                          <p className="text-xl text-slate-900" style={{ fontWeight: 900 }}>{s.value}</p>
                        </div>
                      );
                    })}
                  </div>

                  {/* 2-column layout: main + sidebar */}
                  <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
                    {/* Main column */}
                    <div className="space-y-4">
                      {/* Profile completeness */}
                      {completeness && (completeness.score ?? 100) < 100 && (
                        <div className="card p-5">
                          <div className="mb-2 flex items-center justify-between">
                            <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>Profile Completeness</p>
                            <div className="flex items-center gap-2">
                              <span className={`text-sm ${completeness.score >= 80 ? "text-emerald-600" : completeness.score >= 50 ? "text-amber-600" : "text-red-500"}`} style={{ fontWeight: 800 }}>
                                {completeness.score}%
                              </span>
                              <Link href="/doctor-profile">
                                <Button size="sm" variant="outline" className="h-7 rounded-lg px-2 text-[10px] border-slate-200" style={{ fontWeight: 600 }}>Complete →</Button>
                              </Link>
                            </div>
                          </div>
                          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 mb-3">
                            <div className={`h-full rounded-full transition-all duration-700 ${completeness.score >= 80 ? "bg-emerald-500" : completeness.score >= 50 ? "bg-amber-400" : "bg-red-400"}`}
                              style={{ width: `${completeness.score}%` }} />
                          </div>
                          {(completeness.missing?.length ?? 0) > 0 && (
                            <div className="flex flex-wrap gap-1.5">
                              {(completeness.missing || []).map(m => (
                                <span key={m} className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] text-amber-700" style={{ fontWeight: 600 }}>
                                  Missing: {m}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Today's sessions */}
                      <div className="card p-5">
                        <div className="flex items-center justify-between mb-3">
                          <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>Today's Schedule</p>
                          <button onClick={() => setTab("sessions")} className="text-xs text-primary hover:underline" style={{ fontWeight: 600 }}>View all →</button>
                        </div>
                        {dashboard?.todaySessions?.length > 0 ? (
                          <div className="space-y-2">
                            {dashboard.todaySessions.map((s: Session) => (
                              <div key={s._id} className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 p-3">
                                <div className="flex items-center gap-3">
                                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white border border-slate-200 text-lg">
                                    {s.userId?.avatar || "👤"}
                                  </div>
                                  <div>
                                    <p className="text-xs text-slate-900" style={{ fontWeight: 700 }}>{s.userId?.displayName || "Patient"}</p>
                                    <div className="flex items-center gap-2 text-[10px] text-slate-400">
                                      <span>{s.time}</span>
                                      <span>·</span>
                                      <span>{s.duration}min</span>
                                      <span className="flex items-center gap-0.5 capitalize">{MODE_ICON[s.mode]} {s.mode}</span>
                                    </div>
                                  </div>
                                </div>
                                <div className="flex gap-2">
                                  {s.sessionLink && (s.sessionLink.startsWith("http://") || s.sessionLink.startsWith("https://")) ? (
                                    <a href={s.sessionLink} target="_blank" rel="noopener noreferrer">
                                      <Button size="sm" className="h-7 rounded-lg px-3 text-[10px] gradient-brand border-0" style={{ fontWeight: 700 }}>Join</Button>
                                    </a>
                                  ) : (
                                    <Button size="sm" disabled className="h-7 rounded-lg px-3 text-[10px] border-0 opacity-40" style={{ fontWeight: 700 }}>Join</Button>
                                  )}
                                  <Button size="sm" variant="outline" onClick={() => setNotesFor(s._id)}
                                    className="h-7 rounded-lg px-3 text-[10px] border-slate-200" style={{ fontWeight: 600 }}>Notes</Button>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="rounded-xl bg-slate-50 p-6 text-center">
                            <p className="text-xs text-slate-400">No sessions scheduled for today.</p>
                          </div>
                        )}
                      </div>

                      {/* Pending notes alert */}
                      {stats.pendingNotes > 0 && (
                        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <FileText className="h-5 w-5 text-amber-500 shrink-0" />
                            <div>
                              <p className="text-sm text-amber-900" style={{ fontWeight: 700 }}>{stats.pendingNotes} session notes pending</p>
                              <p className="text-xs text-amber-700">Complete SOAP notes for recent sessions</p>
                            </div>
                          </div>
                          <button onClick={() => setTab("sessions")}
                            className="rounded-xl bg-amber-500 px-3 py-1.5 text-xs text-white hover:bg-amber-600 transition-colors" style={{ fontWeight: 700 }}>
                            Write Notes
                          </button>
                        </div>
                      )}

                      {/* Upcoming sessions */}
                      {dashboard?.upcomingSessions?.length > 0 && (
                        <div className="card p-5">
                          <div className="flex items-center justify-between mb-3">
                            <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>Upcoming Sessions</p>
                            <button onClick={() => setTab("sessions")} className="text-xs text-primary hover:underline" style={{ fontWeight: 600 }}>View all →</button>
                          </div>
                          <div className="space-y-2">
                            {dashboard.upcomingSessions.slice(0, 4).map((s: Session) => (
                              <div key={s._id} className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 p-3">
                                <div className="flex items-center gap-2.5">
                                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white border border-slate-200 text-sm">
                                    {s.userId?.avatar || "👤"}
                                  </div>
                                  <div>
                                    <p className="text-xs text-slate-900" style={{ fontWeight: 700 }}>{s.userId?.displayName || "Patient"}</p>
                                    <p className="text-[10px] text-slate-400">{s.date} · {s.time} · {s.duration}min</p>
                                  </div>
                                </div>
                                <div className="flex items-center gap-1.5">
                                  <span className="flex items-center gap-0.5 text-[10px] text-slate-500 capitalize">{MODE_ICON[s.mode]} {s.mode}</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Sidebar column */}
                    <div className="space-y-4">
                      {/* Quick actions */}
                      <div className="card p-4">
                        <p className="text-xs text-slate-500 uppercase tracking-wider mb-3" style={{ fontWeight: 600 }}>Quick Access</p>
                        <div className="space-y-1">
                          {[
                            { label: "Sessions", icon: Calendar, tab: "sessions" as Tab, count: stats.upcomingSessions },
                            { label: "Patients", icon: Users, tab: "patients" as Tab, count: stats.totalSessions },
                            { label: "Earnings", icon: IndianRupee, tab: "earnings" as Tab },
                            { label: "Availability", icon: Settings, tab: "availability" as Tab },
                            { label: "Messages", icon: MessageSquare, tab: "messages" as Tab },
                            { label: "Security", icon: ShieldCheck, tab: "security" as Tab },
                          ].map(a => {
                            const Icon = a.icon;
                            return (
                              <button key={a.tab} onClick={() => setTab(a.tab)}
                                className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm text-slate-700 hover:bg-slate-50 transition-colors">
                                <div className="flex items-center gap-2.5">
                                  <Icon className="h-4 w-4 text-slate-400" />
                                  <span style={{ fontWeight: 500 }}>{a.label}</span>
                                </div>
                                <div className="flex items-center gap-1">
                                  {a.count !== undefined && (
                                    <span className="rounded-full bg-primary/10 px-1.5 py-0.5 text-[10px] text-primary" style={{ fontWeight: 700 }}>{a.count}</span>
                                  )}
                                  <ChevronRight className="h-3.5 w-3.5 text-slate-300" />
                                </div>
                              </button>
                            );
                          })}
                          <Link href="/notifications" className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm text-slate-700 hover:bg-slate-50 transition-colors">
                            <div className="flex items-center gap-2.5">
                              <Bell className="h-4 w-4 text-slate-400" />
                              <span style={{ fontWeight: 500 }}>Notifications</span>
                            </div>
                            <ChevronRight className="h-3.5 w-3.5 text-slate-300" />
                          </Link>
                        </div>
                      </div>

                      {/* Profile link */}
                      <Link href="/doctor-profile">
                        <div className="card p-4 hover:shadow-md transition-shadow cursor-pointer">
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 overflow-hidden">
                              {doctor?.photo && (doctor.photo.startsWith("http://") || doctor.photo.startsWith("https://")) ? (
                                <img src={doctor.photo} alt={doctor.name} className="h-full w-full object-cover" />
                              ) : (
                                <span className="text-lg text-slate-400" style={{ fontWeight: 800 }}>{doctor?.name?.charAt(0) || "D"}</span>
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-xs text-slate-900 truncate" style={{ fontWeight: 700 }}>Dr. {doctor?.name}</p>
                              <p className="text-[10px] text-slate-400 capitalize">{doctor?.category?.replace("_", " ")}</p>
                            </div>
                            <ChevronRight className="h-4 w-4 text-slate-300 shrink-0" />
                          </div>
                          <div className="mt-3 flex items-center gap-2">
                            {doctor?.isVerified ? (
                              <span className="flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] text-emerald-700" style={{ fontWeight: 600 }}>
                                <CheckCircle2 className="h-3 w-3" /> Verified
                              </span>
                            ) : (
                              <span className="rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] text-amber-700" style={{ fontWeight: 600 }}>
                                Pending Verification
                              </span>
                            )}
                            <span className="text-[10px] text-slate-400">Edit Profile →</span>
                          </div>
                        </div>
                      </Link>
                    </div>
                  </div>
                </div>
              )}

              {/* SESSIONS TAB */}
              {tab === "sessions" && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between flex-wrap gap-3">
                    <div className="flex gap-2">
                      {["upcoming", "completed", "cancelled"].map(f => (
                        <button key={f} onClick={() => setSessionFilter(f)}
                          className={`rounded-full px-3 py-1.5 text-xs capitalize transition-all ${sessionFilter === f ? "bg-primary text-white" : "bg-white border border-slate-200 text-slate-600 hover:border-slate-300"}`}
                          style={{ fontWeight: sessionFilter === f ? 700 : 500 }}>
                          {f}
                        </button>
                      ))}
                    </div>
                    <p className="text-xs text-slate-400">{sessions.length} session{sessions.length !== 1 ? "s" : ""}</p>
                  </div>

                  {sessions.length === 0 ? (
                    <div className="card p-12 text-center">
                      <Calendar className="h-10 w-10 text-slate-200 mx-auto mb-3" />
                      <p className="text-sm text-slate-400">No {sessionFilter} sessions.</p>
                    </div>
                  ) : (
                    <div className="card overflow-hidden">
                      {/* Table header — desktop */}
                      <div className="hidden sm:grid grid-cols-[2fr_1.5fr_1fr_1fr_1fr_auto] gap-3 px-4 py-2.5 border-b border-slate-100 bg-slate-50">
                        {["Patient", "Date & Time", "Mode", "Duration", "Amount", "Actions"].map(h => (
                          <p key={h} className="text-[10px] text-slate-400 uppercase tracking-wider" style={{ fontWeight: 600 }}>{h}</p>
                        ))}
                      </div>
                      <div className="divide-y divide-slate-50">
                        {sessions.map(s => (
                          <div key={s._id} className="grid sm:grid-cols-[2fr_1.5fr_1fr_1fr_1fr_auto] gap-3 items-center px-4 py-3 hover:bg-slate-50/50 transition-colors">
                            {/* Patient */}
                            <div className="flex items-center gap-2.5">
                              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-sm">{s.userId?.avatar || "👤"}</div>
                              <div className="min-w-0">
                                <p className="text-xs text-slate-900 truncate" style={{ fontWeight: 700 }}>{s.userId?.displayName || "Patient"}</p>
                                {s.userId?.currentRiskLevel && (
                                  <span className={`inline-block rounded-full border px-1.5 py-0.5 text-[9px] capitalize ${RISK_COLOR[s.userId.currentRiskLevel] || ""}`} style={{ fontWeight: 600 }}>
                                    {s.userId.currentRiskLevel}
                                  </span>
                                )}
                              </div>
                            </div>
                            {/* Date & Time */}
                            <div>
                              <p className="text-xs text-slate-700" style={{ fontWeight: 600 }}>{s.date}</p>
                              <p className="text-[10px] text-slate-400">{s.time}</p>
                            </div>
                            {/* Mode */}
                            <div className="flex items-center gap-1 text-xs text-slate-600 capitalize">
                              {MODE_ICON[s.mode]}
                              <span className="hidden sm:inline">{s.mode}</span>
                            </div>
                            {/* Duration */}
                            <p className="text-xs text-slate-600">{s.duration}min</p>
                            {/* Amount */}
                            <p className="text-xs text-emerald-600" style={{ fontWeight: 700 }}>₹{s.amount}</p>
                            {/* Actions */}
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {s.status === "upcoming" && s.sessionLink && (s.sessionLink.startsWith("http://") || s.sessionLink.startsWith("https://")) && (
                                <a href={s.sessionLink} target="_blank" rel="noopener noreferrer">
                                  <Button size="sm" className="h-7 rounded-lg px-2.5 text-[10px] gradient-brand border-0" style={{ fontWeight: 700 }}>Join</Button>
                                </a>
                              )}
                              <Button size="sm" variant="outline" onClick={() => setNotesFor(s._id)}
                                className="h-7 rounded-lg px-2.5 text-[10px] border-slate-200" style={{ fontWeight: 600 }}>Notes</Button>
                              <Link href={`/bookings/${s._id}/intake`}>
                                <Button size="sm" variant="outline"
                                  className="h-7 rounded-lg px-2.5 text-[10px] border-violet-200 text-violet-600 hover:bg-violet-50" style={{ fontWeight: 600 }}>
                                  Intake
                                </Button>
                              </Link>
                              <Link href={`/bookings/${s._id}/messages`}>
                                <Button size="sm" variant="outline"
                                  className="h-7 rounded-lg px-2.5 text-[10px] border-slate-200" style={{ fontWeight: 600 }}>
                                  <MessageSquare className="h-3 w-3" />
                                </Button>
                              </Link>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* PATIENTS TAB */}
              {tab === "patients" && (
                <div className="space-y-4">
                  {/* Risk-flagged patients */}
                  {patients.filter(p => p.user.currentRiskLevel === "high" || p.user.currentRiskLevel === "critical").length > 0 && (
                    <div className="rounded-2xl border border-red-200 bg-red-50/40 p-5">
                      <div className="flex items-center gap-2 mb-3">
                        <span className="h-2 w-2 rounded-full bg-red-500 animate-pulse" />
                        <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>Risk-Flagged Patients</p>
                        <span className="rounded-full bg-red-100 border border-red-200 px-2 py-0.5 text-[10px] text-red-700" style={{ fontWeight: 600 }}>
                          {patients.filter(p => p.user.currentRiskLevel === "high" || p.user.currentRiskLevel === "critical").length} flagged
                        </span>
                      </div>
                      <div className="space-y-2">
                        {patients.filter(p => p.user.currentRiskLevel === "high" || p.user.currentRiskLevel === "critical").map((p, i) => (
                          <div key={i} className="flex items-center justify-between rounded-xl bg-white border border-red-100 p-3">
                            <div className="flex items-center gap-2">
                              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-sm">{p.user.avatar}</div>
                              <div>
                                <p className="text-xs text-slate-900" style={{ fontWeight: 700 }}>{p.user.displayName}</p>
                                <span className={`rounded-full border px-2 py-0.5 text-[9px] capitalize ${RISK_COLOR[p.user.currentRiskLevel] || RISK_COLOR.high}`} style={{ fontWeight: 600 }}>
                                  {p.user.currentRiskLevel} risk
                                </span>
                              </div>
                            </div>
                            <p className="text-[10px] text-slate-400">Last: {p.lastSession}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* AI Intake Handoff — Feature 4 (PDF) */}
                  {sessions.filter(s => s.status === "upcoming").length > 0 && (
                    <div className="card p-5 border-violet-200 bg-violet-50/40">
                      <div className="flex items-center gap-2 mb-3">
                        <span className="text-lg">🧠</span>
                        <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>AI Patient Intake Summaries</p>
                        <span className="rounded-full bg-violet-100 border border-violet-200 px-2 py-0.5 text-[10px] text-violet-700" style={{ fontWeight: 600 }}>Feature 4</span>
                      </div>
                      <p className="text-xs text-slate-500 mb-3">AI-generated patient context for your upcoming sessions. Saves time — no need to ask patients to repeat themselves.</p>
                      <div className="space-y-2">
                        {sessions.filter(s => s.status === "upcoming").slice(0, 3).map(s => (
                          <IntakeHandoffCard key={s._id} bookingId={s._id} patientName={s.userId?.displayName || "Patient"} sessionDate={s.date} sessionTime={s.time} />
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Patient table */}
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-slate-500">{patients.length} unique patient{patients.length !== 1 ? "s" : ""}</p>
                  </div>
                  {patients.length === 0 ? (
                    <div className="card p-12 text-center">
                      <Users className="h-10 w-10 text-slate-200 mx-auto mb-3" />
                      <p className="text-sm text-slate-400">No patients yet.</p>
                    </div>
                  ) : (
                    <div className="card overflow-hidden">
                      <div className="hidden sm:grid grid-cols-[2fr_1fr_1fr_1fr_1fr] gap-3 px-4 py-2.5 border-b border-slate-100 bg-slate-50">
                        {["Patient", "Sessions", "Last Session", "Wellness", "Risk"].map(h => (
                          <p key={h} className="text-[10px] text-slate-400 uppercase tracking-wider" style={{ fontWeight: 600 }}>{h}</p>
                        ))}
                      </div>
                      <div className="divide-y divide-slate-50">
                        {patients.map((p, i) => (
                          <div key={i} className="grid sm:grid-cols-[2fr_1fr_1fr_1fr_1fr] gap-3 items-center px-4 py-3 hover:bg-slate-50/50 transition-colors">
                            <div className="flex items-center gap-2.5">
                              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-sm">{p.user.avatar}</div>
                              <p className="text-xs text-slate-900 truncate" style={{ fontWeight: 700 }}>{p.user.displayName}</p>
                            </div>
                            <p className="text-xs text-slate-600">{p.sessionCount}</p>
                            <p className="text-xs text-slate-500">{p.lastSession}</p>
                            <div className="flex items-center gap-1.5">
                              <div className="h-1.5 w-16 overflow-hidden rounded-full bg-slate-100">
                                <div className="h-full rounded-full bg-emerald-400" style={{ width: `${p.user.wellnessScore}%` }} />
                              </div>
                              <span className="text-[10px] text-slate-400">{p.user.wellnessScore}</span>
                            </div>
                            <span className={`inline-block rounded-full border px-2 py-0.5 text-[9px] capitalize ${RISK_COLOR[p.user.currentRiskLevel] || RISK_COLOR.low}`} style={{ fontWeight: 600 }}>
                              {p.user.currentRiskLevel}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* EARNINGS TAB — Full Payout Ledger (PDF Section 84) */}
              {tab === "earnings" && earnings && (
                <div className="space-y-4">
                  {/* Ledger summary cards */}
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {[
                      { label: "Total Earned (Net)", value: `₹${earnings.totalNet.toLocaleString()}`, sub: "80% of gross", color: "text-emerald-600" },
                      { label: "Pending Payout", value: `₹${earnings.pendingPayout.toLocaleString()}`, sub: "Not yet paid out", color: "text-amber-600" },
                      { label: "Completed Payout", value: `₹${earnings.completedPayout.toLocaleString()}`, sub: "Already paid out", color: "text-blue-600" },
                      { label: "Platform Commission", value: `₹${earnings.totalCommission.toLocaleString()}`, sub: earnings.commissionRate, color: "text-slate-500" },
                    ].map((s, i) => (
                      <div key={i} className="card p-4">
                        <p className="text-xs text-slate-400 mb-1" style={{ fontWeight: 500 }}>{s.label}</p>
                        <p className={`text-xl ${s.color}`} style={{ fontWeight: 900 }}>{s.value}</p>
                        <p className="text-[10px] text-slate-400 mt-0.5">{s.sub}</p>
                      </div>
                    ))}
                  </div>

                  {/* Monthly chart */}
                  {earnings.monthly.length > 0 && (
                    <div className="card p-5">
                      <p className="mb-4 text-sm text-slate-900" style={{ fontWeight: 700 }}>Monthly Earnings</p>
                      <ResponsiveContainer width="100%" height={200}>
                        <BarChart data={[...earnings.monthly].reverse()}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                          <XAxis dataKey="month" tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                          <YAxis tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} tickFormatter={v => `₹${v}`} />
                          <Tooltip formatter={(v: any) => [`₹${v}`, ""]} contentStyle={{ fontSize: 11, borderRadius: 8, border: "1px solid #e2e8f0" }} />
                          <Bar dataKey="net" fill="#6c63ff" radius={[4, 4, 0, 0]} name="Net Earnings" />
                          <Bar dataKey="commission" fill="#e2e8f0" radius={[4, 4, 0, 0]} name="Commission" />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}

                  {/* Monthly statement table */}
                  {earnings.monthly.length > 0 && (
                    <div className="card p-5">
                      <div className="flex items-center justify-between mb-3">
                        <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>Monthly Statement</p>
                        <button
                          onClick={() => {
                            // Download statement as CSV
                            const rows = [
                              ["Month", "Sessions", "Gross (₹)", "Commission 20% (₹)", "Your Net 80% (₹)"],
                              ...earnings.monthly.map(m => [
                                m.month, m.sessions, m.gross,
                                m.commission ?? Math.round(m.gross * 0.2),
                                m.net,
                              ]),
                              ["TOTAL", earnings.monthly.reduce((s, m) => s + m.sessions, 0),
                                earnings.totalGross, earnings.totalCommission, earnings.totalNet],
                            ];
                            const csv = rows.map(r => r.join(",")).join("\n");
                            const blob = new Blob([csv], { type: "text/csv" });
                            const url = URL.createObjectURL(blob);
                            const a = document.createElement("a");
                            a.href = url; a.download = `mindguard-earnings-${new Date().toISOString().slice(0,7)}.csv`; a.click();
                            URL.revokeObjectURL(url);
                          }}
                          className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 transition-colors"
                          style={{ fontWeight: 600 }}
                        >
                          <Download className="h-3 w-3" /> Download CSV
                        </button>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs">
                          <thead>
                            <tr className="border-b border-slate-100">
                              {["Month", "Sessions", "Gross", "Commission (20%)", "Your Net (80%)"].map(h => (
                                <th key={h} className="pb-2 text-left text-slate-400" style={{ fontWeight: 600 }}>{h}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {earnings.monthly.map(m => (
                              <tr key={m.month} className="border-b border-slate-50">
                                <td className="py-2 text-slate-700" style={{ fontWeight: 600 }}>{m.month}</td>
                                <td className="py-2 text-slate-500">{m.sessions}</td>
                                <td className="py-2 text-slate-700">₹{m.gross.toLocaleString()}</td>
                                <td className="py-2 text-slate-400">₹{m.commission?.toLocaleString() || Math.round(m.gross * 0.2).toLocaleString()}</td>
                                <td className="py-2 text-emerald-600" style={{ fontWeight: 700 }}>₹{m.net.toLocaleString()}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {/* Payout request card */}
                  <div className="card p-5">
                    <p className="text-sm text-slate-900 mb-3" style={{ fontWeight: 700 }}>Payout Details</p>
                    <div className="space-y-2 text-xs text-slate-600 mb-4">
                      <div className="flex justify-between"><span>Payout Cycle</span><span style={{ fontWeight: 600 }}>{earnings.payoutCycle}</span></div>
                      <div className="flex justify-between"><span>Status</span>
                        <span className={`capitalize ${earnings.payoutStatus === 'requested' ? 'text-amber-600' : earnings.payoutStatus === 'paid' ? 'text-emerald-600' : 'text-slate-500'}`} style={{ fontWeight: 600 }}>
                          {earnings.payoutStatus}
                        </span>
                      </div>
                      <div className="flex justify-between"><span>Commission Rate</span><span style={{ fontWeight: 600 }}>{earnings.commissionRate}</span></div>
                      {earnings.lastPayoutDate && (
                        <div className="flex justify-between">
                          <span>Last Payout</span>
                          <span style={{ fontWeight: 600 }}>₹{earnings.lastPayoutAmount.toLocaleString()} on {new Date(earnings.lastPayoutDate).toLocaleDateString("en-IN")}</span>
                        </div>
                      )}
                      {earnings.upiId && (
                        <div className="flex justify-between"><span>UPI ID</span><span style={{ fontWeight: 600 }}>{earnings.upiId}</span></div>
                      )}
                    </div>

                    {/* Payment method icons — PDF Section 24 */}
                    <div className="mb-4 flex items-center gap-2">
                      <span className="text-[10px] text-slate-400">Payout via:</span>
                      {["UPI", "NEFT", "IMPS"].map(m => (
                        <span key={m} className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[10px] text-slate-600" style={{ fontWeight: 600 }}>{m}</span>
                      ))}
                    </div>

                    {!earnings.bankDetailsAdded && (
                      <p className="text-[10px] text-amber-600 mb-3">⚠️ Add bank/UPI details in your profile to request payouts.</p>
                    )}

                    {earnings.bankDetailsAdded && earnings.payoutStatus !== 'requested' && earnings.pendingPayout >= 100 && (
                      <Button onClick={async () => {
                        try {
                          const res = await api.post("/doctor/payout-request");
                          toast.success(res.data.message);
                          const r = await api.get("/doctor/earnings");
                          setEarnings(r.data.data);
                        } catch (e: any) { toast.error(e?.response?.data?.message || "Payout request failed."); }
                      }} className="w-full h-9 rounded-xl text-sm gradient-brand border-0 shadow-brand hover:opacity-90" style={{ fontWeight: 700 }}>
                        Request Payout — ₹{earnings.pendingPayout.toLocaleString()}
                      </Button>
                    )}
                    {earnings.pendingPayout < 100 && earnings.bankDetailsAdded && (
                      <p className="text-[10px] text-slate-400">Minimum payout is ₹100. Keep earning!</p>
                    )}
                    {earnings.payoutStatus === 'requested' && (
                      <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-700" style={{ fontWeight: 600 }}>
                        ✓ Payout of ₹{earnings.pendingPayout.toLocaleString()} requested — processing within 3-5 business days
                      </div>
                    )}
                  </div>

                  {/* Bank Details / UPI Setup — PDF Section 3 */}
                  <BankDetailsCard onSaved={() => api.get("/doctor/earnings").then(r => setEarnings(r.data.data)).catch(() => {})} />
                </div>
              )}

              {/* AVAILABILITY TAB */}
              {tab === "availability" && (
                <AvailabilityManager />
              )}

              {/* MESSAGES TAB */}
              {tab === "messages" && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>Patient Conversations</p>
                      <p className="text-xs text-slate-400 mt-0.5">All message threads with your patients</p>
                    </div>
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-500" style={{ fontWeight: 600 }}>
                      {conversations.length} thread{conversations.length !== 1 ? "s" : ""}
                    </span>
                  </div>

                  {conversations.length === 0 ? (
                    <div className="card p-12 text-center">
                      <MessageSquare className="h-10 w-10 text-slate-200 mx-auto mb-3" />
                      <p className="text-sm text-slate-400">No conversations yet.</p>
                      <p className="text-xs text-slate-300 mt-1">Messages from patients will appear here.</p>
                    </div>
                  ) : (
                    <div className="card overflow-hidden divide-y divide-slate-50">
                      {conversations.map((c, i) => (
                        <Link key={i} href={`/bookings/${c.bookingId}/messages`}
                          className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50/50 transition-colors">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-sm">
                            {c.patient?.avatar || "👤"}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-xs text-slate-900 truncate" style={{ fontWeight: c.unreadCount > 0 ? 700 : 600 }}>
                                {c.patient?.displayName || "Patient"}
                              </p>
                              {c.lastMessage && (
                                <span className="text-[10px] text-slate-400 shrink-0">
                                  {new Date(c.lastMessage.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                                </span>
                              )}
                            </div>
                            <p className="text-[10px] text-slate-400 truncate mt-0.5">
                              {c.lastMessage ? c.lastMessage.content : `Session: ${c.date} at ${c.time}`}
                            </p>
                          </div>
                          {c.unreadCount > 0 && (
                            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-[9px] text-white" style={{ fontWeight: 800 }}>
                              {c.unreadCount}
                            </span>
                          )}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* SECURITY TAB */}
              {tab === "security" && (
                <div className="space-y-4 max-w-lg">
                  <div>
                    <p className="text-sm text-slate-900 mb-1" style={{ fontWeight: 700 }}>Account Security</p>
                    <p className="text-xs text-slate-500">Protect your doctor account and patient data.</p>
                  </div>

                  {/* Account info */}
                  <div className="card p-5">
                    <p className="text-sm text-slate-900 mb-3" style={{ fontWeight: 700 }}>Account Status</p>
                    <div className="space-y-2">
                      {[
                        { label: "Verification", status: doctor?.isVerified ? "Verified ✓" : "Pending", color: doctor?.isVerified ? "text-emerald-600" : "text-amber-600" },
                        { label: "2FA", status: twoFAEnabled ? "Enabled ✓" : "Disabled", color: twoFAEnabled ? "text-emerald-600" : "text-slate-400" },
                        { label: "Account Type", status: "Doctor / Therapist", color: "text-slate-600" },
                      ].map(item => (
                        <div key={item.label} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2">
                          <span className="text-xs text-slate-600" style={{ fontWeight: 500 }}>{item.label}</span>
                          <span className={`text-xs ${item.color}`} style={{ fontWeight: 600 }}>{item.status}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <TwoFactorSetup
                    enabled={twoFAEnabled}
                    required={false}
                    onStatusChange={setTwoFAEnabled}
                  />
                  <div className="card p-5">
                    <div className="flex items-center gap-2 mb-3">
                      <ShieldCheck className="h-4 w-4 text-emerald-500" />
                      <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>Security Best Practices</p>
                    </div>
                    <ul className="space-y-2 text-xs text-slate-500">
                      {[
                        "Enable 2FA to protect patient data",
                        "Never share your login credentials",
                        "Log out from shared devices",
                        "Use a strong, unique password",
                        "Report suspicious activity immediately",
                        "Keep your profile information up to date",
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
            </>
          )}
        </div>
      </PageContainer>

      {notesFor && <NotesModal bookingId={notesFor} onClose={() => setNotesFor(null)} />}
    </main>
  );
}

// ─── Availability Manager Component ──────────────────────────────────────────
const DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];
const DAY_SHORT = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const TIME_SLOTS = ["09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00", "18:00", "19:00", "20:00"];

// ─── Bank Details Card ────────────────────────────────────────────────────────
function BankDetailsCard({ onSaved }: { onSaved: () => void }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ accountName: "", accountNumber: "", ifscCode: "", panNumber: "", upiId: "", phonePeNumber: "", paytmNumber: "" });
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.put("/doctor/bank-details", form);
      toast.success("Bank details saved! You can now request payouts.");
      setOpen(false);
      onSaved();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "Failed to save bank details.");
    } finally { setSaving(false); }
  };

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between mb-3">
        <div>
          <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>Bank & UPI Details</p>
          <p className="text-[10px] text-slate-400 mt-0.5">Required to receive payouts. Stored encrypted.</p>
        </div>
        <button onClick={() => setOpen(o => !o)}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 transition-colors"
          style={{ fontWeight: 600 }}>
          {open ? "Cancel" : "Update Details"}
        </button>
      </div>

      {open && (
        <div className="space-y-3 mt-3 border-t border-slate-100 pt-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[10px] text-slate-500 uppercase tracking-wide" style={{ fontWeight: 600 }}>Account Holder Name</label>
              <input value={form.accountName} onChange={e => setForm(f => ({ ...f, accountName: e.target.value }))}
                placeholder="Dr. Full Name" className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:border-primary" />
            </div>
            <div>
              <label className="mb-1 block text-[10px] text-slate-500 uppercase tracking-wide" style={{ fontWeight: 600 }}>UPI ID</label>
              <input value={form.upiId} onChange={e => setForm(f => ({ ...f, upiId: e.target.value }))}
                placeholder="name@upi" className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:border-primary" />
            </div>
            <div>
              <label className="mb-1 block text-[10px] text-slate-500 uppercase tracking-wide" style={{ fontWeight: 600 }}>PhonePe Number</label>
              <input value={form.phonePeNumber} onChange={e => setForm(f => ({ ...f, phonePeNumber: e.target.value }))}
                placeholder="+91 XXXXX XXXXX" className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:border-primary" />
            </div>
            <div>
              <label className="mb-1 block text-[10px] text-slate-500 uppercase tracking-wide" style={{ fontWeight: 600 }}>Paytm Number</label>
              <input value={form.paytmNumber} onChange={e => setForm(f => ({ ...f, paytmNumber: e.target.value }))}
                placeholder="+91 XXXXX XXXXX" className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:border-primary" />
            </div>
            <div>
              <label className="mb-1 block text-[10px] text-slate-500 uppercase tracking-wide" style={{ fontWeight: 600 }}>Bank Account Number</label>
              <input value={form.accountNumber} onChange={e => setForm(f => ({ ...f, accountNumber: e.target.value }))}
                placeholder="XXXXXXXXXXXX" type="password" className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:border-primary" />
            </div>
            <div>
              <label className="mb-1 block text-[10px] text-slate-500 uppercase tracking-wide" style={{ fontWeight: 600 }}>IFSC Code</label>
              <input value={form.ifscCode} onChange={e => setForm(f => ({ ...f, ifscCode: e.target.value.toUpperCase() }))}
                placeholder="SBIN0001234" className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:border-primary" />
            </div>
          </div>
          <p className="text-[10px] text-slate-400">🔒 All bank details are encrypted with AES-256. Never shared publicly.</p>
          <Button onClick={handleSave} disabled={saving || !form.accountName}
            className="w-full h-9 rounded-xl text-sm gradient-brand border-0 shadow-brand hover:opacity-90" style={{ fontWeight: 700 }}>
            {saving ? "Saving..." : "Save Bank Details"}
          </Button>
        </div>
      )}
    </div>
  );
}

function AvailabilityManager() {
  const [availability, setAvailability] = useState<Record<string, string[]>>({});
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);

  // Load existing availability on mount
  useEffect(() => {
    api.get("/doctor/dashboard").then(r => {
      const avail: Record<string, string[]> = {};
      (r.data.data?.doctor?.availability || []).forEach((a: any) => {
        avail[a.day] = a.slots || [];
      });
      setAvailability(avail);
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const toggleSlot = (day: string, slot: string) => {
    setAvailability(prev => {
      const daySlots = prev[day] || [];
      return {
        ...prev,
        [day]: daySlots.includes(slot) ? daySlots.filter(s => s !== slot) : [...daySlots, slot].sort(),
      };
    });
    setSaved(false);
  };

  const toggleDay = (day: string) => {
    setAvailability(prev => {
      const hasAll = TIME_SLOTS.every(s => (prev[day] || []).includes(s));
      return { ...prev, [day]: hasAll ? [] : [...TIME_SLOTS] };
    });
    setSaved(false);
  };

  const save = async () => {
    setSaving(true);
    try {
      const avail = DAYS.map(day => ({
        day,
        slots: (availability[day] || []).sort(),
        isAvailable: (availability[day] || []).length > 0,
      }));
      await api.put("/doctor/availability", { availability: avail });
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch { toast.error("Failed to save availability."); }
    finally { setSaving(false); }
  };

  const totalSlots = DAYS.reduce((sum, d) => sum + (availability[d]?.length || 0), 0);

  if (loading) return <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="card h-16 skeleton" />)}</div>;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>Weekly Availability</p>
          <p className="text-xs text-slate-400">{totalSlots} slots selected across the week</p>
        </div>
        <Button onClick={save} disabled={saving}
          className="h-8 rounded-xl px-4 text-xs gradient-brand border-0 shadow-brand hover:opacity-90" style={{ fontWeight: 700 }}>
          {saving ? "Saving..." : saved ? "✓ Saved" : "Save Availability"}
        </Button>
      </div>

      {/* Week grid — visual calendar style */}
      <div className="card overflow-hidden">
        {/* Day headers */}
        <div className="grid border-b border-slate-100" style={{ gridTemplateColumns: "80px repeat(7, 1fr)" }}>
          <div className="border-r border-slate-100 bg-slate-50 p-2" />
          {DAYS.map((day, i) => {
            const slotCount = availability[day]?.length || 0;
            const allSelected = TIME_SLOTS.every(s => (availability[day] || []).includes(s));
            return (
              <div key={day} className="border-r border-slate-100 bg-slate-50 p-2 text-center last:border-r-0">
                <button onClick={() => toggleDay(day)} className="w-full group">
                  <p className="text-[10px] text-slate-500 uppercase tracking-wide" style={{ fontWeight: 600 }}>{DAY_SHORT[i]}</p>
                  <div className={`mx-auto mt-1 h-5 w-5 rounded-full flex items-center justify-center text-[9px] transition-all ${allSelected ? "bg-primary text-white" : slotCount > 0 ? "bg-primary/20 text-primary" : "bg-slate-200 text-slate-400 group-hover:bg-slate-300"}`} style={{ fontWeight: 700 }}>
                    {slotCount}
                  </div>
                </button>
              </div>
            );
          })}
        </div>

        {/* Time rows */}
        <div className="overflow-y-auto" style={{ maxHeight: "420px" }}>
          {TIME_SLOTS.map(slot => (
            <div key={slot} className="grid border-b border-slate-50 last:border-b-0 hover:bg-slate-50/50 transition-colors" style={{ gridTemplateColumns: "80px repeat(7, 1fr)" }}>
              {/* Time label */}
              <div className="border-r border-slate-100 px-3 py-2.5 flex items-center">
                <span className="text-[10px] text-slate-400" style={{ fontWeight: 600 }}>{slot}</span>
              </div>
              {/* Day cells */}
              {DAYS.map(day => {
                const active = (availability[day] || []).includes(slot);
                return (
                  <button key={day} onClick={() => toggleSlot(day, slot)}
                    className={`border-r border-slate-50 last:border-r-0 py-2.5 px-1 transition-all ${active ? "bg-primary/10 hover:bg-primary/20" : "hover:bg-slate-100"}`}>
                    <div className={`mx-auto h-4 w-4 rounded transition-all ${active ? "bg-primary shadow-sm shadow-primary/30 scale-110" : "bg-slate-200 hover:bg-slate-300"}`} />
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-4 text-[10px] text-slate-400">
        <div className="flex items-center gap-1.5">
          <div className="h-3 w-3 rounded bg-primary" />
          <span>Available</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="h-3 w-3 rounded bg-slate-200" />
          <span>Unavailable</span>
        </div>
        <span>· Click a day header to toggle all slots</span>
      </div>
    </div>
  );
}
