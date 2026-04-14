"use client";

// Handles both emoji avatars (legacy) and URL-based avatars (dicebear/photo)
export default function AvatarDisplay({
  avatar,
  name,
  size = "md",
  className = "",
}: {
  avatar?: string;
  name?: string;
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
}) {
  const sizeMap = {
    xs: "h-6 w-6 text-xs",
    sm: "h-8 w-8 text-sm",
    md: "h-10 w-10 text-base",
    lg: "h-14 w-14 text-xl",
  };

  const isUrl = avatar && (avatar.startsWith("http://") || avatar.startsWith("https://") || avatar.startsWith("data:image/"));
  const fallback = name?.charAt(0)?.toUpperCase() || "?";

  return (
    <div className={`shrink-0 overflow-hidden rounded-xl bg-slate-100 flex items-center justify-center ${sizeMap[size]} ${className}`}>
      {isUrl ? (
        <img src={avatar} alt={name || "avatar"} className="h-full w-full object-cover" loading="lazy" />
      ) : avatar ? (
        <span>{avatar}</span>
      ) : (
        <span className="text-slate-400" style={{ fontWeight: 700 }}>{fallback}</span>
      )}
    </div>
  );
}
