"use client";

import { AlertTriangle, X } from "lucide-react";
import { Button } from "@/components/ui/button";

export function CooldownModal({
  daysSinceLast,
  onClose,
  onContinue,
}: {
  daysSinceLast: number;
  onClose: () => void;
  onContinue: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-2xl relative">
        <div className="text-center mb-6">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-50">
            <AlertTriangle className="h-8 w-8 text-amber-500" />
          </div>
          <h3 className="text-lg text-slate-900 mb-2" style={{ fontWeight: 800 }}>
            Assessment Timing
          </h3>
          <p className="text-sm text-slate-600 leading-relaxed">
            PHQ-9 and GAD-7 are most accurate when taken at least 14 days apart. 
            You last completed this assessment{" "}
            <span className="text-slate-900" style={{ fontWeight: 700 }}>
              {daysSinceLast === 0 ? "today" : `${daysSinceLast} day${daysSinceLast === 1 ? "" : "s"} ago`}
            </span>.
          </p>
        </div>
        
        <div className="space-y-3">
          <Button 
            variant="outline" 
            onClick={onClose}
            className="w-full h-12 rounded-xl border-slate-200"
            style={{ fontWeight: 600 }}
          >
            Wait {14 - daysSinceLast} more days
          </Button>
          <Button 
            onClick={onContinue}
            className="w-full h-12 rounded-xl gradient-brand border-0 shadow-brand hover:opacity-90" 
            style={{ fontWeight: 700 }}
          >
            Continue Anyway
          </Button>
        </div>
        
        <button 
          onClick={onClose} 
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 transition-colors"
        >
          <X className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}
