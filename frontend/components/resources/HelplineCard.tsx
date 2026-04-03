import { PhoneCall, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function HelplineCard() {
  return (
    <div className="rounded-[2rem] border border-rose-200 bg-rose-50 p-6 soft-shadow">
      <div className="mb-5 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm text-rose-700">
        <ShieldAlert className="h-4 w-4" />
        Immediate support resources
      </div>

      <h3 className="text-xl font-semibold tracking-tight">
        If things feel too heavy, support should be easy to reach
      </h3>

      <p className="mt-3 text-sm leading-7 text-muted-foreground">
        These support pathways should be easy to access whenever the experience becomes
        emotionally intense or difficult to manage alone.
      </p>

      <div className="mt-6 space-y-3">
        <div className="rounded-2xl border border-white bg-white px-4 py-3 text-sm">
          <span className="font-medium">iCall</span> — 9152987821
        </div>
        <div className="rounded-2xl border border-white bg-white px-4 py-3 text-sm">
          <span className="font-medium">Vandrevala Foundation</span> — 1860-2662-345
        </div>
        <div className="rounded-2xl border border-white bg-white px-4 py-3 text-sm">
          <span className="font-medium">NIMHANS</span> — 080-46110007
        </div>
        <div className="rounded-2xl border border-white bg-white px-4 py-3 text-sm">
          <span className="font-medium">Emergency</span> — 112
        </div>
      </div>

      <div className="mt-6">
        <Button className="rounded-full px-6">
          <PhoneCall className="mr-2 h-4 w-4" />
          View support actions
        </Button>
      </div>
    </div>
  );
}