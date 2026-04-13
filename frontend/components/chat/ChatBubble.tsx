"use client";

import { memo } from "react";
import { Mic } from "lucide-react";
import EmotionBadge from "./EmotionBadge";
import { chatTime } from "@/lib/timeAgo";
import { getStoredUser } from "@/lib/storage";

type ChatBubbleProps = {
  role: "user" | "assistant";
  content: string;
  emotion: string;
  timestamp: string;
  isVoice?: boolean;
  streaming?: boolean;
};

// Read user avatar once at module level — avoids repeated localStorage reads per bubble render.
// Safe because avatar only changes on profile update.
// Call bustAvatarCache() after a profile update to force a fresh read on next render.
let _cachedAvatar: string | null = null;
let _avatarLoaded = false;

export function bustAvatarCache() {
  _avatarLoaded = false;
  _cachedAvatar = null;
}

function getUserAvatar(): string | null {
  if (typeof window === "undefined") return null;
  if (!_avatarLoaded) {
    _cachedAvatar = getStoredUser()?.avatar ?? null;
    _avatarLoaded = true;
  }
  return _cachedAvatar;
}

// Max characters to render per bubble — prevents layout explosion from very long AI responses
const MAX_RENDER_LENGTH = 4000;

function renderContent(text: string) {
  // Cap content length — truncate with indicator if over limit
  const safe = text.length > MAX_RENDER_LENGTH
    ? text.slice(0, MAX_RENDER_LENGTH) + "…"
    : text;

  return safe.split("\n").map((line, i, arr) => {
    const parts = line.split(/(\*\*[^*]+\*\*)/g).map((part, j) =>
      part.startsWith("**") && part.endsWith("**") ? (
        <strong key={j} className="font-semibold">
          {part.slice(2, -2)}
        </strong>
      ) : (
        <span key={j}>{part}</span>
      )
    );
    return (
      <span key={i}>
        {parts}
        {i < arr.length - 1 && <br />}
      </span>
    );
  });
}

const ChatBubble = memo(function ChatBubble({
  role,
  content,
  emotion,
  timestamp,
  isVoice,
  streaming,
}: ChatBubbleProps) {
  const isUser = role === "user";
  const userAvatar = getUserAvatar();
  const isAvatarUrl =
    userAvatar &&
    (userAvatar.startsWith("http://") || userAvatar.startsWith("https://"));

  return (
    <div className={`flex items-end gap-2.5 ${isUser ? "justify-end" : "justify-start"}`}>
      {/* AI avatar */}
      {!isUser && (
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary/20 to-indigo-100 text-sm shadow-sm">
          🧠
        </div>
      )}

      <div className={`flex max-w-[78%] flex-col gap-1.5 ${isUser ? "items-end" : "items-start"}`}>
        {/* Only show emotion badge for non-neutral AI messages */}
        {!isUser && emotion !== "neutral" && <EmotionBadge emotion={emotion} />}

        <div
          className={`relative rounded-[1.5rem] px-4 py-3 text-sm leading-relaxed shadow-sm ${
            isUser
              ? "rounded-br-sm bg-gradient-to-br from-primary to-indigo-600 text-white"
              : "rounded-bl-sm border border-slate-100 bg-white text-slate-800"
          }`}
        >
          {renderContent(content)}
          {/* Blinking cursor while streaming */}
          {streaming && (
            <span className="ml-0.5 inline-block h-3.5 w-0.5 animate-pulse bg-current opacity-70 align-middle" aria-hidden="true" />
          )}
        </div>

        <div
          className={`flex items-center gap-1.5 px-1 ${isUser ? "flex-row-reverse" : "flex-row"}`}
        >
          <span className="text-[10px] font-medium text-slate-400">
            {chatTime(timestamp)}
          </span>
          {isVoice && (
            <span className="flex items-center gap-0.5 rounded-full bg-violet-50 px-1.5 py-0.5 text-[10px] font-bold text-violet-500">
              <Mic className="h-2.5 w-2.5" /> voice
            </span>
          )}
        </div>
      </div>

      {/* User avatar */}
      {isUser && (
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl overflow-hidden bg-gradient-to-br from-primary to-indigo-600 shadow-sm">
          {isAvatarUrl ? (
            <img src={userAvatar!} alt="you" className="h-full w-full object-cover" />
          ) : userAvatar ? (
            <span className="text-sm">{userAvatar}</span>
          ) : (
            <span className="text-[10px] font-black text-white">You</span>
          )}
        </div>
      )}
    </div>
  );
});

export default ChatBubble;
