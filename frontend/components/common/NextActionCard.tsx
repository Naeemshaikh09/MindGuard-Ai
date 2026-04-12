"use client";

/**
 * NextActionCard — per design.md §10 Reports and Progress Page
 * "Next Recommended Action" card shown at top of progress and dashboard.
 * Derives action from latest assessment severity + session history.
 */

import Link from "next/link";
import { ArrowRight, Brain, Calendar, MessageSquare, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";

interface NextActionCardProps {
  phq9Severity?: string | null;
  gad7Severity?: string | null;
  hasUpcomingSession?: boolean;
  lastSessionDaysAgo?: number | null;
  /** Override the derived action entirely */
  action?: {
    label: string;
    description: string;
    href: string;
    icon?: "brain" | "calendar" | "chat" | "trend";
  };
  "data-testid"?: string;
}

const ICON_MAP = {
  brain: Brain,
  calendar: Calendar,
  chat: MessageSquare,
  trend: TrendingUp,
};

function deriveAction(
  phq9Severity?: string | null,
  gad7Severity?: string | null,
  hasUpcomingSession?: boolean,
  lastSessionDaysAgo?: number | null
): { label: string; description: string; href: string; icon: "brain" | "calendar" | "chat" | "trend" } {
  const severities = [phq9Severity, gad7Severity].filter(Boolean);
  const hasSevere = severities.some(s => s === "severe" || s === "moderately_severe");
  const hasModerate = severities.some(s => s === "moderate");
  const hasMild = severities.some(s => s === "mild");

  if (hasSevere) {
    return {
      label: "Book a Clinical Psychologist",
      description: "Your assessment suggests you'd benefit from professional support. Book a session today.",
      href: "/doctors?category=clinical_psychologist",
      icon: "calendar",
    };
  }
  if (hasModerate) {
    return {
      label: "Book a Psychologist",
      description: "A psychologist can help you work through moderate symptoms with evidence-based therapy.",
      href: "/doctors?category=psychologist",
      icon: "calendar",
    };
  }
  if (hasMild && !hasUpcomingSession && (lastSessionDaysAgo == null || lastSessionDaysAgo > 14)) {
    return {
      label: "Book a Follow-up Session",
      description: "Regular sessions improve outcomes. It's been a while — book your next session.",
      href: "/doctors",
      icon: "calendar",
    };
  }
  if (hasUpcomingSession) {
    return {
      label: "Prepare for Your Session",
      description: "Journal your thoughts before your upcoming session to get the most out of it.",
      href: "/journal",
      icon: "brain",
    };
  }
  if (!severities.length) {
    return {
      label: "Take Your Assessment",
      description: "Get a personalized care path by completing a PHQ-9 and GAD-7 assessment.",
      href: "/assessment",
      icon: "trend",
    };
  }
  return {
    label: "Chat with AI Support",
    description: "Continue your mental wellness journey with a daily check-in.",
    href: "/chat",
    icon: "chat",
  };
}

export default function NextActionCard({
  phq9Severity,
  gad7Severity,
  hasUpcomingSession,
  lastSessionDaysAgo,
  action: overrideAction,
  "data-testid": testId,
}: NextActionCardProps) {
  const action =
    overrideAction ||
    deriveAction(phq9Severity, gad7Severity, hasUpcomingSession, lastSessionDaysAgo);

  const Icon = ICON_MAP[action.icon || "trend"];

  return (
    <div
      data-testid={testId || "next-action-card"}
      className="rounded-2xl border border-violet-200 bg-gradient-to-r from-violet-50 to-indigo-50 p-5"
    >
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-100">
          <Icon className="h-5 w-5 text-violet-600" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[10px] text-violet-500 uppercase tracking-wider mb-1" style={{ fontWeight: 600 }}>
            Next Recommended Action
          </p>
          <p className="text-sm text-slate-900 mb-1" style={{ fontWeight: 700 }}>
            {action.label}
          </p>
          <p className="text-xs text-slate-500 leading-relaxed mb-3">
            {action.description}
          </p>
          <Link href={action.href}>
            <Button
              size="sm"
              className="h-8 rounded-xl px-4 text-xs gradient-brand border-0 shadow-brand hover:opacity-90 gap-1.5"
              style={{ fontWeight: 700 }}
            >
              {action.label} <ArrowRight className="h-3 w-3" />
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
