"use client";

import { Stethoscope, ShieldAlert, Users, BarChart3 } from "lucide-react";

const QUICK_ACTIONS = [
  { 
    title: "Review Doctors", 
    href: "/admin/doctors", 
    icon: Stethoscope, 
    color: "bg-teal-500", 
    desc: "Verify new applications" 
  },
  { 
    title: "Crisis Management", 
    href: "/admin/crisis", 
    icon: ShieldAlert, 
    color: "bg-red-500", 
    desc: "Handle urgent cases" 
  },
  { 
    title: "User Management", 
    href: "/admin/users", 
    icon: Users, 
    color: "bg-blue-500", 
    desc: "Manage user accounts" 
  },
  { 
    title: "Analytics", 
    href: "/admin/analytics", 
    icon: BarChart3, 
    color: "bg-purple-500", 
    desc: "View detailed reports" 
  },
];

export function QuickActionsGrid() {
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      {QUICK_ACTIONS.map((action) => {
        const IconComponent = action.icon;
        return (
          <a
            key={action.title}
            href={action.href}
            className="group p-6 bg-white rounded-2xl border-2 border-slate-200 hover:border-primary hover:shadow-lg transition-all duration-300"
          >
            <div className="flex items-start gap-4">
              <div className={`flex h-12 w-12 items-center justify-center rounded-2xl ${action.color} group-hover:scale-110 transition-transform`}>
                <IconComponent className="h-6 w-6 text-white" />
              </div>
              <div className="flex-1">
                <h3 className="text-sm text-slate-900 mb-1" style={{ fontWeight: 700 }}>
                  {action.title}
                </h3>
                <p className="text-xs text-slate-500">{action.desc}</p>
              </div>
            </div>
          </a>
        );
      })}
    </div>
  );
}

export default QuickActionsGrid;
