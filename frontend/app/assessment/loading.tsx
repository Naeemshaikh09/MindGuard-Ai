export default function AssessmentLoading() {
  return (
    <div className="min-h-screen bg-slate-50/50">
      <div className="h-16 bg-white border-b border-slate-200" />
      <div className="max-w-6xl mx-auto px-4 py-6 space-y-4">
        <div className="h-8 w-48 skeleton rounded-xl" />
        <div className="card h-16 skeleton" />
        <div className="card h-64 skeleton" />
        <div className="card h-12 skeleton" />
      </div>
    </div>
  );
}
