export default function JournalLoading() {
  return (
    <div className="min-h-screen bg-slate-50/50">
      <div className="h-16 bg-white border-b border-slate-200" />
      <div className="max-w-6xl mx-auto px-4 py-6 space-y-4">
        <div className="h-8 w-32 skeleton rounded-xl" />
        <div className="card h-48 skeleton" />
        {[1,2,3].map(i => <div key={i} className="card h-24 skeleton" />)}
      </div>
    </div>
  );
}
