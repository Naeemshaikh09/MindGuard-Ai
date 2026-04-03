type JournalInsightCardProps = {
  dominantEmotion: string;
  themes: string[];
  suggestion: string;
};

export default function JournalInsightCard({
  dominantEmotion,
  themes,
  suggestion,
}: JournalInsightCardProps) {
  return (
    <div className="rounded-[2rem] border border-border/70 bg-white/85 p-6 soft-shadow">
      <h3 className="text-lg font-semibold tracking-tight">
        Reflection insight
      </h3>

      <div className="mt-5 space-y-5">
        <div>
          <p className="text-xs uppercase tracking-wide text-muted-foreground">
            Dominant emotional tone
          </p>
          <p className="mt-2 text-base font-medium capitalize text-foreground">
            {dominantEmotion}
          </p>
        </div>

        <div>
          <p className="text-xs uppercase tracking-wide text-muted-foreground">
            Noticed themes
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {themes.map((theme) => (
              <span
                key={theme}
                className="rounded-full border border-border bg-muted/50 px-3 py-1 text-xs font-medium text-foreground"
              >
                {theme}
              </span>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-primary/15 bg-primary/5 p-4">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">
            Gentle next step
          </p>
          <p className="mt-2 text-sm leading-7 text-foreground">{suggestion}</p>
        </div>
      </div>
    </div>
  );
}