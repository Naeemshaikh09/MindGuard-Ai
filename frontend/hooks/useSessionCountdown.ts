"use client";
// Item 20: Session countdown timer
import { useEffect, useState } from "react";

type CountdownResult = {
  label: string;
  canJoin: boolean;
  isExpired: boolean;
  isInProgress: boolean; // true when session is currently happening (within duration window)
  minutesUntil: number;
};

export function useSessionCountdown(date: string, time: string, durationMin = 60): CountdownResult {
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 15000); // update every 15s
    return () => clearInterval(interval);
  }, []);

  const sessionTime = new Date(`${date}T${time}:00`).getTime();
  const sessionEndTime = sessionTime + durationMin * 60 * 1000;
  const diff = sessionTime - now;
  const minutesUntil = Math.floor(diff / 60000);

  // Session has ended (past end time + 30 min grace)
  if (now > sessionEndTime + 30 * 60 * 1000) {
    return { label: "Session ended", canJoin: false, isExpired: true, isInProgress: false, minutesUntil };
  }

  // Session is currently in progress
  if (now >= sessionTime && now <= sessionEndTime + 30 * 60 * 1000) {
    return { label: "In Progress", canJoin: true, isExpired: false, isInProgress: true, minutesUntil: 0 };
  }

  // Can join 15 min before
  if (minutesUntil <= 15) {
    return { label: "Join Now", canJoin: true, isExpired: false, isInProgress: false, minutesUntil };
  }

  if (minutesUntil < 60) {
    return { label: `Starts in ${minutesUntil}m`, canJoin: false, isExpired: false, isInProgress: false, minutesUntil };
  }

  const hours = Math.floor(minutesUntil / 60);
  const mins = minutesUntil % 60;
  const label = mins > 0 ? `Starts in ${hours}h ${mins}m` : `Starts in ${hours}h`;
  return { label, canJoin: false, isExpired: false, isInProgress: false, minutesUntil };
}
