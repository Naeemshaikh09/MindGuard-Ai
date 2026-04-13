"use client";
// AdminSidebar — role-aware navigation
// Spec: admin-console/design.md — AdminSidebar Navigation Structure
import Link from "next/link";
import { usePathname } from "next/navigation";
import RoleGuard from "./RoleGuard";
import {
  LayoutDashboard, Stethoscope, Users, CalendarDays,
  MessageSquareWarning, Bot, Bell, DollarSign, Server, ScrollText,
} from "lucide-react";

const NAV_ITEMS = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard, roles: ["*"] },
  { href: "/admin/doctors", label: "Doctor Verification", icon: Stethoscope, roles: ["super_admin", "verification_admin", "developer_ops"] },
  { href: "/admin/users", label: "User Management", icon: Users, roles: ["super_admin", "support_admin", "developer_ops"] },
  { href: "/admin/bookings", label: "Bookings & Sessions", icon: CalendarDays, roles: ["super_admin", "support_admin", "finance_admin", "developer_ops"] },
  { href: "/admin/moderation", label: "Moderation", icon: MessageSquareWarning, roles: ["super_admin", "moderation_admin", "developer_ops"] },
  { href: "/admin/ai", label: "AI Operations", icon: Bot, roles: ["super_admin", "developer_ops"] },
  { href: "/admin/notifications", label: "Notifications", icon: Bell, roles: ["super_admin", "support_admin", "developer_ops"] },
  { href: "/admin/finance", label: "Revenue & Finance", icon: DollarSign, roles: ["super_admin", "finance_admin", "developer_ops"] },
  { href: "/admin/system", label: "System Health", icon: Server, roles: ["super_admin", "developer_ops"] },
  { href: "/admin/audit", label: "Audit Logs", icon: ScrollText, roles: ["super_admin", "developer_ops"] },
];

export default function AdminSidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-56 shrink-0 border-r border-slate-200 bg-white min-h-screen hidden md:flex flex-col py-6 px-3 gap-1">
      <p className="px-3 mb-3 text-[10px] text-slate-400 uppercase tracking-widest" style={{ fontWeight: 700 }}>
        Admin Console
      </p>
      {NAV_ITEMS.map(({ href, label, icon: Icon, roles }) => {
        const item = (
          <Link
            key={href}
            href={href}
            className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs transition-colors ${
              pathname === href
                ? "bg-violet-50 text-violet-700"
                : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
            }`}
            style={{ fontWeight: pathname === href ? 700 : 500 }}
            data-testid={`admin-nav-${label.toLowerCase().replace(/\s+/g, "-")}`}
          >
            <Icon className="h-4 w-4 shrink-0" />
            {label}
          </Link>
        );

        if (roles[0] === "*") return item;
        return (
          <RoleGuard key={href} requiredRoles={roles}>
            {item}
          </RoleGuard>
        );
      })}
    </aside>
  );
}
