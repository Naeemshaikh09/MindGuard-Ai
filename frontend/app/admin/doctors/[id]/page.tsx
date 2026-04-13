"use client";
// Doctor Verification Detail
// Spec: admin-console/requirements.md — Requirement 3.3–3.10
// Per-layer action controls, notes required for reject/needs_correction,
// SignedDocViewer on demand, profile completeness, verification history timeline
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import api from "@/lib/api";
import { toast } from "@/lib/toast";
import { ArrowLeft, FileText, CheckCircle2, XCircle, AlertCircle, Clock } from "lucide-react";
import StatusPill from "../../components/StatusPill";
import SLABadge from "../../components/SLABadge";
import SkeletonPanel from "../../components/SkeletonPanel";
import ErrorPanel from "../../components/ErrorPanel";
import ConfirmDialog from "../../components/ConfirmDialog";

type LayerStatus = "pending" | "verified" | "rejected" | "needs_correction";

type DoctorDetail = {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  category: string;
  degree: string;
  registrationNumber: string;
  issuingAuthority?: string;
  yearsOfExperience?: number;
  bio?: string;
  photo?: string;
  createdAt: string;
  verificationStatus: string;
  registrationExpiryDate?: string;
  identityVerification: { identityStatus: LayerStatus; identityNotes: string; aadhaarSubmitted: boolean; panSubmitted: boolean; selfieSubmitted: boolean; phoneVerified: boolean; emailVerified: boolean };
  credentialVerification: { credentialStatus: LayerStatus; credentialNotes: string; degreeVerified: boolean; registrationVerified: boolean; institutionVerified: boolean };
  platformApproval: { adminReviewed: boolean; approvedBy: string; approvalNotes: string };
  documents: { degreeCertificate: string; registrationProof: string; governmentId: string; panCard: string; selfiePhoto: string };
  verificationHistory?: { status: string; adminId?: string; timestamp: string; notes: string }[];
  availability?: unknown[];
  sessionFees?: { thirtyMin: number; fortyFiveMin: number; sixtyMin: number };
  bankDetails?: { accountName: string; accountNumber: string };
};

type VerificationEvent = {
  _id: string;
  layer: string;
  fromStatus: string;
  toStatus: string;
  adminDisplayName: string;
  notes: string;
  timestamp: string;
};

const LAYER_COLORS: Record<string, string> = {
  verified: "bg-emerald-50 border-emerald-200 text-emerald-700",
  rejected: "bg-red-50 border-red-200 text-red-700",
  needs_correction: "bg-orange-50 border-orange-200 text-orange-700",
  pending: "bg-amber-50 border-amber-200 text-amber-700",
};

function computeSLABreach(createdAt: string): "none" | "amber" | "red" {
  const h = (Date.now() - new Date(createdAt).getTime()) / 3_600_000;
  if (h >= 48) return "red";
  if (h >= 36) return "amber";
  return "none";
}

function computeCompleteness(doc: DoctorDetail): { field: string; done: boolean }[] {
  return [
    { field: "Bio", done: !!doc.bio?.trim() },
    { field: "Photo", done: !!doc.photo },
    { field: "Availability", done: Array.isArray(doc.availability) && doc.availability.length > 0 },
    { field: "Session Fees", done: !!doc.sessionFees?.thirtyMin },
    { field: "Bank Details", done: !!doc.bankDetails?.accountName },
    { field: "Degree Certificate", done: !!doc.documents?.degreeCertificate },
    { field: "Registration Proof", done: !!doc.documents?.registrationProof },
    { field: "Government ID", done: !!doc.documents?.governmentId },
  ];
}

// SignedDocViewer — fetches URL on demand, never stores raw URL
function SignedDocButton({ doctorId, fieldName, label }: { doctorId: string; fieldName: string; label: string }) {
  const [loading, setLoading] = useState(false);
  const [url, setUrl] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState<string | null>(null);

  const fetchUrl = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/admin/doctors/${doctorId}/documents/${fieldName}`);
      setUrl(res.data.data.signedUrl);
      setExpiresAt(res.data.data.expiresAt);
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "Failed to load document");
    } finally {
      setLoading(false);
    }
  };

  if (url) {
    return (
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs text-slate-700" style={{ fontWeight: 600 }}>{label}</span>
          <span className="text-[10px] text-slate-400">Expires {expiresAt ? new Date(expiresAt).toLocaleTimeString("en-IN") : ""}</span>
        </div>
        <iframe src={url} className="w-full h-48 rounded-lg border border-slate-200" title={label} />
        <button onClick={() => setUrl(null)} className="text-[10px] text-slate-400 hover:text-slate-600">Close</button>
      </div>
    );
  }

  return (
    <button
      onClick={fetchUrl}
      disabled={loading}
      className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-600 hover:bg-slate-50 disabled:opacity-50"
      style={{ fontWeight: 600 }}
      data-testid={`doc-view-${fieldName}`}
    >
      <FileText className="h-3.5 w-3.5" />
      {loading ? "Loading..." : label}
    </button>
  );
}

export default function DoctorVerificationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [doctor, setDoctor] = useState<DoctorDetail | null>(null);
  const [history, setHistory] = useState<VerificationEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [layerNotes, setLayerNotes] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState<string | null>(null);
  const [dialog, setDialog] = useState<{ type: "reject" | "correction" } | null>(null);
  const [dialogLayer, setDialogLayer] = useState<string>("");

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/admin/doctors/${id}/verification`);
      const doctor = res.data.data.doctor;
      setDoctor(doctor);
      // Use embedded verificationHistory from the doctor document
      if (doctor?.verificationHistory?.length) {
        setHistory(doctor.verificationHistory);
      }
      setError("");
    } catch (e: any) {
      setError(e?.response?.data?.message || "Failed to load doctor");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { if (id) load(); }, [id]);

  const updateLayer = async (layer: string, status: string, notes: string) => {
    // Validate notes are required for reject and needs_correction
    if ((status === "rejected" || status === "needs_correction") && !notes.trim()) {
      toast.error(`Please provide a reason before ${status === "rejected" ? "rejecting" : "requesting correction"}.`);
      return;
    }
    const key = `${layer}_${status}`;
    setSaving(key);
    try {
      if (layer === "identity" && status === "verified") {
        await api.post(`/admin/doctors/${id}/approve-layer1`, { notes });
      } else if (layer === "credential" && status === "verified") {
        await api.post(`/admin/doctors/${id}/approve-layer2`, { notes });
      } else if (layer === "platform" && status === "verified") {
        await api.post(`/admin/doctors/${id}/approve`, { notes });
      } else if (status === "rejected") {
        await api.post(`/admin/doctors/${id}/reject`, { reason: notes });
      } else if (status === "needs_correction") {
        await api.post(`/admin/doctors/${id}/request-correction`, { correctionRequest: notes });
      } else {
        await api.put(`/admin/doctors/${id}/verification-layer`, { layer, status, notes });
      }
      toast.success(`Layer "${layer}" updated to "${status}"`);
      load();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "Failed to update layer");
    } finally {
      setSaving(null);
    }
  };

  if (loading) return <SkeletonPanel rows={8} />;
  if (error) return <ErrorPanel message={error} onRetry={load} />;
  if (!doctor) return null;

  const slaLevel = computeSLABreach(doctor.createdAt);
  const completeness = computeCompleteness(doctor);
  const completePct = Math.round((completeness.filter(c => c.done).length / completeness.length) * 100);
  const thirtyDaysFromNow = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  const expiryAlert = doctor.registrationExpiryDate && new Date(doctor.registrationExpiryDate) <= thirtyDaysFromNow;

  const LAYERS = [
    { key: "identity", label: "Layer 1 — Identity", status: doctor.identityVerification?.identityStatus || "pending", notes: doctor.identityVerification?.identityNotes || "" },
    { key: "credential", label: "Layer 2 — Credentials", status: doctor.credentialVerification?.credentialStatus || "pending", notes: doctor.credentialVerification?.credentialNotes || "" },
    { key: "platform", label: "Layer 3 — Platform Review", status: doctor.platformApproval?.adminReviewed ? "verified" : "pending", notes: doctor.platformApproval?.approvalNotes || "" },
  ];

  return (
    <div className="space-y-5 max-w-3xl" data-testid="doctor-verification-detail">
      {dialog && (
        <ConfirmDialog
          title={dialog.type === "reject" ? "Reject Doctor Application" : "Request Corrections"}
          description={dialog.type === "reject" ? `This will reject ${doctor.name}'s application.` : `This will request corrections from ${doctor.name}.`}
          onConfirm={async (reason) => {
            await updateLayer(dialogLayer, dialog.type === "reject" ? "rejected" : "needs_correction", reason);
            setDialog(null);
          }}
          onCancel={() => setDialog(null)}
          confirmLabel={dialog.type === "reject" ? "Reject" : "Request Correction"}
          destructive={dialog.type === "reject"}
        />
      )}

      <div className="flex items-center gap-3">
        <a href="/admin/doctors" className="text-slate-400 hover:text-slate-600"><ArrowLeft className="h-4 w-4" /></a>
        <h1 className="text-lg text-slate-900" style={{ fontWeight: 800 }}>Verification Detail</h1>
      </div>

      {/* Doctor header */}
      <div className="rounded-2xl border border-slate-100 bg-white p-5">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <p className="text-base text-slate-900" style={{ fontWeight: 800 }}>{doctor.name}</p>
              <StatusPill status={doctor.verificationStatus} />
              <SLABadge level={slaLevel} />
              {expiryAlert && (
                <span className="rounded-full border border-orange-200 bg-orange-50 px-2 py-0.5 text-[10px] text-orange-700" style={{ fontWeight: 600 }}>
                  ⚠️ Registration Expiry Soon
                </span>
              )}
            </div>
            <div className="flex flex-wrap gap-3 text-xs text-slate-500">
              <span className="capitalize">{doctor.category?.replace(/_/g, " ")}</span>
              <span>·</span><span>{doctor.degree}</span>
              <span>·</span><span>{doctor.email}</span>
              {doctor.phone && <><span>·</span><span>{doctor.phone}</span></>}
            </div>
            <div className="flex flex-wrap gap-3 text-xs text-slate-500 mt-1">
              <span>Reg: {doctor.registrationNumber}</span>
              {doctor.issuingAuthority && <><span>·</span><span>{doctor.issuingAuthority}</span></>}
              <span>·</span><span>Applied {new Date(doctor.createdAt).toLocaleDateString("en-IN")}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Profile completeness checklist — spec 3.9 */}
      <div className="rounded-2xl border border-slate-100 bg-white p-5">
        <div className="flex items-center justify-between mb-3">
          <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>Profile Completeness</p>
          <span className={`text-sm ${completePct === 100 ? "text-emerald-600" : completePct >= 60 ? "text-amber-600" : "text-red-600"}`} style={{ fontWeight: 800 }}>
            {completePct}%
          </span>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          {completeness.map(({ field, done }) => (
            <div key={field} className="flex items-center gap-2 text-xs">
              {done ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" /> : <XCircle className="h-3.5 w-3.5 text-red-400 shrink-0" />}
              <span className={done ? "text-slate-700" : "text-slate-400"} style={{ fontWeight: done ? 600 : 400 }}>{field}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Documents — SignedDocViewer on demand — spec 3.6 */}
      <div className="rounded-2xl border border-slate-100 bg-white p-5">
        <p className="text-sm text-slate-900 mb-3" style={{ fontWeight: 700 }}>Documents (On-Demand Access)</p>
        <div className="flex flex-wrap gap-2">
          {[
            { field: "degreeCertificate", label: "Degree Certificate" },
            { field: "registrationProof", label: "Registration Proof" },
            { field: "governmentId", label: "Government ID" },
            { field: "panCard", label: "PAN Card" },
            { field: "selfiePhoto", label: "Selfie Photo" },
          ].map(d => (
            <SignedDocButton key={d.field} doctorId={id} fieldName={d.field} label={d.label} />
          ))}
        </div>
        <p className="text-[10px] text-slate-400 mt-2">URLs expire after 15 minutes. Never stored in browser state.</p>
      </div>

      {/* 3-Layer verification controls — spec 3.4, 3.5 */}
      <div className="space-y-3">
        <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>Verification Layers</p>
        {LAYERS.map(layer => (
          <div key={layer.key} className="rounded-2xl border border-slate-100 bg-white p-5" data-testid={`layer-${layer.key}`}>
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs text-slate-900" style={{ fontWeight: 700 }}>{layer.label}</p>
              <span className={`rounded-full border px-2 py-0.5 text-[10px] capitalize ${LAYER_COLORS[layer.status] || LAYER_COLORS.pending}`} style={{ fontWeight: 600 }}>
                {layer.status.replace(/_/g, " ")}
              </span>
            </div>
            {layer.notes && (
              <p className="text-xs text-slate-500 mb-3 italic">{layer.notes}</p>
            )}
            <div className="space-y-2">
              <textarea
                value={layerNotes[layer.key] || ""}
                onChange={e => setLayerNotes(n => ({ ...n, [layer.key]: e.target.value }))}
                rows={2}
                placeholder="Add notes before taking action (required for reject/correction)..."
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-violet-400 resize-none"
                data-testid={`layer-notes-${layer.key}`}
              />
              <div className="flex gap-2 flex-wrap">
                <button
                  onClick={() => updateLayer(layer.key, "verified", layerNotes[layer.key] || "")}
                  disabled={saving !== null || layer.status === "verified"}
                  className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs text-white hover:bg-emerald-700 disabled:opacity-50"
                  style={{ fontWeight: 700 }}
                  data-testid={`layer-approve-${layer.key}`}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {saving === `${layer.key}_verified` ? "Saving..." : "Approve"}
                </button>
                <button
                  onClick={() => { setDialogLayer(layer.key); setDialog({ type: "reject" }); }}
                  disabled={saving !== null}
                  className="flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 hover:bg-red-100 disabled:opacity-50"
                  style={{ fontWeight: 600 }}
                  data-testid={`layer-reject-${layer.key}`}
                >
                  <XCircle className="h-3.5 w-3.5" /> Reject
                </button>
                <button
                  onClick={() => { setDialogLayer(layer.key); setDialog({ type: "correction" }); }}
                  disabled={saving !== null}
                  className="flex items-center gap-1.5 rounded-xl border border-orange-200 bg-orange-50 px-3 py-2 text-xs text-orange-700 hover:bg-orange-100 disabled:opacity-50"
                  style={{ fontWeight: 600 }}
                  data-testid={`layer-correction-${layer.key}`}
                >
                  <AlertCircle className="h-3.5 w-3.5" /> Request Correction
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Verification history timeline — spec 3.8 */}
      {history.length > 0 && (
        <div className="rounded-2xl border border-slate-100 bg-white p-5">
          <p className="text-sm text-slate-900 mb-4" style={{ fontWeight: 700 }}>Verification History</p>
          <div className="relative space-y-4 pl-5 before:absolute before:left-2 before:top-0 before:bottom-0 before:w-px before:bg-slate-200">
            {history.map((event, i) => (
              <div key={i} className="relative">
                <div className="absolute -left-5 top-1 h-3 w-3 rounded-full border-2 border-white bg-violet-400" />
                <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                  <div className="flex items-center justify-between flex-wrap gap-1 mb-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-slate-700" style={{ fontWeight: 700 }}>
                        {(event as any).layer || "overall"} → {(event as any).toStatus || (event as any).status}
                      </span>
                      {(event as any).adminDisplayName && (
                        <span className="text-[10px] text-slate-500">by {(event as any).adminDisplayName}</span>
                      )}
                    </div>
                    <span className="text-[10px] text-slate-400 flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {new Date(event.timestamp).toLocaleString("en-IN")}
                    </span>
                  </div>
                  {event.notes && <p className="text-[10px] text-slate-500 italic">{event.notes}</p>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
