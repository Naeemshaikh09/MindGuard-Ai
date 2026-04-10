// v2 arch: SSR layout for /doctors/[id] — provides SEO metadata while page remains CSR
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Therapist Profile | MindGuard AI",
  description: "View therapist profile, qualifications, availability and book a session on MindGuard AI — India's mental wellness platform.",
  openGraph: {
    title: "Book a Therapy Session | MindGuard AI",
    description: "Verified mental health professional. Book an online session today.",
    type: "profile",
  },
};

export default function DoctorProfileLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
