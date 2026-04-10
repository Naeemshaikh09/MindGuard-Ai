export default function DashboardLoading() {
  return (
    <div className="min-h-screen bg-slate-50/50">
      <div className="h-16 bg-white border-b border-slate-200" />
      <div className="max-w-6xl mx-auto px-4 py-6 space-y-4">
        <div className="h-8 w-48 skeleton rounded-xl" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[1,2,3,4].map(i => <div key={i} className="card h-24 skeleton" />)}
        </div>
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-4">
            <div className="card h-32 skeleton" />
            <div className="card h-48 skeleton" />
          </div>
          <div className="space-y-4">
            <div className="card h-40 skeleton" />
            <div className="card h-32 skeleton" />
          </div>
        </div>
      </div>
    </div>
  );
}
