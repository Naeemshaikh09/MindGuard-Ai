"use client";

import { useEffect } from "react";

export default function PWARegister() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;

    navigator.serviceWorker
      .register("/sw.js")
      .then(async (registration) => {
        console.log("MindGuard SW registered");

        // Register periodic background sync for mood reminders (if supported)
        if ("periodicSync" in registration) {
          try {
            const status = await navigator.permissions.query({ name: "periodic-background-sync" as PermissionName });
            if (status.state === "granted") {
              await (registration as any).periodicSync.register("mood-reminder", {
                minInterval: 24 * 60 * 60 * 1000, // once per day
              });
            }
          } catch { /* not supported in all browsers */ }
        }
      })
      .catch((err) => console.error("SW registration failed:", err));
  }, []);

  return null;
}
