// SkeletonPanel — loading skeleton for all data panels
// Spec: admin-console/design.md — SkeletonPanel component
export default function SkeletonPanel({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-3 animate-pulse" data-testid="skeleton-panel">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-12 rounded-xl bg-slate-100" />
      ))}
    </div>
  );
}
