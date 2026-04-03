import { HeartHandshake, MoonStar, NotebookPen, Sparkles } from "lucide-react";

export default function SupportPanel() {
  return (
    <div className="space-y-4">
      <div className="rounded-[2rem] border border-border/70 bg-white/85 p-6 soft-shadow">
        <h3 className="text-lg font-semibold tracking-tight">Conversation support</h3>
        <p className="mt-3 text-sm leading-7 text-muted-foreground">
          The AI is designed to respond gently, acknowledge emotions, and offer safe next steps
          without sounding clinical or dismissive.
        </p>
      </div>

      <div className="rounded-[2rem] border border-border/70 bg-white/85 p-6 soft-shadow">
        <h3 className="text-lg font-semibold tracking-tight">Helpful next actions</h3>

        <div className="mt-5 space-y-3">
          <div className="flex items-start gap-3 rounded-2xl bg-muted/40 p-4">
            <MoonStar className="mt-1 h-4 w-4 text-primary" />
            <div>
              <p className="text-sm font-medium">Try a calming check-in</p>
              <p className="text-xs leading-6 text-muted-foreground">
                Slow the pace and focus on what feels most active right now.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-2xl bg-muted/40 p-4">
            <NotebookPen className="mt-1 h-4 w-4 text-primary" />
            <div>
              <p className="text-sm font-medium">Write a journal reflection</p>
              <p className="text-xs leading-6 text-muted-foreground">
                A short written reflection can help surface hidden emotional patterns.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-2xl bg-muted/40 p-4">
            <HeartHandshake className="mt-1 h-4 w-4 text-primary" />
            <div>
              <p className="text-sm font-medium">Access support resources</p>
              <p className="text-xs leading-6 text-muted-foreground">
                Support pathways are available if you need more than conversation.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-2xl bg-muted/40 p-4">
            <Sparkles className="mt-1 h-4 w-4 text-primary" />
            <div>
              <p className="text-sm font-medium">Stay with one feeling at a time</p>
              <p className="text-xs leading-6 text-muted-foreground">
                The platform is designed to adapt gently to your pace.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}