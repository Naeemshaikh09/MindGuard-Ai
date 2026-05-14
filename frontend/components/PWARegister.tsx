"use client";

import { useEffect } from "react";

export default function PWARegister() {
  useEffect(() => {
    const registerSW = async () => {
      try {
        if (typeof window === "undefined") return;
        if (typeof navigator === "undefined") return;
        if (!("serviceWorker" in navigator)) return;

        // Skip in test environments
        if (process.env.NEXT_PUBLIC_DISABLE_SW === "true") return;

        // In development: aggressively unregister ALL service workers and
        // wipe ALL caches every time. This permanently prevents the MIME type
        // error caused by old SWs intercepting /_next/ static assets.
        if (process.env.NODE_ENV === "development") {
          // Unregister all registered SWs
          const registrations = await navigator.serviceWorker.getRegistrations();
          await Promise.all(registrations.map((reg) => reg.unregister()));

          // Clear every cache entry
          if ("caches" in window) {
            const cacheKeys = await caches.keys();
            await Promise.all(cacheKeys.map((key) => caches.delete(key)));
          }

          // If there's a controlling SW still active, tell it to stop
          if (navigator.serviceWorker.controller) {
            navigator.serviceWorker.controller.postMessage({ type: 'SKIP_WAITING' });
          }

          return; // Do NOT register SW in development
        }

        // Production: register the SW
        const registration = await navigator.serviceWorker.register("/sw.js", {
          updateViaCache: "none", // always fetch fresh sw.js, never use browser cache
        });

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
