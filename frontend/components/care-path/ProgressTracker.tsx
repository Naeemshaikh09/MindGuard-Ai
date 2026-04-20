"use client";

import { useState } from "react";
import { CheckCircle2, Circle, Plus, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import api from "@/lib/api";
import { toast } from "@/lib/toast";

type ProgressEntry = {
  action: string;
  notes: string;
  completedAt: string;
};

type ProgressTrackerProps = {
  recommendationType: string;
  progress?: ProgressEntry[];
  onUpdate?: () => void;
};

const MILESTONE_TEMPLATES: Record<string, string[]> = {
  ai_self_help: [
    "Started daily AI chat sessions",
    "Completed mood tracking for 7 days",
    "Practiced recommended coping strategies",
    "Noticed improvement in mood patterns",
  ],
  counselor: [
    "Booked first counseling session",
    "Attended first session",
    "Completed 3 sessions",
    "Practicing techniques learned",
  ],
  psychologist: [
    "Booked first therapy session",
    "Attended initial assessment",
    "Started regular therapy sessions",
    "Seeing progress in treatment goals",
  ],
  clinical_psychologist: [
    "Booked clinical assessment",
    "Completed comprehensive evaluation",
    "Started treatment plan",
    "Following through with recommendations",
  ],
  psychiatrist: [
    "Scheduled psychiatric consultation",
    "Completed medication evaluation",
    "Started prescribed treatment",
    "Regular follow-up appointments",
  ],
  urgent_support: [
    "Contacted crisis helpline",
    "Connected with emergency support",
    "Scheduled urgent appointment",
    "Receiving immediate care",
  ],
};

export default function ProgressTracker({
  recommendationType,
  progress = [],
  onUpdate,
}: ProgressTrackerProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [action, setAction] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const milestones = MILESTONE_TEMPLATES[recommendationType] || MILESTONE_TEMPLATES.ai_self_help;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!action.trim()) {
      toast.error("Please enter an action");
      return;
    }

    setSubmitting(true);
    try {
      await api.post("/care-path/progress", {
        action: action.trim(),
        notes: notes.trim(),
      });
      
      toast.success("Progress tracked successfully!");
      setAction("");
      setNotes("");
      setShowAddForm(false);
      
      if (onUpdate) {
        onUpdate();
      }
    } catch (error) {
      toast.error("Failed to track progress");
    } finally {
      setSubmitting(false);
    }
  };

  const quickAddMilestone = async (milestone: string) => {
    setSubmitting(true);
    try {
      await api.post("/care-path/progress", {
        action: milestone,
        notes: "",
      });
      
      toast.success("Milestone completed!");
      
      if (onUpdate) {
        onUpdate();
      }
    } catch (error) {
      toast.error("Failed to track milestone");
    } finally {
      setSubmitting(false);
    }
  };

  const completedActions = new Set(progress.map(p => p.action.toLowerCase()));

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm text-slate-900" style={{ fontWeight: 700 }}>
            Progress Tracker
          </h3>
          <p className="text-xs text-slate-500">
            Track your journey and celebrate milestones
          </p>
        </div>
        <Button
          onClick={() => setShowAddForm(!showAddForm)}
          size="sm"
          variant="outline"
          className="h-8 rounded-lg px-3 text-xs"
        >
          <Plus className="mr-1 h-3 w-3" />
          Add Progress
        </Button>
      </div>

      {/* Add Progress Form */}
      {showAddForm && (
        <form onSubmit={handleSubmit} className="card p-4 space-y-3">
          <div>
            <label className="mb-1.5 block text-xs text-slate-700" style={{ fontWeight: 600 }}>
              What did you accomplish?
            </label>
            <input
              type="text"
              value={action}
              onChange={(e) => setAction(e.target.value)}
              placeholder="e.g., Attended first therapy session"
              className="h-9 w-full rounded-lg border border-slate-200 px-3 text-sm"
              disabled={submitting}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs text-slate-700" style={{ fontWeight: 600 }}>
              Notes (optional)
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="How did it go? Any insights?"
              rows={3}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              disabled={submitting}
            />
          </div>
          <div className="flex gap-2">
            <Button
              type="submit"
              disabled={submitting}
              className="h-8 flex-1 rounded-lg text-xs gradient-brand border-0"
              style={{ fontWeight: 700 }}
            >
              {submitting ? "Saving..." : "Save Progress"}
            </Button>
            <Button
              type="button"
              onClick={() => setShowAddForm(false)}
              variant="outline"
              className="h-8 rounded-lg px-4 text-xs"
            >
              Cancel
            </Button>
          </div>
        </form>
      )}

      {/* Suggested Milestones */}
      <div className="card p-4">
        <div className="mb-3 flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-amber-500" />
          <p className="text-xs text-slate-700" style={{ fontWeight: 700 }}>
            Suggested Milestones
          </p>
        </div>
        <div className="space-y-2">
          {milestones.map((milestone, index) => {
            const isCompleted = completedActions.has(milestone.toLowerCase());
            return (
              <button
                key={index}
                onClick={() => !isCompleted && quickAddMilestone(milestone)}
                disabled={isCompleted || submitting}
                className={`flex w-full items-center gap-3 rounded-lg border p-3 text-left transition-all ${
                  isCompleted
                    ? "border-emerald-200 bg-emerald-50 cursor-default"
                    : "border-slate-200 bg-white hover:border-primary/30 hover:bg-primary/5 cursor-pointer"
                }`}
              >
                {isCompleted ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                ) : (
                  <Circle className="h-4 w-4 shrink-0 text-slate-300" />
                )}
                <span
                  className={`text-xs ${
                    isCompleted ? "text-emerald-800 line-through" : "text-slate-700"
                  }`}
                  style={{ fontWeight: isCompleted ? 600 : 500 }}
                >
                  {milestone}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Progress History */}
      {progress.length > 0 && (
        <div className="card p-4">
          <p className="mb-3 text-xs text-slate-700" style={{ fontWeight: 700 }}>
            Your Progress ({progress.length})
          </p>
          <div className="space-y-3">
            {progress.slice(0, 5).map((entry, index) => (
              <div key={index} className="flex gap-3">
                <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-100">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                </div>
                <div className="flex-1">
                  <p className="text-xs text-slate-900" style={{ fontWeight: 600 }}>
                    {entry.action}
                  </p>
                  {entry.notes && (
                    <p className="mt-0.5 text-xs text-slate-500">{entry.notes}</p>
                  )}
                  <p className="mt-1 text-[10px] text-slate-400">
                    {new Date(entry.completedAt).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </p>
                </div>
              </div>
            ))}
          </div>
          {progress.length > 5 && (
            <p className="mt-3 text-center text-xs text-slate-400">
              +{progress.length - 5} more entries
            </p>
          )}
        </div>
      )}

      {/* Encouragement */}
      {progress.length === 0 && (
        <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-center">
          <p className="text-xs text-blue-800">
            Start tracking your progress to stay motivated and see how far you've come! 🌟
          </p>
        </div>
      )}
    </div>
  );
}
