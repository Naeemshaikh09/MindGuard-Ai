"use client";

import Link from "next/link";
import {
  Calendar,
  Users,
  DollarSign,
  Settings,
  Clock,
  MessageSquare,
  FileText,
  Star,
} from "lucide-react";

interface QuickAction {
  label: string;
  href: string;
  icon: React.ReactNode;
  color: string;
  bgColor: string;
  description: string;
}

export default function QuickActions() {
  const actions: QuickAction[] = [
    {
      label: "View Schedule",
      href: "/doctor-dashboard?tab=sessions",
      icon: <Calendar className="h-5 w-5" />,
      color: "text-teal-600",
      bgColor: "bg-teal-50",
      description: "Manage your sessions",
    },
    {
      label: "My Patients",
      href: "/doctor-dashboard?tab=patients",
      icon: <Users className="h-5 w-5" />,
      color: "text-blue-600",
      bgColor: "bg-blue-50",
      description: "View patient list",
    },
    {
      label: "Earnings",
      href: "/doctor-dashboard?tab=earnings",
      icon: <DollarSign className="h-5 w-5" />,
      color: "text-emerald-600",
      bgColor: "bg-emerald-50",
      description: "Track your income",
    },
    {
      label: "Availability",
      href: "/doctor-dashboard?tab=availability",
      icon: <Clock className="h-5 w-5" />,
      color: "text-amber-600",
      bgColor: "bg-amber-50",
      description: "Set working hours",
    },
    {
      label: "Messages",
      href: "/doctor-dashboard?tab=messages",
      icon: <MessageSquare className="h-5 w-5" />,
      color: "text-violet-600",
      bgColor: "bg-violet-50",
      description: "Patient conversations",
    },
    {
      label: "Profile",
      href: "/doctor-profile",
      icon: <Settings className="h-5 w-5" />,
      color: "text-slate-600",
      bgColor: "bg-slate-50",
      description: "Edit your profile",
    },
  ];

  return (
    <div className="card overflow-hidden">
      <div className="border-b border-slate-100 bg-slate-50 px-5 py-3">
        <h3 className="text-sm text-slate-900" style={{ fontWeight: 700 }}>
          Quick Actions
        </h3>
        <p className="text-xs text-slate-500 mt-0.5">
          Common tasks and shortcuts
        </p>
      </div>

      <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3">
        {actions.map((action, index) => (
          <Link
            key={index}
            href={action.href}
            className="group flex items-start gap-3 rounded-xl border border-slate-100 p-4 hover:border-teal-200 hover:bg-teal-50/30 transition-all"
          >
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${action.bgColor} group-hover:scale-110 transition-transform`}
            >
              <div className={action.color}>{action.icon}</div>
            </div>
            <div className="flex-1 min-w-0">
              <p
                className="text-sm text-slate-900 group-hover:text-teal-700 transition-colors"
                style={{ fontWeight: 700 }}
              >
                {action.label}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                {action.description}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
