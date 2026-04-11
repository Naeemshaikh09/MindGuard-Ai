"use client";

import { Info } from "lucide-react";
import { memo, useState } from "react";
import Link from "next/link";

type InsightCardProps = { phq9: any; gad7: any };

const InsightCard = memo(function InsightCard({ phq9, gad7 }: InsightCardProps) {
  const [showInfo, setShowInfo] = useState(false);

  return (
    <div data-testid="insight-card" className="rounded-2xl border border-white bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between mb-3">
        <p className="text-sm font-bold text-slate-700">Assessments</p>
        <button onClick={() => setShowInfo(v => !v)} className="text-slate-400 hover:text-primary transition-colors">
          <Info className="h-4 w-4" />
        </button>
      </div>

      {showInfo && (
        <p className="mb-3 rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-500">
          PHQ-9 screens for depression (0–27). GAD-7 screens for anxiety (0–21). Lower is better.
        </p>
      )}

      <div className="grid grid-cols-2 gap-2">
        {/* PHQ-9 */}
        <div className={`rounded-xl p-3 ${phq9 ? "bg-primary/5 border border-primary/10" : "bg-slate-50 border border-slate-100"}`}>
          <p className="text-[10px] font-bold uppercase tracking-wider text-primary/60 mb-1">PHQ-9</p>
          {phq9 ? (
            <div className="flex items-end justify-between">
              <span className="text-sm font-bold text-slate-800 capitalize">{phq9.severity}</span>
              <span className="text-lg font-black text-primary">{phq9.score}</span>
            </div>
          ) : (
            <p className="text-xs text-slate-400">Not taken</p>
          )}
        </div>

        {/* GAD-7 */}
        <div className={`rounded-xl p-3 ${gad7 ? "bg-indigo-50 border border-indigo-100" : "bg-slate-50 border border-slate-100"}`}>
          <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-400 mb-1">GAD-7</p>
          {gad7 ? (
            <div className="flex items-end justify-between">
              <span className="text-sm font-bold text-slate-800 capitalize">{gad7.severity}</span>
              <span className="text-lg font-black text-indigo-600">{gad7.score}</span>
            </div>
          ) : (
            <p className="text-xs text-slate-400">Not taken</p>
          )}
        </div>
      </div>

      {!phq9 && !gad7 && (
        <Link href="/assessment" className="mt-3 flex items-center justify-center rounded-xl bg-primary/5 py-2 text-xs font-bold text-primary hover:bg-primary/10 transition-colors">
          Take Assessment →
        </Link>
      )}
      {(phq9 || gad7) && (
        <Link href="/assessment/results" className="mt-3 flex items-center justify-center rounded-xl bg-primary/5 py-2 text-xs font-bold text-primary hover:bg-primary/10 transition-colors">
          View Full Results →
        </Link>
      )}
    </div>
  );
});

export default InsightCard;
