// MetricTile — KPI tile with value, label, and optional trend indicator
// Spec: admin-console/design.md — MetricTile component
interface MetricTileProps {
  label: string;
  value: string | number;
  icon?: React.ReactNode;
  colorClass?: string;
  sub?: string;
  "data-testid"?: string;
}

export default function MetricTile({
  label, value, icon, colorClass = "bg-slate-50 text-slate-600", sub, "data-testid": testId,
}: MetricTileProps) {
  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm" data-testid={testId}>
      {icon && (
        <div className={`mb-2 flex h-8 w-8 items-center justify-center rounded-lg ${colorClass}`}>
          {icon}
        </div>
      )}
      <p className="text-xs text-slate-400" style={{ fontWeight: 500 }}>{label}</p>
      <p className="text-2xl text-slate-900 mt-0.5" style={{ fontWeight: 900 }}>{value}</p>
      {sub && <p className="text-[10px] text-slate-400 mt-0.5">{sub}</p>}
    </div>
  );
}
