type EmotionBreakdownProps = {
  emotions: {
    joy: number;
    sadness: number;
    anger: number;
    fear: number;
    neutral: number;
  };
};

const emotionStyles = [
  { key: "joy", label: "Joy", color: "bg-emerald-400" },
  { key: "sadness", label: "Sadness", color: "bg-sky-400" },
  { key: "anger", label: "Anger", color: "bg-rose-400" },
  { key: "fear", label: "Fear / Anxiety", color: "bg-amber-400" },
  { key: "neutral", label: "Neutral", color: "bg-slate-400" },
] as const;

export default function EmotionBreakdown({ emotions }: EmotionBreakdownProps) {
  return (
    <div className="rounded-[2rem] border border-border/70 bg-white/85 p-6 soft-shadow">
      <h3 className="text-lg font-semibold tracking-tight">Emotion breakdown</h3>
      <p className="mt-2 text-sm leading-7 text-muted-foreground">
        This reflection is presented gently and should be viewed as a supportive interpretation,
        not a fixed conclusion.
      </p>

      <div className="mt-6 space-y-4">
        {emotionStyles.map((emotion) => {
          const rawValue = emotions[emotion.key];
          const percent = Math.round(rawValue * 100);

          return (
            <div key={emotion.key}>
              <div className="mb-2 flex items-center justify-between text-sm">
                <span className="font-medium text-foreground">{emotion.label}</span>
                <span className="text-muted-foreground">{percent}%</span>
              </div>
              <div className="h-3 overflow-hidden rounded-full bg-muted">
                <div
                  className={`h-full rounded-full ${emotion.color}`}
                  style={{ width: `${percent}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}