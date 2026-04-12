"use client";
// AdminAuthGuard — wraps all /admin routes
// Spec: admin-console/design.md — AdminAuthGuard Logic
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getStoredUser } from "@/lib/storage";

const ADMIN_ROLES = new Set([
  "admin", "super_admin", "verification_admin",
  "support_admin", "moderation_admin", "finance_admin", "developer_ops", "developer",
]);

export default function AdminAuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const user = getStoredUser();
    if (!user) { router.replace("/login"); return; }
    if (!ADMIN_ROLES.has(user.role)) { router.replace("/unauthorized"); return; }
    setReady(true);
  }, [router]);

  if (!ready) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-50">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-violet-500 border-t-transparent" />
      </div>
    );
  }

  return <>{children}</>;
}
