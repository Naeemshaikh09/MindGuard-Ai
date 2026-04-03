"use client";

import { useEffect, useState } from "react";
import { Bell, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getToken } from "@/lib/storage";

const REMINDER_KEY = "mindguard_reminder_time";
const ICON = "/icon-192.svg";

export default function MoodReminder() {
  const [mounted, setMounted] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission>("default");
  const [show, setShow] = useState(false);

  useEffect(() => {
    setMounted(true);
    // Only show for logged-in users — prevents running on public pages
    if (!getToken()) return;
    if (!("Notification" in window)) return;
    setPermission(Notification.permission);
    const alreadySaved = !!localStorage.getItem(REMINDER_KEY);
    if (Notification.permission !== "granted" && !alreadySaved) {
      // Delay by 3s so it doesn't block initial page render
      const timer = setTimeout(() => setShow(true), 3000);
      return () => clearTimeout(timer);
    }
  }, []);

  const requestPermission = async () => {
    const result = await Notification.requestPermission();
    setPermission(result);
    if (result === "granted") {
      localStorage.setItem(REMINDER_KEY, "20:00");
      new Notification("MindGuard AI 🧠", {
        body: "Daily mood reminders enabled! We'll check in with you every day. 💙",
        icon: ICON,
      });
    }
    setShow(false);
  };

  if (!mounted) return null;
  if (!("Notification" in window)) return null;
  if (!show) return null;

  return (
    <div className="fixed bottom-6 right-6 z-50 max-w-sm">
      <div className="rounded-[2rem] border border-indigo-100 bg-white p-6 shadow-2xl shadow-indigo-100/50">
        <button onClick={() => setShow(false)} className="absolute right-4 top-4 text-slate-400 hover:text-slate-600">
          <X className="h-4 w-4" />
        </button>
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-indigo-100">
            <Bell className="h-5 w-5 text-indigo-600" />
          </div>
          <div>
            <p className="font-bold text-slate-900">Daily Mood Reminders</p>
            <p className="mt-1 text-sm text-slate-500">Get a gentle daily nudge to check in with your mood. Never miss a streak.</p>
            <div className="mt-3 flex gap-2">
              <Button onClick={requestPermission} size="sm" className="rounded-xl text-xs">Enable</Button>
              <Button onClick={() => setShow(false)} variant="ghost" size="sm" className="rounded-xl text-xs">Not now</Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function useMoodReminder() {
  const [permission, setPermission] = useState<NotificationPermission>("default");
  const [reminderTime, setReminderTime] = useState("20:00");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!("Notification" in window)) return;
    setPermission(Notification.permission);
    const t = localStorage.getItem(REMINDER_KEY);
    if (t) { setReminderTime(t); setSaved(true); }
  }, []);

  const enable = async (time: string) => {
    const result = await Notification.requestPermission();
    setPermission(result);
    if (result === "granted") {
      localStorage.setItem(REMINDER_KEY, time);
      setSaved(true);
      new Notification("MindGuard AI 🧠", { body: `Daily reminder set for ${time} 💙`, icon: ICON });
    }
    return result;
  };

  const disable = () => { localStorage.removeItem(REMINDER_KEY); setSaved(false); };

  const test = () => {
    if (Notification.permission === "granted") {
      new Notification("MindGuard AI 🧠 — Test", { body: "Hey! How are you feeling today? Log your mood. 💙", icon: ICON });
    }
  };

  return { permission, reminderTime, setReminderTime, saved, enable, disable, test };
}
