"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/layout/Navbar";
import PageContainer from "@/components/layout/PageContainer";
import AuthGuard from "@/components/auth/AuthGuard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import api from "@/lib/api";
import { getToken, clearStorage, getStoredUser } from "@/lib/storage";
import { useMoodReminder } from "@/components/MoodReminder";
import TwoFactorSetup from "@/components/settings/TwoFactorSetup";
import Link from "next/link";
import {
  User, Shield, Bell, Download, Trash2, Mail, Phone,
  Zap, TrendingUp, CheckCircle2, Lock, ChevronRight, LogOut
} from "lucide-react";
import { toast } from "@/lib/toast";

type Sub = { plan: string; status: string; endDate?: string };
type Tab = "profile" | "privacy" | "notifications" | "security" | "data";

const PLAN_COLOR: Record<string, string> = {
  free: "bg-slate-100 text-slate-600 border-slate-200",
  plus: "bg-violet-50 text-violet-700 border-violet-200",
  care: "bg-sky-50 text-sky-700 border-sky-200",
};

const MALE_AVATARS_PROFILE = [
  { id: "m1", emoji: "🦉", src: "https://api.dicebear.com/7.x/avataaars/svg?seed=Felix&backgroundColor=b6e3f4" },
  { id: "m2", emoji: "🦊", src: "https://api.dicebear.com/7.x/avataaars/svg?seed=Aneka&backgroundColor=c0aede" },
  { id: "m3", emoji: "🐻", src: "https://api.dicebear.com/7.x/avataaars/svg?seed=Milo&backgroundColor=d1d4f9" },
  { id: "m4", emoji: "🦁", src: "https://api.dicebear.com/7.x/avataaars/svg?seed=Jasper&backgroundColor=ffd5dc" },
  { id: "m5", emoji: "🐨", src: "https://api.dicebear.com/7.x/avataaars/svg?seed=Oliver&backgroundColor=c1f0c8" },
  { id: "m6", emoji: "🐧", src: "https://api.dicebear.com/7.x/avataaars/svg?seed=Liam&backgroundColor=ffeaa7" },
];
const FEMALE_AVATARS_PROFILE = [
  { id: "f1", emoji: "🐱", src: "https://api.dicebear.com/7.x/avataaars/svg?seed=Zoe&backgroundColor=b6e3f4" },
  { id: "f2", emoji: "🐰", src: "https://api.dicebear.com/7.x/avataaars/svg?seed=Lily&backgroundColor=c0aede" },
  { id: "f3", emoji: "🐼", src: "https://api.dicebear.com/7.x/avataaars/svg?seed=Mia&backgroundColor=d1d4f9" },
  { id: "f4", emoji: "🐬", src: "https://api.dicebear.com/7.x/avataaars/svg?seed=Emma&backgroundColor=ffd5dc" },
  { id: "f5", emoji: "🐢", src: "https://api.dicebear.com/7.x/avataaars/svg?seed=Ava&backgroundColor=c1f0c8" },
  { id: "f6", emoji: "🦌", src: "https://api.dicebear.com/7.x/avataaars/svg?seed=Sophia&backgroundColor=ffeaa7" },
];
const NEUTRAL_AVATARS_PROFILE = [
  { id: "n1", emoji: "🦋", src: "https://api.dicebear.com/7.x/adventurer/svg?seed=Aneka&backgroundColor=b6e3f4" },
  { id: "n2", emoji: "🌟", src: "https://api.dicebear.com/7.x/adventurer/svg?seed=Felix&backgroundColor=c0aede" },
  { id: "n3", emoji: "🌈", src: "https://api.dicebear.com/7.x/adventurer/svg?seed=Milo&backgroundColor=d1d4f9" },
  { id: "n4", emoji: "🎭", src: "https://api.dicebear.com/7.x/adventurer/svg?seed=Zoe&backgroundColor=ffd5dc" },
  { id: "n5", emoji: "🌻", src: "https://api.dicebear.com/7.x/adventurer/svg?seed=Lily&backgroundColor=c1f0c8" },
  { id: "n6", emoji: "🌙", src: "https://api.dicebear.com/7.x/adventurer/svg?seed=Emma&backgroundColor=ffeaa7" },
];

const TABS: { id: Tab; label: string; icon: React.ReactNode }[] = [
  { id: "profile",       label: "Profile",           icon: <User className="h-4 w-4" /> },
  { id: "privacy",       label: "Privacy & Consent", icon: <Shield className="h-4 w-4" /> },
  { id: "notifications", label: "Notifications",     icon: <Bell className="h-4 w-4" /> },
  { id: "security",      label: "Security",          icon: <Lock className="h-4 w-4" /> },
  { id: "data",          label: "Data & Account",    icon: <Download className="h-4 w-4" /> },
];

// ─── Account Activity Card ────────────────────────────────────────────────────
function AccountActivityCard() {
  const [logs, setLogs] = useState<any[]>([]);
  const [lastLogin, setLastLogin] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/auth/activity").then(r => setLogs(r.data.data?.logs || [])).catch(() => {}).finally(() => setLoading(false));
    // v2 arch: fetch lastLoginAt/Device/IP from /auth/me
    api.get("/auth/me").then(r => {
      const u = r.data.data?.user;
      if (u?.lastLoginAt) setLastLogin({ at: u.lastLoginAt, ip: u.lastLoginIP, device: u.lastLoginDevice });
    }).catch(() => {});
  }, []);

  const ACTION_ICON: Record<string, string> = {
    login: "🔑", logout: "🚪", password_change: "🔒", profile_update: "✏️",
    "2fa_enabled": "🛡️", "2fa_disabled": "⚠️", export_data: "📦",
  };

  return (
    <div className="card p-5">
      <p className="mb-1 text-sm text-slate-900" style={{ fontWeight: 700 }}>Account Activity</p>
      <p className="text-xs text-slate-500 mb-3">Recent actions on your account.</p>
      {/* v2 arch: last login details */}
      {lastLogin && (
        <div className="mb-3 rounded-xl bg-slate-50 border border-slate-100 px-3 py-2.5">
          <p className="text-[10px] text-slate-500 uppercase tracking-wide mb-1" style={{ fontWeight: 600 }}>Last Login</p>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-slate-600">
            <span>🕐 {new Date(lastLogin.at).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}</span>
            {lastLogin.ip && <span>🌐 {lastLogin.ip}</span>}
            {lastLogin.device && <span className="truncate max-w-[200px]">💻 {lastLogin.device.slice(0, 60)}</span>}
          </div>
        </div>
      )}
      {loading ? (
        <div className="space-y-2">{[1,2,3].map(i => <div key={i} className="h-8 skeleton rounded-lg" />)}</div>
      ) : logs.length === 0 ? (
        <p className="text-xs text-slate-400 text-center py-4">No recent activity recorded.</p>
      ) : (
        <div className="space-y-1.5">
          {logs.slice(0, 8).map((log, i) => (
            <div key={i} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2">
              <div className="flex items-center gap-2">
                <span className="text-sm">{ACTION_ICON[log.action] || "📋"}</span>
                <span className="text-xs text-slate-700 capitalize" style={{ fontWeight: 500 }}>
                  {log.action?.replace(/_/g, " ")}
                </span>
              </div>
              <span className="text-[10px] text-slate-400">
                {log.createdAt ? new Date(log.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "—"}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function ProfilePage() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("profile");
  const [user, setUser] = useState<any>(null);
  const [sub, setSub] = useState<Sub | null>(null);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState("");

  // Profile state
  const [displayName, setDisplayName] = useState("");
  const [avatar, setAvatar] = useState("🦋");
  const [avatarGender, setAvatarGender] = useState<"male" | "female" | "neutral">("neutral");
  const [customAvatarFile, setCustomAvatarFile] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [emailVerified, setEmailVerified] = useState(false);
  const [verifyOtp, setVerifyOtp] = useState("");
  const [showOtpInput, setShowOtpInput] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [emergencyContact, setEmergencyContact] = useState({ name: "", phone: "" });

  // Privacy/consent state
  const [consent, setConsent] = useState({
    aiAnalysisEnabled: true, transcriptEnabled: true,
    whatsappEnabled: false, reportSharingEnabled: false, trustedContactEnabled: false,
  });
  const [savingConsent, setSavingConsent] = useState(false);

  // Notifications state
  const [notifPrefs, setNotifPrefs] = useState({ notifications: true, weeklyReport: true });
  const [savingPrefs, setSavingPrefs] = useState(false);
  const { permission, reminderTime, setReminderTime, enable, disable, test } = useMoodReminder();

  // Security state
  const [twoFAEnabled, setTwoFAEnabled] = useState(false);
  const [twoFARequired, setTwoFARequired] = useState(false);

  // Data state
  const [exporting, setExporting] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(""), 4000);
    return () => clearTimeout(t);
  }, [msg]);

  useEffect(() => {
    const load = async () => {
      try {
        const [meRes, subRes] = await Promise.allSettled([
          api.get("/auth/me"),
          api.get("/subscription/my"),
        ]);
        if (meRes.status === "fulfilled") {
          const u = meRes.value.data.data.user;
          setUser(u);
          setDisplayName(u.displayName || "");
          setAvatar(u.avatar || "🦋");
          setEmail(u.email || "");
          if (u.phone) setPhone(u.phone);
          setEmailVerified(u.emailVerified || false);
          if (u.settings) setNotifPrefs({ notifications: u.settings.notifications ?? true, weeklyReport: u.settings.weeklyReport ?? true });
          if (u.emergencyContact) setEmergencyContact({ name: u.emergencyContact.name || "", phone: u.emergencyContact.phone || "" });
        }
        if (subRes.status === "fulfilled") setSub(subRes.value.data.data.subscription);
        api.get("/2fa/status").then(r => { setTwoFAEnabled(r.data.data.enabled); setTwoFARequired(r.data.data.required); }).catch(() => {});
        api.get("/auth/privacy").then(r => { if (r.data.data.privacy) setConsent(r.data.data.privacy); }).catch(() => {});
      } catch { /* silent */ }
      finally { setLoading(false); }
    };
    load();
  }, []);

  const saveProfile = async () => {
    setSavingProfile(true);
    try {
      // If avatar is a local data: URI (from FileReader), upload it first to get a real URL
      let avatarToSave = avatar;
      if (avatar && avatar.startsWith("data:")) {
        try {
          const blob = await fetch(avatar).then(r => r.blob());
          const fd = new FormData();
          fd.append("photo", blob, "avatar.jpg");
          const uploadRes = await api.post("/upload/profile-photo", fd, { headers: { "Content-Type": "multipart/form-data" } });
          avatarToSave = uploadRes.data.data.url || avatar;
        } catch {
          // Upload failed — fall back to not saving the avatar change
          avatarToSave = user?.avatar || "🦋";
        }
      }
      await api.put("/auth/profile", { displayName: displayName.trim(), avatar: avatarToSave, emergencyContact, phone: phone.trim() || undefined });
      toast.success("Profile updated.");
      setMsg("Profile saved.");
    } catch { toast.error("Failed to save profile."); }
    finally { setSavingProfile(false); }
  };

  const requestEmailVerify = async () => {
    setSavingProfile(true);
    try {
      const res = await api.post("/auth/verify-email/request", { email: email.trim() });
      setShowOtpInput(true);
      setMsg(res.data.devOTP ? `Dev OTP: ${res.data.devOTP}` : "OTP sent to your email.");
    } catch { setMsg("Failed to send OTP."); }
    finally { setSavingProfile(false); }
  };

  const confirmEmailOtp = async () => {
    setSavingProfile(true);
    try {
      await api.post("/auth/verify-email/confirm", { email: email.trim(), otp: verifyOtp });
      setEmailVerified(true); setShowOtpInput(false); setVerifyOtp("");
      toast.success("Email verified!");
    } catch (e: any) { setMsg(e?.response?.data?.message || "Invalid OTP."); }
    finally { setSavingProfile(false); }
  };

  const saveConsent = async () => {
    setSavingConsent(true);
    try { await api.put("/auth/privacy", consent); toast.success("Privacy settings saved."); }
    catch { toast.error("Failed to save."); }
    finally { setSavingConsent(false); }
  };

  const saveNotifPrefs = async () => {
    setSavingPrefs(true);
    try { await api.put("/auth/profile", { settings: notifPrefs }); toast.success("Preferences saved."); }
    catch { toast.error("Failed to save."); }
    finally { setSavingPrefs(false); }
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
      const a = document.createElement("a"); a.href = url; a.download = `mindguard-data-${Date.now()}.json`; a.click();
      URL.revokeObjectURL(url);
      toast.success("Data downloaded.");
    } catch { toast.error("Export failed."); }
    finally { setExporting(false); }
  };

  const handleDelete = async () => {
    if (!confirm("Delete your account and ALL data permanently? This cannot be undone.")) return;
    setDeleting(true);
    try { await api.delete("/auth/account"); clearStorage(); router.push("/"); }
    catch { toast.error("Failed to delete account."); setDeleting(false); }
  };

  const handleLogout = () => { clearStorage(); router.push("/"); };

  if (loading) return (
    <AuthGuard>
      <main className="min-h-screen bg-slate-50/50"><Navbar />
        <PageContainer><div className="py-8 space-y-3">{[1,2,3].map(i => <div key={i} className="card h-20 skeleton" />)}</div></PageContainer>
      </main>
    </AuthGuard>
  );

  return (
    <AuthGuard>
      <main className="min-h-screen bg-slate-50/50 pb-20">
        <Navbar />
        <PageContainer>
          <div className="py-6">
            {/* Header */}
            <div className="mb-6 flex items-center gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary/10 overflow-hidden">
                {avatar && (avatar.startsWith("http://") || avatar.startsWith("https://") || avatar.startsWith("data:image/")) ? (
                  <img src={avatar} alt="avatar" className="h-full w-full object-cover" />
                ) : (
                  <span className="text-3xl">{avatar || "🦋"}</span>
                )}
              </div>
              <div>
                <h1 className="text-lg text-slate-900" style={{ fontWeight: 800 }}>{user?.displayName || "My Profile"}</h1>
                <div className="flex items-center gap-2 mt-0.5">
                  {sub && (
                    <span className={`rounded-full border px-2 py-0.5 text-[10px] capitalize ${PLAN_COLOR[sub.plan] || PLAN_COLOR.free}`} style={{ fontWeight: 700 }}>
                      {sub.plan} plan
                    </span>
                  )}
                  {emailVerified && (
                    <span className="flex items-center gap-1 text-[10px] text-emerald-600" style={{ fontWeight: 600 }}>
                      <CheckCircle2 className="h-3 w-3" /> Verified
                    </span>
                  )}
                </div>
              </div>
              <button onClick={handleLogout} className="ml-auto flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs text-slate-500 hover:text-red-600 hover:border-red-200 hover:bg-red-50 transition-all" style={{ fontWeight: 600 }}>
                <LogOut className="h-3.5 w-3.5" /> Sign out
              </button>
            </div>

            <div className="grid gap-5 lg:grid-cols-[220px_1fr]">
              {/* Sidebar tabs */}
              <div className="space-y-1">
                {TABS.map(t => (
                  <button key={t.id} onClick={() => setTab(t.id)}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-all ${tab === t.id ? "bg-primary text-white" : "text-slate-600 hover:bg-slate-100"}`}
                    style={{ fontWeight: tab === t.id ? 700 : 500 }}>
                    {t.icon} {t.label}
                    {tab !== t.id && <ChevronRight className="ml-auto h-3.5 w-3.5 text-slate-300" />}
                  </button>
                ))}
                <div className="pt-2 border-t border-slate-100">
                  <Link href="/upgrade">
                    <button className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-violet-600 hover:bg-violet-50 transition-all" style={{ fontWeight: 600 }}>
                      <Zap className="h-4 w-4" /> Upgrade Plan
                    </button>
                  </Link>
                  <Link href="/progress">
                    <button className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-600 hover:bg-slate-100 transition-all" style={{ fontWeight: 500 }}>
                      <TrendingUp className="h-4 w-4" /> My Progress
                    </button>
                  </Link>
                </div>
              </div>

              {/* Tab content */}
              <div className="space-y-4">
                {msg && (
                  <div className={`rounded-xl border px-4 py-3 text-xs ${msg.includes("Dev") || msg.includes("saved") || msg.includes("verified") ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-amber-200 bg-amber-50 text-amber-700"}`} style={{ fontWeight: 500 }}>
                    {msg}
                  </div>
                )}

                {/* PROFILE TAB */}
                {tab === "profile" && (
                  <div className="space-y-4">
                    {/* Avatar */}
                    <div className="card p-5">
                      <p className="mb-3 text-sm text-slate-900" style={{ fontWeight: 700 }}>Your Avatar</p>

                      {/* Current avatar preview */}
                      <div className="flex items-center gap-3 mb-4">
                        <div className="h-16 w-16 rounded-2xl overflow-hidden bg-slate-100 border-2 border-primary/20">
                          {avatar && (avatar.startsWith("http://") || avatar.startsWith("https://") || avatar.startsWith("data:image/")) ? (
                            <img src={avatar} alt="avatar" className="h-full w-full object-cover" />
                          ) : (
                            <div className="h-full w-full flex items-center justify-center text-3xl">{avatar || "🦋"}</div>
                          )}
                        </div>
                        <div>
                          <p className="text-xs text-slate-700 mb-1" style={{ fontWeight: 600 }}>Current avatar</p>
                          <label className="flex items-center gap-1.5 cursor-pointer rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 transition-colors" style={{ fontWeight: 600 }}>
                            <input type="file" accept="image/*" className="hidden"
                              onChange={e => {
                                const file = e.target.files?.[0];
                                if (!file) return;
                                if (file.size > 3 * 1024 * 1024) return;
                                const reader = new FileReader();
                                reader.onload = ev => { const url = ev.target?.result as string; setAvatar(url); setCustomAvatarFile(url); };
                                reader.readAsDataURL(file);
                              }} />
                            📷 Upload Photo
                          </label>
                        </div>
                      </div>

                      {/* Gender filter */}
                      <div className="flex gap-2 mb-3">
                        {(["male", "female", "neutral"] as const).map(g => (
                          <button key={g} type="button" onClick={() => setAvatarGender(g)}
                            className={`flex-1 rounded-xl border py-1.5 text-xs capitalize transition-all ${
                              avatarGender === g ? "border-primary bg-primary/5 text-primary" : "border-slate-200 text-slate-500 hover:border-slate-300"
                            }`} style={{ fontWeight: avatarGender === g ? 700 : 500 }}>
                            {g === "male" ? "👨 Male" : g === "female" ? "👩 Female" : "🧑 Neutral"}
                          </button>
                        ))}
                      </div>

                      {/* Avatar grid */}
                      <div className="grid grid-cols-6 gap-2">
                        {(avatarGender === "male" ? MALE_AVATARS_PROFILE : avatarGender === "female" ? FEMALE_AVATARS_PROFILE : NEUTRAL_AVATARS_PROFILE).map(a => (
                          <button key={a.id} type="button" onClick={() => { setAvatar(a.emoji); setCustomAvatarFile(null); }}
                            className={`rounded-xl overflow-hidden border-2 transition-all ${
                              avatar === a.emoji ? "border-primary scale-105 shadow-sm" : "border-slate-200 hover:border-slate-300"
                            }`}>
                            <img src={a.src} alt="" className="h-12 w-full" loading="lazy" />
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Display name */}
                    <div className="card p-5">
                      <p className="mb-3 text-sm text-slate-900" style={{ fontWeight: 700 }}>Display Name</p>
                      <p className="text-xs text-slate-500 mb-3">This is your anonymous identity on MindGuard. No real name needed.</p>
                      <Input value={displayName} onChange={e => setDisplayName(e.target.value)}
                        placeholder="your_anonymous_name" className="h-10 rounded-xl border-slate-200 bg-slate-50 text-sm mb-3" />
                    </div>

                    {/* Email */}
                    <div className="card p-5">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>Email Address</p>
                        {emailVerified && <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] text-emerald-700" style={{ fontWeight: 600 }}>✓ Verified</span>}
                      </div>
                      <p className="text-xs text-slate-500 mb-3">For booking confirmations, session summaries, and weekly reports.</p>
                      <Input type="email" value={email} onChange={e => { setEmail(e.target.value); setEmailVerified(false); setShowOtpInput(false); }}
                        placeholder="you@example.com" className="h-10 rounded-xl border-slate-200 bg-slate-50 text-sm mb-2" />
                      {showOtpInput ? (
                        <div className="flex gap-2">
                          <Input value={verifyOtp} onChange={e => setVerifyOtp(e.target.value)} placeholder="Enter OTP" maxLength={6}
                            className="h-9 rounded-xl border-slate-200 bg-slate-50 text-sm flex-1" />
                          <Button size="sm" onClick={confirmEmailOtp} disabled={savingProfile || !verifyOtp}
                            className="h-9 rounded-xl text-xs gradient-brand border-0" style={{ fontWeight: 700 }}>Verify</Button>
                        </div>
                      ) : (
                        <Button size="sm" onClick={requestEmailVerify} disabled={savingProfile || !email.trim()}
                          variant="outline" className="h-8 rounded-xl text-xs border-slate-200" style={{ fontWeight: 600 }}>
                          {emailVerified ? "Update Email" : "Verify Email"}
                        </Button>
                      )}
                    </div>

                    {/* Phone */}
                    <div className="card p-5">
                      <p className="mb-1 text-sm text-slate-900" style={{ fontWeight: 700 }}>Mobile Number</p>
                      <p className="text-xs text-slate-500 mb-3">Used for OTP login and session reminders.</p>
                      <Input type="tel" value={phone} onChange={e => setPhone(e.target.value)}
                        placeholder="+91 98765 43210" className="h-10 rounded-xl border-slate-200 bg-slate-50 text-sm" />
                    </div>

                    {/* Emergency contact */}
                    <div className="card p-5">
                      <p className="mb-1 text-sm text-slate-900" style={{ fontWeight: 700 }}>Emergency Contact</p>
                      <p className="text-xs text-slate-500 mb-3">Someone we can alert if you're in crisis. Completely private.</p>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <label className="mb-1 block text-[10px] text-slate-500 uppercase tracking-wide" style={{ fontWeight: 600 }}>Name</label>
                          <Input value={emergencyContact.name} onChange={e => setEmergencyContact(c => ({ ...c, name: e.target.value }))}
                            placeholder="Contact name" className="h-9 rounded-xl border-slate-200 bg-slate-50 text-sm" />
                        </div>
                        <div>
                          <label className="mb-1 block text-[10px] text-slate-500 uppercase tracking-wide" style={{ fontWeight: 600 }}>Phone</label>
                          <Input value={emergencyContact.phone} onChange={e => setEmergencyContact(c => ({ ...c, phone: e.target.value }))}
                            placeholder="+91 XXXXX XXXXX" className="h-9 rounded-xl border-slate-200 bg-slate-50 text-sm" />
                        </div>
                      </div>
                    </div>

                    <Button onClick={saveProfile} disabled={savingProfile}
                      className="h-10 rounded-xl px-8 text-sm gradient-brand border-0 shadow-brand hover:opacity-90" style={{ fontWeight: 700 }}>
                      {savingProfile ? "Saving..." : "Save Profile"}
                    </Button>
                  </div>
                )}

                {/* PRIVACY TAB */}
                {tab === "privacy" && (
                  <div className="card p-5">
                    <p className="mb-1 text-sm text-slate-900" style={{ fontWeight: 700 }}>Data & Consent Controls</p>
                    <p className="text-xs text-slate-500 mb-5">Control exactly what MindGuard can do with your data. All changes are logged per DPDP Act 2023.</p>
                    <div className="space-y-4">
                      {[
                        { key: "aiAnalysisEnabled" as const, label: "AI Emotional Analysis", desc: "Allow AI to analyze your chat messages for emotional insights and crisis detection" },
                        { key: "transcriptEnabled" as const, label: "Session Transcripts", desc: "Allow session transcripts to be saved for SOAP notes and summaries" },
                        { key: "whatsappEnabled" as const, label: "WhatsApp Notifications", desc: "Receive booking reminders and session summaries via WhatsApp" },
                        { key: "reportSharingEnabled" as const, label: "Report Sharing with Doctor", desc: "Allow your AI session summaries to be shared with your assigned therapist" },
                        { key: "trustedContactEnabled" as const, label: "Trusted Contact Alerts", desc: "Allow MindGuard to alert your emergency contact if you are in crisis" },
                      ].map(item => (
                        <div key={item.key} className="flex items-start justify-between gap-4 rounded-xl border border-slate-100 bg-slate-50 p-4">
                          <div className="flex-1">
                            <p className="text-sm text-slate-800" style={{ fontWeight: 600 }}>{item.label}</p>
                            <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{item.desc}</p>
                          </div>
                          <button onClick={() => setConsent(c => ({ ...c, [item.key]: !c[item.key] }))}
                            className={`relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition-colors duration-200 ${consent[item.key] ? "bg-primary" : "bg-slate-300"}`}
                            aria-label={`Toggle ${item.label}`}>
                            <span className={`absolute top-[3px] left-[3px] h-[18px] w-[18px] rounded-full bg-white shadow-sm transition-transform duration-200 ${consent[item.key] ? "translate-x-5" : "translate-x-0"}`} />
                          </button>
                        </div>
                      ))}
                    </div>
                    <Button onClick={saveConsent} disabled={savingConsent}
                      className="mt-5 h-10 rounded-xl px-8 text-sm gradient-brand border-0 shadow-brand hover:opacity-90" style={{ fontWeight: 700 }}>
                      {savingConsent ? "Saving..." : "Save Privacy Settings"}
                    </Button>
                    <div className="mt-4 rounded-xl border border-slate-100 bg-white p-4">
                      <p className="text-xs text-slate-700 mb-2" style={{ fontWeight: 700 }}>Our Privacy Commitments</p>
                      <ul className="space-y-1.5">
                        {["No real name required — fully anonymous", "Data stored encrypted in MongoDB Atlas", "Never sold to third parties", "DPDP Act 2023 compliant", "Delete everything at any time"].map(i => (
                          <li key={i} className="flex items-center gap-2 text-xs text-slate-500">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shrink-0" />{i}
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* v2 arch: feature flags display */}
                    {user?.featureFlags && (
                      <div className="card p-5">
                        <p className="mb-1 text-sm text-slate-900" style={{ fontWeight: 700 }}>Beta Features</p>
                        <p className="text-xs text-slate-500 mb-3">Early access features enabled for your account.</p>
                        <div className="space-y-2">
                          {[
                            { key: "voiceAssistant", label: "Voice Assistant", desc: "Talk to AI using your voice (Hindi/English)" },
                            { key: "teleconsultation", label: "Teleconsultation", desc: "Video sessions with enhanced features" },
                            { key: "corporateDashboard", label: "Corporate Dashboard", desc: "Org-level wellness insights" },
                          ].map(f => (
                            <div key={f.key} className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 p-3">
                              <div>
                                <p className="text-xs text-slate-900" style={{ fontWeight: 600 }}>{f.label}</p>
                                <p className="text-[10px] text-slate-400">{f.desc}</p>
                              </div>
                              <span className={`rounded-full px-2 py-0.5 text-[10px] ${(user.featureFlags as any)[f.key] ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "bg-slate-100 text-slate-400"}`} style={{ fontWeight: 600 }}>
                                {(user.featureFlags as any)[f.key] ? "Enabled" : "Disabled"}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* NOTIFICATIONS TAB */}
                {tab === "notifications" && (
                  <div className="space-y-4">
                    <div className="card p-5">
                      <p className="mb-1 text-sm text-slate-900" style={{ fontWeight: 700 }}>Daily Mood Reminder</p>
                      <p className="text-xs text-slate-500 mb-4">Get a daily nudge to log your mood.</p>
                      {permission === "granted" ? (
                        <div className="flex items-center gap-2">
                          <input type="time" value={reminderTime} onChange={e => setReminderTime(e.target.value)}
                            className="h-9 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:border-primary" />
                          <Button size="sm" variant="outline" onClick={() => enable(reminderTime)} className="h-9 rounded-xl text-xs border-slate-200" style={{ fontWeight: 600 }}>Update</Button>
                          <Button size="sm" variant="ghost" onClick={test} className="h-9 rounded-xl text-xs text-slate-500" style={{ fontWeight: 500 }}>Test</Button>
                          <Button size="sm" variant="ghost" onClick={disable} className="h-9 rounded-xl text-xs text-red-500 hover:bg-red-50" style={{ fontWeight: 500 }}>Disable</Button>
                        </div>
                      ) : (
                        <Button size="sm" onClick={() => enable(reminderTime)} className="h-9 rounded-xl text-xs gradient-brand border-0" style={{ fontWeight: 700 }}>
                          Enable Reminders
                        </Button>
                      )}
                    </div>
                    <div className="card p-5">
                      <p className="mb-4 text-sm text-slate-900" style={{ fontWeight: 700 }}>Email Notifications</p>
                      <div className="space-y-4">
                        {[
                          { key: "notifications" as const, label: "AI Check-ins", desc: "Receive gentle check-in messages when inactive for 3 days" },
                          { key: "weeklyReport" as const, label: "Weekly Report", desc: "Get your weekly wellness summary every Sunday" },
                        ].map(pref => (
                          <div key={pref.key} className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 p-4">
                            <div>
                              <p className="text-sm text-slate-800" style={{ fontWeight: 600 }}>{pref.label}</p>
                              <p className="text-xs text-slate-500 mt-0.5">{pref.desc}</p>
                            </div>
                            <button onClick={() => setNotifPrefs(p => ({ ...p, [pref.key]: !p[pref.key] }))}
                              className={`relative h-6 w-11 rounded-full transition-colors duration-200 ${notifPrefs[pref.key] ? "bg-primary" : "bg-slate-300"}`}>
                              <span className={`absolute top-[3px] left-[3px] h-[18px] w-[18px] rounded-full bg-white shadow-sm transition-transform duration-200 ${notifPrefs[pref.key] ? "translate-x-5" : "translate-x-0"}`} />
                            </button>
                          </div>
                        ))}
                      </div>
                      <Button size="sm" onClick={saveNotifPrefs} disabled={savingPrefs}
                        className="mt-4 h-9 rounded-xl px-6 text-xs gradient-brand border-0 shadow-brand hover:opacity-90" style={{ fontWeight: 700 }}>
                        {savingPrefs ? "Saving..." : "Save Preferences"}
                      </Button>
                    </div>
                  </div>
                )}

                {/* SECURITY TAB */}
                {tab === "security" && (
                  <div className="space-y-4">
                    <TwoFactorSetup enabled={twoFAEnabled} required={twoFARequired} onStatusChange={setTwoFAEnabled} />
                    
                    {/* Session Management */}
                    <div className="card p-5">
                      <div className="flex items-center justify-between mb-3">
                        <div>
                          <p className="text-sm text-slate-900 mb-1" style={{ fontWeight: 700 }}>Active Sessions</p>
                          <p className="text-xs text-slate-500">Manage devices where you're logged in</p>
                        </div>
                        <Link href="/settings/sessions">
                          <Button size="sm" variant="outline" className="h-8 rounded-xl text-xs border-slate-200" style={{ fontWeight: 600 }}>
                            <Shield className="h-3 w-3 mr-1" />
                            Manage
                          </Button>
                        </Link>
                      </div>
                    </div>

                    <div className="card p-5">
                      <p className="mb-1 text-sm text-slate-900" style={{ fontWeight: 700 }}>Subscription</p>
                      {sub && (
                        <div className="flex items-center justify-between mb-3">
                          <span className={`rounded-full border px-2.5 py-0.5 text-xs capitalize ${PLAN_COLOR[sub.plan] || PLAN_COLOR.free}`} style={{ fontWeight: 700 }}>
                            {sub.plan} plan
                          </span>
                          {sub.endDate && <span className="text-xs text-slate-400">Renews {new Date(sub.endDate).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</span>}
                        </div>
                      )}
                      <Link href="/upgrade">
                        <Button size="sm" className="h-8 rounded-xl text-xs gradient-brand border-0 shadow-brand hover:opacity-90" style={{ fontWeight: 700 }}>
                          {sub?.plan === "free" ? "Upgrade Plan" : "Manage Plan"}
                        </Button>
                      </Link>
                    </div>
                    <div className="card p-5">
                      <p className="mb-1 text-sm text-slate-900" style={{ fontWeight: 700 }}>Account Security</p>
                      <p className="text-xs text-slate-500 mb-3">Your account is protected with JWT tokens and bcrypt password hashing.</p>
                      <div className="space-y-2">
                        {[
                          { label: "Password", status: "Set", color: "text-emerald-600" },
                          { label: "Email Verification", status: emailVerified ? "Verified" : "Not verified", color: emailVerified ? "text-emerald-600" : "text-amber-600" },
                          { label: "Two-Factor Auth", status: twoFAEnabled ? "Enabled" : "Disabled", color: twoFAEnabled ? "text-emerald-600" : "text-slate-400" },
                        ].map(item => (
                          <div key={item.label} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2">
                            <span className="text-xs text-slate-600" style={{ fontWeight: 500 }}>{item.label}</span>
                            <span className={`text-xs ${item.color}`} style={{ fontWeight: 600 }}>{item.status}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                    <AccountActivityCard />
                  </div>
                )}

                {/* DATA TAB */}
                {tab === "data" && (
                  <div className="space-y-4">
                    <div className="card p-5">
                      <p className="mb-1 text-sm text-slate-900" style={{ fontWeight: 700 }}>Export My Data</p>
                      <p className="text-xs text-slate-500 mb-4">Download all your data as JSON. Your right under DPDP Act 2023.</p>
                      <Button onClick={handleExport} disabled={exporting} variant="outline" size="sm" className="h-9 rounded-xl text-xs border-slate-200 gap-2" style={{ fontWeight: 600 }}>
                        <Download className="h-3.5 w-3.5" />
                        {exporting ? "Preparing..." : "Download My Data"}
                      </Button>
                    </div>
                    <div className="rounded-xl border border-red-200 bg-red-50/50 p-5">
                      <p className="mb-1 text-sm text-red-900" style={{ fontWeight: 700 }}>Delete Account</p>
                      <p className="text-xs text-red-600 mb-4">Permanently delete your account and all data. Cannot be undone.</p>
                      <Button onClick={handleDelete} disabled={deleting} variant="destructive" size="sm" className="h-9 rounded-xl text-xs" style={{ fontWeight: 700 }}>
                        {deleting ? "Deleting..." : "Delete My Account"}
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </PageContainer>
      </main>
    </AuthGuard>
  );
}
