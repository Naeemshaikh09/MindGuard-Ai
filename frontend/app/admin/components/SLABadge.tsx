// SLABadge — amber/red SLA breach indicator
// Spec: admin-console/design.md — SLABadge component
// Spec: admin-console/requirements.md — Requirement 3.2 (amber at 36h, red at 48h)
interface SLABadgeProps {
  level: "none" | "amber" | "red";
  daysInQueue?: number;
}

export default function SLABadge({ level, daysInQueue }: SLABadgeProps) {
  if (level === "none") return null;

  const isRed = level === "red";
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] ${
        isRed
          ? "bg-red-50 border-red-300 text-red-700"
          : "bg-amber-50 border-amber-300 text-amber-700"
      }`}
      style={{ fontWeight: 700 }}
      data-testid={`sla-badge-${level}`}
      title={isRed ? "SLA breached (>48h)" : "SLA warning (>36h)"}
    >
      {isRed ? "🔴" : "🟡"} {daysInQueue !== undefined ? `${daysInQueue}d` : isRed ? "SLA Breach" : "SLA Warning"}
    </span>
  );
}
