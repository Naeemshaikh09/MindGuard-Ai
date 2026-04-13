// Admin layout — wraps all /admin/* pages
// Spec: admin-console/design.md — AdminLayout component
import AdminAuthGuard from "./components/AdminAuthGuard";
import AdminSidebar from "./components/AdminSidebar";
import AdminNotificationTray from "./components/AdminNotificationTray";
import EnvBadge from "./components/EnvBadge";
import AdminTotpGate from "./components/AdminTotpGate";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <AdminAuthGuard>
      <AdminTotpGate>
        <div className="flex min-h-screen bg-slate-50">
          <AdminSidebar />
          <main className="flex-1 overflow-auto">
            {/* Top bar with env badge + notification tray */}
            <div className="sticky top-0 z-40 flex items-center justify-between border-b border-slate-200 bg-white px-4 py-2">
              <div className="flex items-center gap-2">
                <EnvBadge />
                <span className="text-xs text-slate-500" style={{ fontWeight: 600 }}>Admin Console</span>
              </div>
              <AdminNotificationTray />
            </div>
            <div className="p-6">{children}</div>
          </main>
        </div>
      </AdminTotpGate>
    </AdminAuthGuard>
  );
}
