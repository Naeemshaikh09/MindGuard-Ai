// StatusPill — consistent status badge with color mapping
// Spec: admin-console/design.md — Shared Component Library
const STATUS_COLORS: Record<string, string> = {
  // Verification
  pending: "bg-amber-50 border-amber-200 text-amber-700",
  under_review: "bg-blue-50 border-blue-200 text-blue-700",
  approved: "bg-emerald-50 border-emerald-200 text-emerald-700",
  rejected: "bg-red-50 border-red-200 text-red-700",
  needs_correction: "bg-orange-50 border-orange-200 text-orange-700",
  verified: "bg-emerald-50 border-emerald-200 text-emerald-700",
  // Booking
  upcoming: "bg-blue-50 border-blue-200 text-blue-700",
  completed: "bg-emerald-50 border-emerald-200 text-emerald-700",
  cancelled: "bg-red-50 border-red-200 text-red-600",
  in_progress: "bg-amber-50 border-amber-200 text-amber-700",
  no_show: "bg-slate-50 border-slate-200 text-slate-500",
  // Moderation
  auto_hidden: "bg-red-50 border-red-200 text-red-700",
  removed: "bg-red-50 border-red-200 text-red-700",
  escalated: "bg-orange-50 border-orange-200 text-orange-700",
  // Payment
  paid: "bg-emerald-50 border-emerald-200 text-emerald-700",
  refunded: "bg-violet-50 border-violet-200 text-violet-700",
  failed: "bg-red-50 border-red-200 text-red-600",
};

interface StatusPillProps {
  status: string;
  className?: string;
}

export default function StatusPill({ status, className = "" }: StatusPillProps) {
  const color = STATUS_COLORS[status] ?? "bg-slate-50 border-slate-200 text-slate-500";
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] capitalize ${color} ${className}`}
      style={{ fontWeight: 600 }}
      data-testid={`status-pill-${status}`}
    >
      {status.replace(/_/g, " ")}
    </span>
  );
}
