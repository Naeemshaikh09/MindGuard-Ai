export default function ProfileLoading() {
  return (
    <div className="min-h-screen bg-slate-50/50">
      <div className="h-16 bg-white border-b border-slate-200" />
      <div className="max-w-6xl mx-auto px-4 py-6 space-y-4">
        <div className="flex gap-3">{[1,2,3,4,5].map(i => <div key={i} className="h-8 w-24 skeleton rounded-full" />)}</div>
        <div className="card h-48 skeleton" />
        <div className="card h-32 skeleton" />
      </div>
    </div>
  );
}
