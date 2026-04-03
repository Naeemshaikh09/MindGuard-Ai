"use client";

export default function OfflinePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-6 text-center">
      <div className="text-6xl mb-6">🧠</div>
      <h1 className="text-3xl font-bold text-slate-900">You&apos;re offline</h1>
      <p className="mt-4 text-lg text-slate-500 max-w-sm">
        No internet connection right now. MindGuard AI will sync your data automatically when you&apos;re back online.
      </p>
      <p className="mt-6 text-sm text-slate-400">
        Your journal entries and mood logs are saved locally and will sync when connected.
      </p>
      <button
        onClick={() => window.location.reload()}
        className="mt-8 rounded-2xl bg-indigo-600 px-8 py-3 text-sm font-bold text-white shadow-lg hover:bg-indigo-700"
      >
        Try Again
      </button>
    </main>
  );
}
