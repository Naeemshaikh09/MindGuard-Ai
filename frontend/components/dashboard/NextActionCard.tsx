"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { 
  ArrowRight, 
  Brain, 
  MessageSquare, 
  Heart, 
  Stethoscope,
  AlertTriangle,
  CheckCircle2,
  Sparkles
} from "lucide-react";

interface NextActionCardProps {
  nextAction: {
    type: string;
    title: string;
    description: string;
    url: string;
    priority: string;
  } | null;
  className?: string;
}

const ACTION_ICONS = {
  assessment: Brain,
  mood: Heart,
  chat: MessageSquare,
  support: Stethoscope,
  default: Sparkles
};

const PRIORITY_STYLES = {
  high: {
    border: "border-red-200",
    bg: "bg-gradient-to-r from-red-50 to-orange-50/50",
    icon: "bg-red-500",
    iconColor: "text-white",
    button: "gradient-brand",
    indicator: AlertTriangle,
    indicatorColor: "text-red-500"
  },
  medium: {
    border: "border-amber-200", 
    bg: "bg-gradient-to-r from-amber-50 to-yellow-50/50",
    icon: "bg-amber-500",
    iconColor: "text-white",
    button: "gradient-brand",
    indicator: CheckCircle2,
    indicatorColor: "text-amber-500"
  },
  low: {
    border: "border-emerald-200",
    bg: "bg-gradient-to-r from-emerald-50 to-green-50/50", 
    icon: "bg-emerald-500",
    iconColor: "text-white",
    button: "gradient-brand",
    indicator: CheckCircle2,
    indicatorColor: "text-emerald-500"
  }
};

export default function NextActionCard({ nextAction, className = "" }: NextActionCardProps) {
  if (!nextAction) return null;

  const IconComponent = ACTION_ICONS[nextAction.type as keyof typeof ACTION_ICONS] || ACTION_ICONS.default;
  const style = PRIORITY_STYLES[nextAction.priority as keyof typeof PRIORITY_STYLES] || PRIORITY_STYLES.low;
  const IndicatorIcon = style.indicator;

  return (
    <div className={`rounded-2xl border-2 ${style.border} ${style.bg} p-6 shadow-lg ${className}`}>
      {/* Header */}
      <div className="flex items-center gap-3 mb-4">
        <div className={`flex h-12 w-12 items-center justify-center rounded-2xl ${style.icon} shadow-sm`}>
          <IconComponent className={`h-6 w-6 ${style.iconColor}`} />
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <p className="text-sm text-slate-900" style={{ fontWeight: 800 }}>
              Recommended Next Step
            </p>
            <IndicatorIcon className={`h-4 w-4 ${style.indicatorColor}`} />
          </div>
          <p className="text-xs text-slate-600">
            {nextAction.priority === 'high' ? 'High Priority' : 
             nextAction.priority === 'medium' ? 'Suggested' : 
             'When you\'re ready'}
          </p>
        </div>
      </div>

      {/* Content */}
      <div className="mb-5">
        <h3 className="text-base text-slate-900 mb-2" style={{ fontWeight: 700 }}>
          {nextAction.title}
        </h3>
        <p className="text-sm text-slate-600 leading-relaxed">
          {nextAction.description}
        </p>
      </div>

      {/* Action Button */}
      <Link href={nextAction.url}>
        <Button 
          className={`w-full h-12 rounded-2xl ${style.button} border-0 shadow-brand hover:shadow-xl hover:scale-105 transition-all duration-300 gap-2 group`}
          style={{ fontWeight: 700 }}
        >
          <IconComponent className="h-5 w-5" />
          {nextAction.type === 'assessment' ? 'Take Assessment' :
           nextAction.type === 'mood' ? 'Log Mood' :
           nextAction.type === 'chat' ? 'Start Chat' :
           nextAction.type === 'support' ? 'Find Therapist' :
           'Get Started'}
          <ArrowRight className="h-5 w-5 group-hover:translate-x-1 transition-transform" />
        </Button>
      </Link>

      {/* Priority Indicator */}
      {nextAction.priority === 'high' && (
        <div className="mt-3 flex items-center gap-2 text-xs text-red-700">
          <AlertTriangle className="h-3 w-3" />
          <span style={{ fontWeight: 600 }}>
            This action is recommended based on your current wellness indicators
          </span>
        </div>
      )}
    </div>
  );
}