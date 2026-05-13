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

        // In development, unregister any existing SW and skip registration.
        // The SW caches production assets and causes MIME type errors with
        // Next.js dev server's dynamically-versioned CSS/JS chunks.
        if (process.env.NODE_ENV === "development") {
          const registrations = await navigator.serviceWorker.getRegistrations();
          for (const reg of registrations) {
            await reg.unregister();
          }
          // Also clear all caches to remove stale assets
          const cacheKeys = await caches.keys();
          for (const key of cacheKeys) {
            await caches.delete(key);
          }
          return;
        }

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
