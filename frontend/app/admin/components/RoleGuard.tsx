"use client";
// RoleGuard — renders children only if current operator role matches
// Spec: admin-console/design.md — RoleGuard Usage Pattern
// Hidden entirely (not disabled) when role doesn't match.
import { getStoredUser } from "@/lib/storage";

const ROLE_ALIASES: Record<string, string> = {
  admin: "super_admin",
  developer: "developer_ops",
};

interface RoleGuardProps {
  requiredRoles: string[];
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

export default function RoleGuard({ requiredRoles, children, fallback = null }: RoleGuardProps) {
  const user = getStoredUser();
  if (!user) return <>{fallback}</>;

  const role = ROLE_ALIASES[user.role] ?? user.role;
  if (role === "super_admin" || requiredRoles.includes(role)) {
    return <>{children}</>;
  }
  return <>{fallback}</>;
}
