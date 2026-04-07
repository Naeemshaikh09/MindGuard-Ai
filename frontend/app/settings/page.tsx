"use client";

import { useEffect, useState } from "react";
import Navbar from "@/components/layout/Navbar";
import PageContainer from "@/components/layout/PageContainer";
import AuthGuard from "@/components/auth/AuthGuard";
import { Button } from "@/components/ui/button";
import { Download, Trash2, Shield, Bell, Zap, TrendingUp, Mail, Phone, Sun, Moon } from "lucide-react";
import { Input } from "@/components/ui/input";
import { getToken, clearStorage } from "@/lib/storage";
import { useRouter } from "next/navigation";
import api from "@/lib/api";
import { useMoodReminder } from "@/components/MoodReminder";
import Link from "next/link";
import { useLanguage } from "@/context/LanguageContext";
import TwoFactorSetup from "@/components/settings/TwoFactorSetup";
import { useTheme } from "@/context/ThemeContext";

type Sub = { plan: string; status: string; endDate?: string; billingCycle?: string; amount?: number };

const PLAN_LABEL: Record<string, string> = { free: "Free", plus: "Plus", care: "Care" };
const PLAN_COLOR: Record<string, string> = {
  free: "bg-slate-100 text-slate-600 border-slate-200",
  plus: "bg-violet-50 text-violet-700 border-violet-200",
  care: "bg-sky-50 text-sky-700 border-sky-200",
};

export default function SettingsPage() {
  const router = useRouter();
  const { t } = useLanguage();
  const { isDark, toggle: toggleDark } = useTheme();
  const [exporting, setExporting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [msg, setMsg] = useState("");
  const [sub, setSub] = useState<Sub | null>(null);
  const [notifPrefs, setNotifPrefs] = useState({ notifications: true, weeklyReport: true });
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [emergencyContact, setEmergencyContact] = useState({ name: "", phone: "" });
  const [savingEmergency, setSavingEmergency] = useState(false);
  const [email, setEmail] = useState("");
  const [emailVerified, setEmailVerified] = useState(false);
  const [verifyOtp, setVerifyOtp] = useState("");
  const [showOtpInput, setShowOtpInput] = useState(false);
  const [savingEmail, setSavingEmail] = useState(false);
  const [twoFAEnabled, setTwoFAEnabled] = useState(false);
  const [twoFARequired, setTwoFARequired] = useState(false);
  // Feature 7 — Consent Dashboard
  const [consent, setConsent] = useState({
    aiAnalysisEnabled: true,
    transcriptEnabled: true,
    whatsappEnabled: false,
    reportSharingEnabled: false,
    trustedContactEnabled: false,
  });
  const [savingConsent, setSavingConsent] = useState(false);
  const { permission, reminderTime, setReminderTime, saved, enable, disable, test } = useMoodReminder();

  // Auto-clear feedback message after 4 seconds
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(""), 4000);
    return () => clearTimeout(t);
  }, [msg]);

  useEffect(() => {
    api.get("/subscription/my").then(r => setSub(r.data.data.subscription)).catch(() => {});
    api.get("/auth/me").then(r => {
      const u = r.data.data.user;
      if (u?.settings) setNotifPrefs({ notifications: u.settings.notifications ?? true, weeklyReport: u.settings.weeklyReport ?? true });
      if (u?.emergencyContact) setEmergencyContact({ name: u.emergencyContact.name || "", phone: u.emergencyContact.phone || "" });
      if (u?.email) setEmail(u.email);
      if (u?.emailVerified) setEmailVerified(u.emailVerified);
    }).catch(() => {});
    // Load 2FA status for doctors and admins
    api.get("/2fa/status").then(r => {
      setTwoFAEnabled(r.data.data.enabled);
      setTwoFARequired(r.data.data.required);
    }).catch(() => {});
    // Load consent/privacy settings
    api.get("/auth/privacy").then(r => {
      if (r.data.data.privacy) setConsent(r.data.data.privacy);
    }).catch(() => {});
  }, []);

  const saveEmail = async () => {
    setSavingEmail(true);
    try {
      // Request OTP for verification
      const res = await api.post("/auth/verify-email/request", { email: email.trim() });
      setShowOtpInput(true);
      setMsg(res.data.devOTP ? `Dev OTP: ${res.data.devOTP}` : "OTP sent to your email.");
    } catch { setMsg("Failed to send OTP."); }
    finally { setSavingEmail(false); }
  };

  const confirmEmailOtp = async () => {
    setSavingEmail(true);
    try {
      await api.post("/auth/verify-email/confirm", { email: email.trim(), otp: verifyOtp });
      setEmailVerified(true);
      setShowOtpInput(false);
      setVerifyOtp("");
      setMsg("Email verified successfully!");
    } catch (e: any) { setMsg(e?.response?.data?.message || "Invalid OTP."); }
    finally { setSavingEmail(false); }
  };

  const saveNotifPrefs = async () => {
    setSavingPrefs(true);
    try {
      await api.put("/auth/profile", { settings: notifPrefs });
      setMsg("Notification preferences saved.");
    } catch { setMsg("Failed to save preferences."); }
    finally { setSavingPrefs(false); }
  };

  const saveConsent = async () => {
    setSavingConsent(true);
    try {
      await api.put("/auth/privacy", consent);
      setMsg("Privacy settings saved.");
    } catch { setMsg("Failed to save privacy settings."); }
    finally { setSavingConsent(false); }
  };

  const saveEmergencyContact = async () => {
    setSavingEmergency(true);
    try {
      await api.put("/auth/profile", { emergencyContact });
      setMsg("Emergency contact saved.");
    } catch { setMsg("Failed to save emergency contact."); }
    finally { setSavingEmergency(false); }
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const token = getToken();
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"}/export/my-data`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = `mindguard-data-${Date.now()}.json`; a.click();
      URL.revokeObjectURL(url);
      setMsg("Data downloaded successfully.");
    } catch { setMsg("Export failed. Please try again."); }
    finally { setExporting(false); }
  };

  const handleDelete = async () => {
    if (!confirm("Delete your account and ALL data permanently? This cannot be undone.")) return;
    setDeleting(true);
    try {
      await api.delete("/auth/account");
      clearStorage();
      router.push("/");
    } catch { setMsg("Failed to delete account."); setDeleting(false); }
  };

  return (
    <AuthGuard>
      <main className="min-h-screen bg-slate-50/50 pb-16">
        <Navbar />
        <PageContainer>
          <div className="mx-auto max-w-xl py-6 space-y-4">
            <div>
              <h1 className="text-lg text-slate-900" style={{ fontWeight: 800 }}>{t("settings.title")}</h1>
              <p className="text-xs text-slate-500">Manage your data under India&apos;s DPDP Act 2023.</p>
            </div>

            {/* Subscription */}
            <div className="card p-5">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                  <Zap className="h-4 w-4" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>{t("settings.sub")}</p>
                    {sub && (
                      <span className={`rounded-full border px-2.5 py-0.5 text-xs capitalize ${PLAN_COLOR[sub.plan] || PLAN_COLOR.free}`} style={{ fontWeight: 700 }}>
                        {PLAN_LABEL[sub.plan] || sub.plan}
                      </span>
                    )}
                  </div>
                  {sub ? (
                    <div className="mt-1.5 space-y-1">
                      <p className="text-xs text-slate-500">
                        Status: <span className="capitalize" style={{ fontWeight: 600 }}>{sub.status}</span>
                        {sub.endDate && ` · Renews ${new Date(sub.endDate).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}`}
                      </p>
                      {sub.plan === "free" && (
                        <p className="text-xs text-slate-400">20 AI chats/day · Basic features</p>
                      )}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400 mt-1">Loading...</p>
                  )}
                  <div className="mt-3 flex gap-2">
                    {sub?.plan === "free" ? (
                      <Link href="/upgrade">
                        <Button size="sm" className="h-8 rounded-lg text-xs gradient-brand border-0 shadow-brand hover:opacity-90" style={{ fontWeight: 700 }}>
                          Upgrade Plan
                        </Button>
                      </Link>
                    ) : (
                      <Link href="/upgrade">
                        <Button size="sm" variant="outline" className="h-8 rounded-lg text-xs border-slate-200" style={{ fontWeight: 600 }}>
                          Manage Plan
                        </Button>
                      </Link>
                    )}
                    <Link href="/progress">
                      <Button size="sm" variant="outline" className="h-8 rounded-lg text-xs border-slate-200" style={{ fontWeight: 600 }}>
                        <TrendingUp className="mr-1.5 h-3 w-3" /> My Progress
                      </Button>
                    </Link>
                  </div>
                </div>
              </div>
            </div>

            {/* Email for notifications */}
            <div className="card p-5">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                  <Mail className="h-4 w-4" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>{t("settings.email")}</p>
                    {emailVerified && (
                      <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] text-emerald-700" style={{ fontWeight: 600 }}>✓ Verified</span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 mb-3">Receive booking confirmations, session summaries, and weekly reports.</p>
                  <Input type="email" value={email} onChange={e => { setEmail(e.target.value); setEmailVerified(false); setShowOtpInput(false); }}
                    placeholder="your@email.com"
                    className="h-9 rounded-lg border-slate-200 bg-slate-50 text-sm mb-2" />
                  {showOtpInput ? (
                    <div className="flex gap-2">
                      <Input value={verifyOtp} onChange={e => setVerifyOtp(e.target.value)}
                        placeholder="Enter OTP from email" maxLength={6}
                        className="h-9 rounded-lg border-slate-200 bg-slate-50 text-sm flex-1" />
                      <Button size="sm" onClick={confirmEmailOtp} disabled={savingEmail || !verifyOtp}
                        className="h-9 rounded-lg text-xs gradient-brand border-0" style={{ fontWeight: 700 }}>
                        {savingEmail ? "..." : "Verify"}
                      </Button>
                    </div>
                  ) : (
                    <Button size="sm" onClick={saveEmail} disabled={savingEmail || !email.trim()}
                      variant="outline" className="h-8 rounded-lg text-xs border-slate-200" style={{ fontWeight: 600 }}>
                      {savingEmail ? "Sending OTP..." : emailVerified ? "Update Email" : "Verify Email"}
                    </Button>
                  )}
                </div>
              </div>
            </div>

            {/* 2FA — shown for doctors and admins */}
            {(twoFAEnabled || twoFARequired) && (
              <TwoFactorSetup
                enabled={twoFAEnabled}
                required={twoFARequired}
                onStatusChange={setTwoFAEnabled}
              />
            )}

            {/* Emergency Contact */}
            <div className="card p-5">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600">
                  <Phone className="h-4 w-4" />
                </div>
                <div className="flex-1">
                  <p className="text-sm text-slate-900 mb-1" style={{ fontWeight: 700 }}>{t("settings.emergency")}</p>
                  <p className="text-xs text-slate-500 mb-3">Someone we can alert if you're in crisis. Completely private.</p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-[10px] text-slate-500 uppercase tracking-wide" style={{ fontWeight: 600 }}>Name</label>
                      <Input value={emergencyContact.name} onChange={e => setEmergencyContact(c => ({ ...c, name: e.target.value }))}
                        placeholder="Contact name" className="h-9 rounded-lg border-slate-200 bg-slate-50 text-sm" />
                    </div>
                    <div>
                      <label className="mb-1 block text-[10px] text-slate-500 uppercase tracking-wide" style={{ fontWeight: 600 }}>Phone</label>
                      <Input value={emergencyContact.phone} onChange={e => setEmergencyContact(c => ({ ...c, phone: e.target.value }))}
                        placeholder="+91 XXXXX XXXXX" className="h-9 rounded-lg border-slate-200 bg-slate-50 text-sm" />
                    </div>
                  </div>
                  <Button size="sm" onClick={saveEmergencyContact} disabled={savingEmergency}
                    variant="outline" className="mt-3 h-8 rounded-lg text-xs border-slate-200" style={{ fontWeight: 600 }}>
                    {savingEmergency ? "Saving..." : "Save Emergency Contact"}
                  </Button>
                </div>
              </div>
            </div>

            {/* Notifications */}
            <div className="card p-5">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                  <Bell className="h-4 w-4" />
                </div>
                <div className="flex-1">
                  <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>Mood Reminders</p>
                  <p className="mt-0.5 text-xs text-slate-500">Get a daily nudge to log your mood.</p>
                  {permission === "granted" && saved ? (
                    <div className="mt-3 flex items-center gap-2">
                      <input type="time" value={reminderTime} onChange={e => setReminderTime(e.target.value)}
                        className="h-8 rounded-lg border border-slate-200 bg-slate-50 px-2 text-xs outline-none focus:border-primary" />
                      <Button size="sm" variant="outline" onClick={() => enable(reminderTime)} className="h-8 rounded-lg text-xs border-slate-200" style={{ fontWeight: 600 }}>Update</Button>
                      <Button size="sm" variant="ghost" onClick={test} className="h-8 rounded-lg text-xs text-slate-500" style={{ fontWeight: 500 }}>Test</Button>
                      <Button size="sm" variant="ghost" onClick={disable} className="h-8 rounded-lg text-xs text-red-500 hover:bg-red-50" style={{ fontWeight: 500 }}>Disable</Button>
                    </div>
                  ) : (
                    <Button size="sm" onClick={() => enable(reminderTime)} className="mt-3 h-8 rounded-lg text-xs gradient-brand border-0" style={{ fontWeight: 700 }}>
                      Enable Reminders
                    </Button>
                  )}
                </div>
              </div>
            </div>

            {/* Dark Mode */}
            <div className="card p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${isDark ? "bg-slate-800 text-amber-400" : "bg-amber-50 text-amber-600"}`}>
                    {isDark ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
                  </div>
                  <div>
                    <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>
                      {isDark ? "Dark Mode" : "Light Mode"}
                    </p>
                    <p className="text-xs text-slate-500">
                      {isDark ? "Switch to light theme" : "Switch to dark theme"}
                    </p>
                  </div>
                </div>
                <button
                  onClick={toggleDark}
                  className={`relative h-6 w-11 rounded-full transition-colors ${isDark ? "bg-primary" : "bg-slate-200"}`}
                  aria-label="Toggle dark mode"
                >
                  <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${isDark ? "translate-x-5" : "translate-x-0.5"}`} />
                </button>
              </div>
            </div>

            {/* Notification Preferences */}
            <div className="card p-5">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <Mail className="h-4 w-4" />
                </div>
                <div className="flex-1">
                  <p className="text-sm text-slate-900 mb-3" style={{ fontWeight: 700 }}>{t("settings.notif")}</p>
                  <div className="space-y-3">
                    {[
                      { key: "notifications" as const, label: "AI Check-ins", desc: "Receive gentle check-in messages when inactive for 3 days" },
                      { key: "weeklyReport" as const, label: "Weekly Report", desc: "Get your weekly wellness summary every Sunday" },
                    ].map(pref => (
                      <div key={pref.key} className="flex items-center justify-between">
                        <div>
                          <p className="text-xs text-slate-700" style={{ fontWeight: 600 }}>{pref.label}</p>
                          <p className="text-[10px] text-slate-400">{pref.desc}</p>
                        </div>
                        <button
                          onClick={() => setNotifPrefs(p => ({ ...p, [pref.key]: !p[pref.key] }))}
                          className={`relative h-5 w-9 rounded-full transition-colors ${notifPrefs[pref.key] ? "bg-primary" : "bg-slate-200"}`}>
                          <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${notifPrefs[pref.key] ? "translate-x-4" : "translate-x-0.5"}`} />
                        </button>
                      </div>
                    ))}
                  </div>
                  <Button size="sm" onClick={saveNotifPrefs} disabled={savingPrefs}
                    variant="outline" className="mt-3 h-8 rounded-lg text-xs border-slate-200" style={{ fontWeight: 600 }}>
                    {savingPrefs ? "Saving..." : "Save Preferences"}
                  </Button>
                </div>
              </div>
            </div>

            {/* Privacy */}
            <div className="card p-5">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <Shield className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>{t("settings.privacy")}</p>
                  <ul className="mt-2 space-y-1.5 text-xs text-slate-500">
                    {["No real name required — fully anonymous", "Data stored encrypted in MongoDB Atlas", "Never sold to third parties", "DPDP Act 2023 compliant", "Delete everything at any time"].map(i => (
                      <li key={i} className="flex items-center gap-1.5">
                        <span className="h-1 w-1 rounded-full bg-emerald-400 shrink-0" />{i}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            {/* Consent Dashboard — Feature 7 (PDF) */}
            <div className="card p-5">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                  <Shield className="h-4 w-4" />
                </div>
                <div className="flex-1">
                  <p className="text-sm text-slate-900 mb-1" style={{ fontWeight: 700 }}>Data & Consent Controls</p>
                  <p className="text-xs text-slate-500 mb-4">Control exactly what MindGuard can do with your data. All changes are logged per DPDP Act 2023.</p>
                  <div className="space-y-3">
                    {[
                      { key: "aiAnalysisEnabled" as const, label: "AI Emotional Analysis", desc: "Allow AI to analyze your chat messages for emotional insights and crisis detection" },
                      { key: "transcriptEnabled" as const, label: "Session Transcripts", desc: "Allow session transcripts to be saved for SOAP notes and summaries" },
                      { key: "whatsappEnabled" as const, label: "WhatsApp Notifications", desc: "Receive booking reminders and session summaries via WhatsApp" },
                      { key: "reportSharingEnabled" as const, label: "Report Sharing with Doctor", desc: "Allow your AI session summaries to be shared with your assigned therapist" },
                      { key: "trustedContactEnabled" as const, label: "Trusted Contact Alerts", desc: "Allow MindGuard to alert your emergency contact if you are in crisis" },
                    ].map(item => (
                      <div key={item.key} className="flex items-start justify-between gap-3">
                        <div className="flex-1">
                          <p className="text-xs text-slate-700" style={{ fontWeight: 600 }}>{item.label}</p>
                          <p className="text-[10px] text-slate-400 leading-relaxed">{item.desc}</p>
                        </div>
                        <button
                          onClick={() => setConsent(c => ({ ...c, [item.key]: !c[item.key] }))}
                          className={`relative mt-0.5 h-5 w-9 shrink-0 rounded-full transition-colors ${consent[item.key] ? "bg-primary" : "bg-slate-200"}`}
                          aria-label={`Toggle ${item.label}`}>
                          <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${consent[item.key] ? "translate-x-4" : "translate-x-0.5"}`} />
                        </button>
                      </div>
                    ))}
                  </div>
                  <Button size="sm" onClick={saveConsent} disabled={savingConsent}
                    variant="outline" className="mt-4 h-8 rounded-lg text-xs border-slate-200" style={{ fontWeight: 600 }}>
                    {savingConsent ? "Saving..." : "Save Consent Settings"}
                  </Button>
                </div>
              </div>
            </div>

            {/* Export */}
            <div className="card p-5">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                  <Download className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>{t("settings.export")}</p>
                  <p className="mt-0.5 text-xs text-slate-500">Download all your data as JSON. Your right under DPDP Act 2023.</p>
                  <Button onClick={handleExport} disabled={exporting} variant="outline" size="sm" className="mt-3 h-8 rounded-lg text-xs border-slate-200" style={{ fontWeight: 600 }}>
                    <Download className="mr-1.5 h-3.5 w-3.5" />
                    {exporting ? "Preparing..." : "Download My Data"}
                  </Button>
                </div>
              </div>
            </div>

            {/* Delete */}
            <div className="rounded-xl border border-red-200 bg-red-50/50 p-5">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-100 text-red-600">
                  <Trash2 className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm text-red-900" style={{ fontWeight: 700 }}>{t("settings.delete")}</p>
                  <p className="mt-0.5 text-xs text-red-600">Permanently delete your account and all data. Cannot be undone.</p>
                  <Button onClick={handleDelete} disabled={deleting} variant="destructive" size="sm" className="mt-3 h-8 rounded-lg text-xs" style={{ fontWeight: 700 }}>
                    {deleting ? "Deleting..." : "Delete My Account"}
                  </Button>
                </div>
              </div>
            </div>

            {msg && (
              <div className={`rounded-lg border px-4 py-3 text-xs ${msg.includes("success") || msg.includes("downloaded") ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-red-200 bg-red-50 text-red-700"}`} style={{ fontWeight: 500 }}>
                {msg}
              </div>
            )}
          </div>
        </PageContainer>
      </main>
    </AuthGuard>
  );
}
