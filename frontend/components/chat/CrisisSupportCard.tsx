"use client";

/**
 * CrisisSupportCard — shown inside ChatWindow when crisis is detected.
 * Replaces the old placeholder with real, actionable crisis resources.
 * Per design.md §6: CrisisBanner expanded variant in the message area.
 */

import CrisisBanner from "@/components/common/CrisisBanner";

interface CrisisSupportCardProps {
  onDismiss?: () => void;
}

export default function CrisisSupportCard({ onDismiss }: CrisisSupportCardProps) {
  return <CrisisBanner variant="expanded" onDismiss={onDismiss} />;
}
