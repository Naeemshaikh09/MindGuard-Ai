import { AlertTriangle, PhoneCall, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function CrisisSupportCard() {
  return (
    <div className="rounded-[2rem] border border-rose-200 bg-rose-50 p-6 soft-shadow">
      <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm text-rose-700">
        <ShieldAlert className="h-4 w-4" />
        Crisis-aware support
      </div>

      <h3 className="text-xl font-semibold tracking-tight text-foreground">
        Immediate support should feel accessible and clear
      </h3>

      <p className="mt-3 text-sm leading-7 text-muted-foreground">
        If the platform detects language suggesting serious emotional distress or immediate risk,
        it should gently prioritize support options and help surface urgent resources without
        creating panic.
      </p>

      <div className="mt-5 space-y-3">
        <div className="rounded-2xl border border-white bg-white px-4 py-3 text-sm">
          <span className="font-medium">iCall</span> — 9152987821
        </div>
        <div className="rounded-2xl border border-white bg-white px-4 py-3 text-sm">
          <span className="font-medium">Vandrevala Foundation</span> — 1860-2662-345
        </div>
        <div className="rounded-2xl border border-white bg-white px-4 py-3 text-sm">
          <span className="font-medium">Emergency</span> — 112
        </div>
      </div>

      <div className="mt-5 flex flex-col gap-3 sm:flex-row">
        <Button className="rounded-full px-5">
          <PhoneCall className="mr-2 h-4 w-4" />
          Open support options
        </Button>
        <Button variant="outline" className="rounded-full px-5">
          <AlertTriangle className="mr-2 h-4 w-4" />
          View safety guidance
        </Button>
      </div>
    </div>
  );
}