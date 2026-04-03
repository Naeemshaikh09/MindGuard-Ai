"use client";
// Item 8: Push notification subscription hook
import { useState, useEffect } from "react";
import api from "@/lib/api";

export function usePushNotification() {
  const [permission, setPermission] = useState<NotificationPermission>("default");
  const [subscribed, setSubscribed] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined" && "Notification" in window) {
      setPermission(Notification.permission);
    }
  }, []);

  const subscribe = async () => {
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) return false;
    setLoading(true);
    try {
      const perm = await Notification.requestPermission();
      setPermission(perm);
      if (perm !== "granted") return false;

      const reg = await navigator.serviceWorker.ready;
      const existing = await reg.pushManager.getSubscription();
      if (existing) { setSubscribed(true); return true; }

      // Subscribe with VAPID key (optional — works without for basic notifications)
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || undefined,
      });

      // Send subscription to backend
      await api.post("/notifications/subscribe", { subscription: sub.toJSON() }).catch(() => {});
      setSubscribed(true);
      return true;
    } catch { return false; }
    finally { setLoading(false); }
  };

  const unsubscribe = async () => {
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) { await sub.unsubscribe(); setSubscribed(false); }
    } catch { /* silent */ }
  };

  return { permission, subscribed, loading, subscribe, unsubscribe };
}
