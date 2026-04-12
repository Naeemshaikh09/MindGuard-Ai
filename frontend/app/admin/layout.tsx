// Admin layout — wraps all /admin/* pages
// Spec: admin-console/design.md — AdminLayout component
import AdminAuthGuard from "./components/AdminAuthGuard";
import AdminSidebar from "./components/AdminSidebar";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <AdminAuthGuard>
      <div className="flex min-h-screen bg-slate-50">
        <AdminSidebar />
        <main className="flex-1 overflow-auto">
          {/* Environment badge */}
          {process.env.NODE_ENV !== "production" && (
            <div
              className={`w-full py-1 text-center text-[10px] font-bold tracking-widest uppercase ${
                process.env.NODE_ENV === "development"
                  ? "bg-amber-400 text-amber-900"
                  : "bg-blue-500 text-white"
              }`}
              data-testid="admin-env-badge"
            >
              {process.env.NODE_ENV} environment
            </div>
          )}
          <div className="p-6">{children}</div>
        </main>
      </div>
    </AdminAuthGuard>
  );
}
