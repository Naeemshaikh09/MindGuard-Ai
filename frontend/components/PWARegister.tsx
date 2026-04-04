"use client";

import { useEffect } from "react";

export default function PWARegister() {
  useEffect(() => {
    const registerSW = async () => {
      try {
        // Skip in test environments
        if (process.env.NEXT_PUBLIC_DISABLE_SW === "true") return;
        if (typeof window === "undefined") return;
        if (typeof navigator === "undefined") return;
        if (!("serviceWorker" in navigator)) return;

        const registration = await navigator.serviceWorker.register("/sw.js");
        console.log("MindGuard SW registered");

        // Guard periodicSync safely
        if (registration && "periodicSync" in registration) {
          try {
            const status = await navigator.permissions.query({
              name: "periodic-background-sync" as PermissionName,
            });
            if (status.state === "granted") {
              await (registration as any).periodicSync.register("mood-reminder", {
                minInterval: 24 * 60 * 60 * 1000,
              });
            }
          } catch {
            // periodicSync not supported in this browser
          }
        }
      } catch (err) {
        console.warn("SW registration failed:", err);
      }
    };

    registerSW();
  }, []);

  return null;
}
