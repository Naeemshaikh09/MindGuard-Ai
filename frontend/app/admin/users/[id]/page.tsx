"use client";
// User Admin Profile Detail
// Spec: admin-console/requirements.md — Requirement 4.2–4.10
// NEVER shows: raw journals, chat content, mood logs, assessment responses, emergency contact phone
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import api from "@/lib/api";
import { toast } from "@/lib/toast";
import { ArrowLeft, ShieldAlert, Mail, Phone, ToggleLeft, ToggleRight } from "lucide-react";
import StatusPill from "../../components/StatusPill";
import SkeletonPanel from "../../components/SkeletonPanel";
import ErrorPanel from "../../components/ErrorPanel";
import ConfirmDialog from "../../components/ConfirmDialog";
import RoleGuard from "../../components/RoleGuard";

type AdminUserProfile = {
  _id: string;
  displayName: string;
  avatar?: string;
  email?: string;
  phone?: string;
  role: string;
  ageGroup?: string;
  gender?: string;
  createdAt: string;
  lastActiveAt?: string;
  authMethod?: string;
  emailVerified?: boolean;
  phoneVerified?: boolean;
  currentRiskLevel: string;
  wellnessScore: number;
  streakDays?: number;
  lastCheckIn?: string;
  onboardingComplete?: boolean;
  featureFlags?: { voiceAssistant: boolean; teleconsultation: boolean; corporateDashboard: boolean };
  isSuspended?: boolean;
};

type BookingSummary = {
  totalBookings: number;
  completedSessions: number;
  cancelledSessions: number;
  noShows: number;
};

type AdminNote = {
  _id: string;
  noteContent: string;
  authorDisplayName: string;
  createdAt: string;
};

export default function UserAdminProfilePage() {
  const { id } = useParams<{ id: string }>();
  const [user, setUser] = useState<AdminUserProfile | null>(null);
  const [bookingSummary, setBookingSummary] = useState<BookingSummary | null>(null);
  const [notes, setNotes] = useState<AdminNote[]>([]);
  const [newNote, setNewNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [dialog, setDialog] = useState<"suspend" | "unsuspend" | null>(null);
  const [savingNote, setSavingNote] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [profileRes, notesRes] = await Promise.all([
        api.get(`/admin/users/${id}`),
        api.get(`/admin/users/${id}/notes`).catch(() => ({ data: { data: { notes: [] } } })),
      ]);
      setUser(profileRes.data.data.user);
      setBookingSummary(profileRes.data.data.bookingSummary);
      setNotes(notesRes.data.data.notes || []);
      setError("");
    } catch (e: any) {
      setError(e?.response?.data?.message || "Failed to load user profile");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { if (id) load(); }, [id]);

  const handleSuspend = async (reason: string) => {
    await api.post(`/admin/users/${id}/suspend`, { reason });
    toast.success("User suspended.");
    setDialog(null);
    load();
  };

  const handleUnsuspend = async (_reason: string) => {
    await api.post(`/admin/users/${id}/unsuspend`);
    toast.success("User unsuspended.");
    setDialog(null);
    load();
  };

  const handleVerifyEmail = async () => {
    try { await api.post(`/admin/users/${id}/verify-email`); toast.success("Email verified."); load(); }
    catch { toast.error("Failed."); }
  };

  const handleVerifyPhone = async () => {
    try { await api.post(`/admin/users/${id}/verify-phone`); toast.success("Phone verified."); load(); }
    catch { toast.error("Failed."); }
  };

  const handleResetPassword = async () => {
    try { await api.post(`/admin/users/${id}/reset-password`); toast.success("Password reset email sent."); }
    catch { toast.error("Failed."); }
  };

  const handleAddNote = async () => {
    if (!newNote.trim()) return;
    setSavingNote(true);
    try {
      await api.post(`/admin/users/${id}/notes`, { noteContent: newNote });
      setNewNote("");
      const res = await api.get(`/admin/users/${id}/notes`);
      setNotes(res.data.data.notes || []);
      toast.success("Note added.");
    } catch { toast.error("Failed to add note."); }
    finally { setSavingNote(false); }
  };

  const handleToggleFlag = async (flag: string, value: boolean) => {
    try {
      await api.put(`/admin/users/${id}/feature-flags`, { [flag]: value });
      toast.success("Feature flag updated.");
      load();
    } catch { toast.error("Failed."); }
  };

  if (loading) return <SkeletonPanel rows={6} />;
  if (error) return <ErrorPanel message={error} onRetry={load} />;
  if (!user) return null;

  const RISK_COLORS: Record<string, string> = {
    critical: "text-red-700", high: "text-orange-700", moderate: "text-amber-700", low: "text-emerald-700",
  };

  return (
    <div className="space-y-5 max-w-3xl" data-testid="admin-user-profile">
      {dialog === "suspend" && (
        <ConfirmDialog
          title="Suspend User Account"
          description={`Suspending ${user.displayName} will invalidate all their active sessions.`}
          onConfirm={handleSuspend}
          onCancel={() => setDialog(null)}
          confirmLabel="Suspend"
          destructive
        />
      )}
      {dialog === "unsuspend" && (
        <ConfirmDialog
          title="Unsuspend User Account"
          description={`This will restore access for ${user.displayName}.`}
          requireReason={false}
          onConfirm={handleUnsuspend}
          onCancel={() => setDialog(null)}
          confirmLabel="Unsuspend"
          destructive={false}
        />
      )}

      <div className="flex items-center gap-3">
        <a href="/admin/users" className="text-slate-400 hover:text-slate-600">
          <ArrowLeft className="h-4 w-4" />
        </a>
        <h1 className="text-lg text-slate-900" style={{ fontWeight: 800 }}>User Profile</h1>
      </div>

      {/* Profile card */}
      <div className="rounded-2xl border border-slate-100 bg-white p-5 space-y-4">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-2xl">
            {user.avatar && !user.avatar.startsWith("http") ? user.avatar : "🦋"}
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <p className="text-base text-slate-900" style={{ fontWeight: 800 }}>{user.displayName}</p>
              <StatusPill status={user.role} />
              {user.isSuspended && <StatusPill status="suspended" />}
            </div>
            <div className="flex flex-wrap gap-3 text-xs text-slate-500 mt-1">
              {user.email && <span>{user.email} {user.emailVerified ? "✅" : "❌"}</span>}
              {user.phone && <span>{user.phone} {user.phoneVerified ? "✅" : "❌"}</span>}
              <span className="capitalize">{user.authMethod || "email"}</span>
              <span>Joined {new Date(user.createdAt).toLocaleDateString("en-IN")}</span>
            </div>
          </div>
        </div>

        {/* Aggregate wellness indicators — spec 4.4 */}
        <div className="grid gap-3 sm:grid-cols-4">
          <div className="rounded-xl bg-slate-50 p-3 text-center">
            <p className={`text-lg ${RISK_COLORS[user.currentRiskLevel] || "text-slate-700"}`} style={{ fontWeight: 900 }}>{user.currentRiskLevel || "low"}</p>
            <p className="text-[10px] text-slate-400" style={{ fontWeight: 600 }}>Risk Level</p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3 text-center">
            <p className="text-lg text-slate-900" style={{ fontWeight: 900 }}>{user.wellnessScore || 50}</p>
            <p className="text-[10px] text-slate-400" style={{ fontWeight: 600 }}>Wellness Score</p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3 text-center">
            <p className="text-lg text-slate-900" style={{ fontWeight: 900 }}>{user.streakDays || 0}</p>
            <p className="text-[10px] text-slate-400" style={{ fontWeight: 600 }}>Streak Days</p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3 text-center">
            <p className="text-xs text-slate-700" style={{ fontWeight: 700 }}>
              {user.lastCheckIn ? new Date(user.lastCheckIn).toLocaleDateString("en-IN") : "—"}
            </p>
            <p className="text-[10px] text-slate-400" style={{ fontWeight: 600 }}>Last Check-in</p>
          </div>
        </div>

        {/* Booking summary — spec 4.8 */}
        {bookingSummary && (
          <div>
            <p className="text-xs text-slate-700 mb-2" style={{ fontWeight: 700 }}>Booking History</p>
            <div className="flex flex-wrap gap-3">
              {[
                { label: "Total", value: bookingSummary.totalBookings },
                { label: "Completed", value: bookingSummary.completedSessions },
                { label: "Cancelled", value: bookingSummary.cancelledSessions },
                { label: "No-Shows", value: bookingSummary.noShows },
              ].map(s => (
                <div key={s.label} className="rounded-xl border border-slate-100 px-4 py-2 text-center">
                  <p className="text-base text-slate-900" style={{ fontWeight: 900 }}>{s.value}</p>
                  <p className="text-[10px] text-slate-400" style={{ fontWeight: 600 }}>{s.label}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Support actions — spec 4.5 */}
        <div>
          <p className="text-xs text-slate-700 mb-2" style={{ fontWeight: 700 }}>Support Actions</p>
          <div className="flex flex-wrap gap-2">
            <button onClick={handleResetPassword} className="flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-600 hover:bg-slate-50" style={{ fontWeight: 600 }}>
              <Mail className="h-3.5 w-3.5" /> Reset Password
            </button>
            {!user.emailVerified && (
              <button onClick={handleVerifyEmail} className="flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-600 hover:bg-slate-50" style={{ fontWeight: 600 }}>
                <Mail className="h-3.5 w-3.5" /> Verify Email
              </button>
            )}
            {!user.phoneVerified && user.phone && (
              <button onClick={handleVerifyPhone} className="flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-600 hover:bg-slate-50" style={{ fontWeight: 600 }}>
                <Phone className="h-3.5 w-3.5" /> Verify Phone
              </button>
            )}
            {!user.isSuspended ? (
              <button onClick={() => setDialog("suspend")} className="flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 hover:bg-red-100" style={{ fontWeight: 600 }}>
                <ShieldAlert className="h-3.5 w-3.5" /> Suspend Account
              </button>
            ) : (
              <button onClick={() => setDialog("unsuspend")} className="flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700 hover:bg-emerald-100" style={{ fontWeight: 600 }}>
                Unsuspend Account
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Feature flags — spec 4.10, super_admin only */}
      <RoleGuard requiredRoles={["super_admin"]}>
        <div className="rounded-2xl border border-slate-100 bg-white p-5" data-testid="feature-flags-panel">
          <p className="text-sm text-slate-900 mb-3" style={{ fontWeight: 700 }}>Feature Flags</p>
          <div className="space-y-2">
            {[
              { key: "voiceAssistant", label: "Voice Assistant" },
              { key: "teleconsultation", label: "Teleconsultation" },
              { key: "corporateDashboard", label: "Corporate Dashboard" },
            ].map(({ key, label }) => {
              const enabled = user.featureFlags?.[key as keyof typeof user.featureFlags] ?? false;
              return (
                <div key={key} className="flex items-center justify-between">
                  <span className="text-xs text-slate-700" style={{ fontWeight: 600 }}>{label}</span>
                  <button onClick={() => handleToggleFlag(key, !enabled)} className="text-slate-400 hover:text-violet-600 transition-colors" data-testid={`flag-${key}`}>
                    {enabled ? <ToggleRight className="h-5 w-5 text-violet-600" /> : <ToggleLeft className="h-5 w-5" />}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </RoleGuard>

      {/* Trust & safety notes — spec 4.7, support_admin + super_admin only */}
      <RoleGuard requiredRoles={["support_admin", "super_admin"]}>
        <div className="rounded-2xl border border-slate-100 bg-white p-5" data-testid="admin-notes-panel">
          <p className="text-sm text-slate-900 mb-3" style={{ fontWeight: 700 }}>Trust & Safety Notes</p>
          <div className="space-y-2 mb-3">
            {notes.length === 0 ? (
              <p className="text-xs text-slate-400">No notes yet.</p>
            ) : notes.map(n => (
              <div key={n._id} className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] text-slate-600" style={{ fontWeight: 700 }}>{n.authorDisplayName}</span>
                  <span className="text-[10px] text-slate-400">{new Date(n.createdAt).toLocaleDateString("en-IN")}</span>
                </div>
                <p className="text-xs text-slate-600">{n.noteContent}</p>
              </div>
            ))}
          </div>
          <div className="flex gap-2">
            <textarea
              value={newNote}
              onChange={e => setNewNote(e.target.value)}
              rows={2}
              placeholder="Add an internal note..."
              className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-violet-400 resize-none"
              data-testid="admin-note-input"
            />
            <button
              onClick={handleAddNote}
              disabled={savingNote || !newNote.trim()}
              className="rounded-xl bg-violet-600 px-4 py-2 text-xs text-white hover:bg-violet-700 disabled:opacity-50 self-end"
              style={{ fontWeight: 700 }}
              data-testid="admin-note-submit"
            >
              {savingNote ? "..." : "Add"}
            </button>
          </div>
        </div>
      </RoleGuard>
    </div>
  );
}
