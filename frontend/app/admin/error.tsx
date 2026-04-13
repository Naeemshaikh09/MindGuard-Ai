"use client";

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
      <p className="text-sm text-slate-600">{error?.message || "Something went wrong in the admin console."}</p>
      <button
        onClick={reset}
        className="rounded-xl bg-violet-600 px-4 py-2 text-xs text-white hover:bg-violet-700"
        style={{ fontWeight: 700 }}
      >
        Try again
      </button>
    </div>
  );
}
