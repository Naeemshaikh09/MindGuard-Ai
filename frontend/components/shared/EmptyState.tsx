'use client';

import { LucideIcon } from 'lucide-react';
import Link from 'next/link';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
  onAction?: () => void;
  secondaryActionLabel?: string;
  secondaryActionHref?: string;
  onSecondaryAction?: () => void;
  className?: string;
}

/**
 * EmptyState Component
 * 
 * Displays when there's no content to show:
 * - No bookings yet
 * - No journal entries
 * - No notifications
 * - Empty search results
 * - No mood logs
 * 
 * Features:
 * - Icon, title, description
 * - Primary and secondary actions
 * - Link or button actions
 * - Consistent empty state design
 */
export default function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  actionHref,
  onAction,
  secondaryActionLabel,
  secondaryActionHref,
  onSecondaryAction,
  className = '',
}: EmptyStateProps) {
  return (
    <div className={`flex flex-col items-center justify-center text-center py-12 px-4 ${className}`}>
      {/* Icon */}
      <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
        <Icon className="w-8 h-8 text-gray-400" />
      </div>

      {/* Title */}
      <h3 className="text-xl font-semibold text-gray-900 mb-2">{title}</h3>

      {/* Description */}
      <p className="text-gray-600 max-w-md mb-6">{description}</p>

      {/* Actions */}
      {(actionLabel || secondaryActionLabel) && (
        <div className="flex flex-col sm:flex-row items-center gap-3">
          {/* Primary action */}
          {actionLabel && (
            <>
              {actionHref ? (
                <Link
                  href={actionHref}
                  className="px-6 py-3 bg-brand-600 text-white rounded-lg font-semibold hover:bg-brand-700 transition shadow-sm"
                >
                  {actionLabel}
                </Link>
              ) : (
                <button
                  onClick={onAction}
                  className="px-6 py-3 bg-brand-600 text-white rounded-lg font-semibold hover:bg-brand-700 transition shadow-sm"
                >
                  {actionLabel}
                </button>
              )}
            </>
          )}

          {/* Secondary action */}
          {secondaryActionLabel && (
            <>
              {secondaryActionHref ? (
                <Link
                  href={secondaryActionHref}
                  className="px-6 py-3 bg-white text-gray-700 border border-gray-300 rounded-lg font-semibold hover:bg-gray-50 transition"
                >
                  {secondaryActionLabel}
                </Link>
              ) : (
                <button
                  onClick={onSecondaryAction}
                  className="px-6 py-3 bg-white text-gray-700 border border-gray-300 rounded-lg font-semibold hover:bg-gray-50 transition"
                >
                  {secondaryActionLabel}
                </button>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
