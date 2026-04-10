export default function NotificationsLoading() {
  return (
    <div className="min-h-screen bg-slate-50/50">
      <div className="h-16 bg-white border-b border-slate-200" />
      <div className="max-w-6xl mx-auto px-4 py-6 space-y-3">
        <div className="h-8 w-40 skeleton rounded-xl" />
        {[1,2,3,4,5].map(i => <div key={i} className="card h-16 skeleton" />)}
      </div>
    </div>
  );
}
