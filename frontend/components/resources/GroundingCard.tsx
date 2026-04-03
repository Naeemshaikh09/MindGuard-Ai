import { Hand } from "lucide-react";

export default function GroundingCard() {
  return (
    <div className="rounded-[2rem] border border-border/70 bg-white/85 p-6 soft-shadow">
      <div className="mb-5 inline-flex items-center gap-2 rounded-full bg-accent px-4 py-2 text-sm text-accent-foreground">
        <Hand className="h-4 w-4" />
        Grounding support
      </div>

      <h3 className="text-xl font-semibold tracking-tight">
        5–4–3–2–1 grounding method
      </h3>

      <p className="mt-3 text-sm leading-7 text-muted-foreground">
        If your thoughts feel scattered or overwhelming, grounding can help bring attention
        back to the present moment without pressure.
      </p>

      <div className="mt-6 space-y-3">
        <div className="rounded-2xl border border-border bg-muted/30 px-4 py-3 text-sm">
          <span className="font-medium">5 things</span> you can see
        </div>
        <div className="rounded-2xl border border-border bg-muted/30 px-4 py-3 text-sm">
          <span className="font-medium">4 things</span> you can touch
        </div>
        <div className="rounded-2xl border border-border bg-muted/30 px-4 py-3 text-sm">
          <span className="font-medium">3 things</span> you can hear
        </div>
        <div className="rounded-2xl border border-border bg-muted/30 px-4 py-3 text-sm">
          <span className="font-medium">2 things</span> you can smell
        </div>
        <div className="rounded-2xl border border-border bg-muted/30 px-4 py-3 text-sm">
          <span className="font-medium">1 thing</span> you can taste
        </div>
      </div>
    </div>
  );
}