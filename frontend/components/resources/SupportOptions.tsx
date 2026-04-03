import Link from "next/link";
import { BookHeart, Bot, NotebookPen, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function SupportOptions() {
  return (
    <div className="rounded-[2rem] border border-border/70 bg-white/85 p-6 soft-shadow">
      <h3 className="text-xl font-semibold tracking-tight">
        Ways to continue gently
      </h3>

      <p className="mt-3 text-sm leading-7 text-muted-foreground">
        Support doesn’t always need to be urgent. Sometimes the most helpful next step is simply
        choosing one calm action that feels manageable.
      </p>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-border/70 bg-muted/40 p-4">
          <Bot className="mb-3 h-5 w-5 text-primary" />
          <h4 className="text-sm font-semibold">Talk to AI support</h4>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Use the chat experience to slow down and name what feels active right now.
          </p>
        </div>

        <div className="rounded-2xl border border-border/70 bg-muted/40 p-4">
          <NotebookPen className="mb-3 h-5 w-5 text-primary" />
          <h4 className="text-sm font-semibold">Write a journal reflection</h4>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Journaling can make emotional patterns easier to notice without pressure.
          </p>
        </div>

        <div className="rounded-2xl border border-border/70 bg-muted/40 p-4">
          <BookHeart className="mb-3 h-5 w-5 text-primary" />
          <h4 className="text-sm font-semibold">Use grounding exercises</h4>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Support your nervous system with small, calm, present-focused actions.
          </p>
        </div>

        <div className="rounded-2xl border border-border/70 bg-muted/40 p-4">
          <ShieldCheck className="mb-3 h-5 w-5 text-primary" />
          <h4 className="text-sm font-semibold">Reach for human support</h4>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            If needed, trusted people and professional services remain important pathways.
          </p>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap gap-4">
        <Link href="/chat">
          <Button className="rounded-full px-6">Open AI Support</Button>
        </Link>
        <Link href="/journal">
          <Button variant="outline" className="rounded-full px-6">
            Open Journal
          </Button>
        </Link>
      </div>
    </div>
  );
}