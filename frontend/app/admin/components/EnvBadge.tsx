"use client";
// EnvBadge — shows current environment in admin top bar
// Must be a client component to avoid hydration mismatch with process.env
export default function EnvBadge() {
  // NEXT_PUBLIC_ vars are inlined at build time — safe for client components
  const env = process.env.NEXT_PUBLIC_APP_ENV || process.env.NODE_ENV || "development";
  if (env === "production") return null;
  return (
    <span
      className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest ${
        env === "development" ? "bg-amber-100 text-amber-800" : "bg-blue-100 text-blue-800"
      }`}
      data-testid="admin-env-badge"
    >
      {env}
    </span>
  );
}
