export default function ChatLoading() {
  return (
    <div className="min-h-screen bg-slate-50/50">
      <div className="h-16 bg-white border-b border-slate-200" />
      <div className="max-w-6xl mx-auto px-4 py-6">
        <div className="card h-[70vh] skeleton" />
      </div>
    </div>
  );
}
