"use client";
import { useSessionCountdown } from "@/hooks/useSessionCountdown";
import { Button } from "@/components/ui/button";
import { Clock, Radio } from "lucide-react";

type Props = { date: string; time: string; sessionLink: string; duration?: number; };

export default function SessionJoinButton({ date, time, sessionLink, duration = 60 }: Props) {
  const { label, canJoin, isExpired, isInProgress } = useSessionCountdown(date, time, duration);

  if (isExpired) {
    return <span className="text-[10px] text-slate-400">Session ended</span>;
  }

  if (isInProgress) {
    return (
      <a href={sessionLink} target="_blank" rel="noopener noreferrer">
        <Button size="sm" className="h-7 rounded-lg px-3 text-[10px] bg-emerald-500 hover:bg-emerald-600 border-0 text-white gap-1" style={{ fontWeight: 700 }}>
          <Radio className="h-3 w-3 animate-pulse" /> In Progress
        </Button>
      </a>
    );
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
