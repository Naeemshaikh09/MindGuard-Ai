import { getEmotionMeta } from "@/lib/chat-data";

type EmotionBadgeProps = {
  emotion: string;
};

export default function EmotionBadge({ emotion }: EmotionBadgeProps) {
  const meta = getEmotionMeta(emotion);

  return (
    <div
      className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium ${meta.color}`}
    >
      {meta.label}
    </div>
  );
}