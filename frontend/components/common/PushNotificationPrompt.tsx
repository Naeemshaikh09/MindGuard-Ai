"use client";
// Item 8: Push notification subscription UI
import { useState, useEffect } from "react";
import { Bell, X } from "lucide-react";
import { usePushNotification } from "@/hooks/usePushNotification";
import { hapticLight } from "@/lib/haptic";
import { getToken } from "@/lib/storage";

export default function PushNotificationPrompt() {
  const { permission, subscribed, loading, subscribe } = usePushNotification();
  const [dismissed, setDismissed] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    setMounted(true);
    setIsLoggedIn(!!getToken());
    const d = localStorage.getItem("push_prompt_dismissed");
    if (d) setDismissed(true);
  }, []);

  // Only show for logged-in users — prevents running on public pages like /doctor-login
  if (!mounted || !isLoggedIn) return null;
  if (dismissed || subscribed || permission === "denied" || permission === "granted") return null;

  const handleDismiss = () => {
    localStorage.setItem("push_prompt_dismissed", "1");
    setDismissed(true);
  };

  const handleEnable = async () => {
    hapticLight();
    const ok = await subscribe();
    if (ok) localStorage.setItem("push_prompt_dismissed", "1");
  };

  return (
    <div className="fixed bottom-20 left-4 right-4 z-50 lg:left-auto lg:right-6 lg:w-80">
      <div className="rounded-2xl border border-violet-200 bg-white shadow-xl shadow-violet-100/50 p-4">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-50">
            <Bell className="h-4 w-4 text-violet-600" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>Stay connected 💙</p>
            <p className="text-xs text-slate-500 mt-0.5">Get notified about session reminders and AI check-ins.</p>
            <div className="flex gap-2 mt-3">
              <button onClick={handleEnable} disabled={loading}
                className="flex-1 rounded-xl gradient-brand py-1.5 text-xs text-white transition-opacity hover:opacity-90 disabled:opacity-50"
                style={{ fontWeight: 700 }}>
                {loading ? "Enabling..." : "Enable"}
              </button>
              <button onClick={handleDismiss}
                className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs text-slate-500 hover:bg-slate-50"
                style={{ fontWeight: 600 }}>
                Not now
              </button>
            </div>
          </div>
          <button onClick={handleDismiss} className="text-slate-400 hover:text-slate-600 shrink-0">
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
