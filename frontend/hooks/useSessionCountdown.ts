"use client";
// Item 20: Session countdown timer
import { useEffect, useState } from "react";

type CountdownResult = {
  label: string;       // "Starts in 2h 30m" | "Starting soon" | "Join Now"
  canJoin: boolean;    // true when within 15 min of session
  isExpired: boolean;  // true when session time has passed
  minutesUntil: number;
};

export function useSessionCountdown(date: string, time: string): CountdownResult {
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 30000); // update every 30s
    return () => clearInterval(interval);
  }, []);

  const sessionTime = new Date(`${date}T${time}:00`).getTime();
  const diff = sessionTime - now;
  const minutesUntil = Math.floor(diff / 60000);

  if (diff < 0) {
    return { label: "Session time passed", canJoin: false, isExpired: true, minutesUntil };
  }

  if (minutesUntil <= 15) {
    return { label: "Join Now", canJoin: true, isExpired: false, minutesUntil };
  }

  if (minutesUntil < 60) {
    return { label: `Starts in ${minutesUntil}m`, canJoin: false, isExpired: false, minutesUntil };
  }

  const hours = Math.floor(minutesUntil / 60);
  const mins = minutesUntil % 60;
  const label = mins > 0 ? `Starts in ${hours}h ${mins}m` : `Starts in ${hours}h`;
  return { label, canJoin: false, isExpired: false, minutesUntil };
}
