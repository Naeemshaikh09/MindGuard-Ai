// v2 arch: SSR layout for /doctors — provides SEO metadata while page remains CSR
// This is the Next.js App Router pattern for adding metadata to "use client" pages
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Find a Therapist in India | MindGuard AI",
  description: "Connect with verified mental health professionals in India. Book sessions with counselors, psychologists, and psychiatrists. PHQ-9 & GAD-7 assessments included.",
  keywords: ["therapist India", "online counseling", "mental health", "psychologist", "psychiatrist", "MindGuard"],
  openGraph: {
    title: "Find a Therapist in India | MindGuard AI",
    description: "Connect with verified mental health professionals. Book online therapy sessions.",
    type: "website",
  },
};

export default function DoctorsLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
