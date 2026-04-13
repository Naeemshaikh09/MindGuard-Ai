"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html>
      <body>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: "100vh", fontFamily: "sans-serif" }}>
          <h2 style={{ fontSize: "1.25rem", fontWeight: 700, color: "#1e293b" }}>Something went wrong</h2>
          <p style={{ color: "#64748b", marginTop: "0.5rem", fontSize: "0.875rem" }}>{error?.message || "An unexpected error occurred."}</p>
          <button
            onClick={reset}
            style={{ marginTop: "1rem", padding: "0.5rem 1.25rem", background: "#6c63ff", color: "white", border: "none", borderRadius: "0.75rem", cursor: "pointer", fontWeight: 600 }}
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
