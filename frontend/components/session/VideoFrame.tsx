"use client";

export function VideoFrame({ iframeUrl, videoOn }: { iframeUrl: string | null; videoOn: boolean }) {
  if (iframeUrl) {
    return (
      <iframe
        src={iframeUrl}
        allow="camera; microphone; fullscreen; display-capture; autoplay"
        className="h-full w-full border-0"
        title="Video Session"
      />
    );
  }

  return (
    <>
      <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-slate-800 to-slate-900">
        <div className="text-center">
          <div className="mx-auto mb-4 flex h-24 w-24 items-center justify-center rounded-full gradient-brand text-4xl text-white shadow-brand">
            🧠
          </div>
          <p className="text-sm text-slate-400" style={{ fontWeight: 600 }}>Therapist</p>
          <p className="text-xs text-slate-500 mt-1">Video room not configured</p>
          <p className="text-[10px] text-slate-600 mt-1">Set NEXT_PUBLIC_DAILY_DOMAIN to enable video</p>
        </div>
      </div>

      {/* Self video PiP */}
      <div className="absolute bottom-4 right-4 h-28 w-20 rounded-xl bg-slate-700 border border-slate-600 flex items-center justify-center overflow-hidden shadow-xl">
        {videoOn ? (
          <div className="flex h-full w-full items-center justify-center bg-slate-600">
            <span className="text-2xl">👤</span>
          </div>
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-slate-800">
            <svg className="h-5 w-5 text-slate-500" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path d="M16 16v1a2 2 0 01-2 2H3a2 2 0 01-2-2V7a2 2 0 012-2h2m5.66 0H14a2 2 0 012 2v3.34l1 1L23 7v10" />
              <line x1="1" y1="1" x2="23" y2="23" />
            </svg>
          </div>
        )}
        <p className="absolute bottom-1 left-0 right-0 text-center text-[9px] text-slate-400">You</p>
      </div>
    </>
  );
}
