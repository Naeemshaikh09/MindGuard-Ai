"use client";
// Item 20: Session countdown — shows timer instead of Join when session is far away
import { useSessionCountdown } from "@/hooks/useSessionCountdown";
import { Button } from "@/components/ui/button";
import { Clock } from "lucide-react";

type Props = {
  date: string;
  time: string;
  sessionLink: string;
};

export default function SessionJoinButton({ date, time, sessionLink }: Props) {
  const { label, canJoin, isExpired } = useSessionCountdown(date, time);

  if (isExpired) {
    return <span className="text-[10px] text-slate-400">Session expired</span>;
  }

  if (canJoin) {
    return (
      <a href={sessionLink} target="_blank" rel="noopener noreferrer">
        <Button size="sm" className="h-7 rounded-lg px-3 text-[10px] gradient-brand border-0 animate-pulse" style={{ fontWeight: 700 }}>
          Join Now
        </Button>
      </a>
    );
  }

  return (
    <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5">
      <Clock className="h-3 w-3 text-slate-400" />
      <span className="text-[10px] text-slate-500" style={{ fontWeight: 600 }}>{label}</span>
    </div>
  );
}
