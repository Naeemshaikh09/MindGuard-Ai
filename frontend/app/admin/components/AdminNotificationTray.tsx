"use client";
// AdminNotificationTray — SSE-driven real-time alert tray
// Spec: admin-console/design.md — AdminNotificationTray component
// Spec: admin-console/requirements.md — Requirement 13.8
import { useEffect, useRef, useState } from "react";
import { Bell, X } from "lucide-react";
import { getToken } from "@/lib/storage";

type Alert = {
  type: string;
  title: string;
  message: string;
  severity?: string;
  timestamp: string;
  resourceType?: string;
  resourceId?: string;
};

const SEVERITY_COLORS: Record<string, string> = {
  critical: "border-l-red-500 bg-red-50",
  warning: "border-l-amber-400 bg-amber-50",
  info: "border-l-violet-400 bg-violet-50",
};

export default function AdminNotificationTray() {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const esRef = useRef<EventSource | null>(null);

  useEffect(() => {
    const token = getToken();
    if (!token) return;

    const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";
    // EventSource doesn't support Authorization headers — token passed as query param
    // Backend validates it via JWT on the SSE route
    const url = `${apiBase}/admin/alerts/stream?token=${encodeURIComponent(token)}`;

    try {
      const es = new EventSource(url);
      esRef.current = es;

      es.onmessage = (e) => {
        try {
          const data = JSON.parse(e.data) as Alert;
          if (data.type === "connected") return; // initial handshake
          setAlerts(prev => [data, ...prev].slice(0, 10)); // keep last 10
          setUnread(n => n + 1);
        } catch { /* malformed event */ }
      };

      es.onerror = () => {
        es.close();
        // Reconnect after 5s
        setTimeout(() => {
          if (esRef.current === es) esRef.current = null;
        }, 5000);
      };
    } catch { /* SSE not supported or blocked */ }

    return () => {
      esRef.current?.close();
      esRef.current = null;
    };
  }, []);

  const handleOpen = () => {
    setOpen(o => !o);
    if (!open) setUnread(0);
  };

  return (
    <div className="relative" data-testid="admin-notification-tray">
      <button
        onClick={handleOpen}
        className="relative flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
        aria-label="Admin alerts"
      >
        <Bell className="h-4 w-4" />
        {unread > 0 && (
          <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[9px] text-white" style={{ fontWeight: 800 }}>
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-10 z-50 w-80 rounded-2xl border border-slate-200 bg-white shadow-xl" data-testid="alert-dropdown">
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
            <p className="text-xs text-slate-900" style={{ fontWeight: 700 }}>Admin Alerts</p>
            <button onClick={() => setOpen(false)} className="text-slate-400 hover:text-slate-600">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="max-h-80 overflow-y-auto">
            {alerts.length === 0 ? (
              <p className="px-4 py-6 text-center text-xs text-slate-400">No alerts yet.</p>
            ) : (
              alerts.map((alert, i) => (
                <div key={i} className={`border-l-4 px-4 py-3 border-b border-slate-50 last:border-b-0 ${SEVERITY_COLORS[alert.severity || "info"] || SEVERITY_COLORS.info}`}>
                  <p className="text-xs text-slate-900" style={{ fontWeight: 700 }}>{alert.title}</p>
                  <p className="text-[10px] text-slate-600 mt-0.5">{alert.message}</p>
                  <p className="text-[10px] text-slate-400 mt-1">{new Date(alert.timestamp).toLocaleTimeString("en-IN")}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
