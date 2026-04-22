"use client";

import { User, Calendar, DollarSign, TrendingUp, MessageSquare } from "lucide-react";
import Link from "next/link";

interface Patient {
  _id: string;
  user: {
    _id: string;
    displayName: string;
    avatar?: string;
    currentRiskLevel?: string;
    wellnessScore?: number;
  };
  sessionCount: number;
  totalSpent: number;
  lastSession: string;
  lastBookingId?: string;
}

interface PatientCardProps {
  patient: Patient;
}

const RISK_COLOR: Record<string, string> = {
  low: "bg-emerald-50 border-emerald-200 text-emerald-700",
  moderate: "bg-amber-50 border-amber-200 text-amber-700",
  high: "bg-orange-50 border-orange-200 text-orange-700",
  critical: "bg-red-50 border-red-200 text-red-700",
};

export default function PatientCard({ patient }: PatientCardProps) {
  const lastSessionDate = new Date(patient.lastSession);
  const daysSinceLastSession = Math.floor(
    (Date.now() - lastSessionDate.getTime()) / (1000 * 60 * 60 * 24)
  );

  return (
    <div className="card p-5 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between gap-4 mb-4">
        {/* Patient Info */}
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
            {patient.user?.avatar ? (
              <span className="text-xl">{patient.user.avatar}</span>
            ) : (
              <User className="h-6 w-6" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm text-slate-900 truncate" style={{ fontWeight: 700 }}>
              {patient.user?.displayName || "Patient"}
            </p>
            <div className="flex items-center gap-2 mt-1">
              {patient.user?.currentRiskLevel && (
                <span
                  className={`inline-block rounded-full border px-2 py-0.5 text-[9px] capitalize ${
                    RISK_COLOR[patient.user.currentRiskLevel] || RISK_COLOR.low
                  }`}
                  style={{ fontWeight: 600 }}
                >
                  {patient.user.currentRiskLevel} risk
                </span>
              )}
              {patient.user?.wellnessScore !== undefined && (
                <div className="flex items-center gap-1.5">
                  <div className="h-1.5 w-12 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-emerald-400"
                      style={{ width: `${patient.user.wellnessScore}%` }}
                    />
                  </div>
                  <span className="text-[9px] text-slate-400">
                    {patient.user.wellnessScore}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-3 gap-3 mb-4">
        <div className="rounded-lg bg-slate-50 p-3">
          <div className="flex items-center gap-1.5 mb-1">
            <Calendar className="h-3 w-3 text-slate-400" />
            <p className="text-[10px] text-slate-500" style={{ fontWeight: 500 }}>
              Sessions
            </p>
          </div>
          <p className="text-lg text-slate-900" style={{ fontWeight: 800 }}>
            {patient.sessionCount}
          </p>
        </div>

        <div className="rounded-lg bg-slate-50 p-3">
          <div className="flex items-center gap-1.5 mb-1">
            <DollarSign className="h-3 w-3 text-slate-400" />
            <p className="text-[10px] text-slate-500" style={{ fontWeight: 500 }}>
              Spent
            </p>
          </div>
          <p className="text-lg text-emerald-600" style={{ fontWeight: 800 }}>
            ₹{patient.totalSpent.toLocaleString()}
          </p>
        </div>

        <div className="rounded-lg bg-slate-50 p-3">
          <div className="flex items-center gap-1.5 mb-1">
            <TrendingUp className="h-3 w-3 text-slate-400" />
            <p className="text-[10px] text-slate-500" style={{ fontWeight: 500 }}>
              Last
            </p>
          </div>
          <p className="text-xs text-slate-700" style={{ fontWeight: 700 }}>
            {daysSinceLastSession === 0
              ? "Today"
              : daysSinceLastSession === 1
              ? "Yesterday"
              : `${daysSinceLastSession}d ago`}
          </p>
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2">
        {patient.lastBookingId && (
          <>
            <Link
              href={`/bookings/${patient.lastBookingId}/intake`}
              className="flex-1 rounded-lg border border-teal-200 bg-teal-50 px-3 py-2 text-center text-xs text-teal-700 hover:bg-teal-100 transition-colors"
              style={{ fontWeight: 600 }}
            >
              View Intake
            </Link>
            <Link
              href={`/bookings/${patient.lastBookingId}/messages`}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white hover:bg-slate-50 transition-colors"
            >
              <MessageSquare className="h-4 w-4 text-slate-600" />
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
