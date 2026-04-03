// Item 16: Relative timestamps — "just now", "2 min ago", "3 hrs ago"
export function timeAgo(dateStr: string): string {
  const now = Date.now();
  const then = new Date(dateStr).getTime();
  const diff = Math.floor((now - then) / 1000); // seconds

  if (diff < 30) return "just now";
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;

  return new Date(dateStr).toLocaleDateString("en-IN", {
    day: "numeric", month: "short",
  });
}

// Format for chat: "2:30 PM" or "just now"
export function chatTime(dateStr?: string): string {
  if (!dateStr) return "";
  const then = new Date(dateStr);
  const diff = Math.floor((Date.now() - then.getTime()) / 1000);
  if (diff < 60) return "just now";
  return then.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
}
