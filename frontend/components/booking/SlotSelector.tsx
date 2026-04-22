"use client";

import { useMemo } from "react";
import { Clock, Sun, Sunset, Moon, TrendingUp, Zap } from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────
type TimeSlot = {
  time: string; // HH:MM format
  available: boolean;
  popularity?: "high" | "medium" | "low"; // Optional popularity indicator
  remainingSlots?: number; // Optional remaining slots count
};

type SlotSelectorProps = {
  slots: string[] | TimeSlot[]; // Simple string array or detailed slot objects
  selectedTime: string;
  onTimeSelect: (time: string) => void;
  loading?: boolean;
  groupByPeriod?: boolean; // Group slots by morning/afternoon/evening
  showPopularity?: boolean; // Show popularity indicators
  showRemaining?: boolean; // Show remaining slots count
  timezone?: string; // Display timezone
  nextAvailable?: string; // Highlight next available slot
};

// ─── Helpers ──────────────────────────────────────────────────────────────────
function getTimeSlotPeriod(time: string): "morning" | "afternoon" | "evening" {
  const hour = parseInt(time.split(":")[0]);
  if (hour < 12) return "morning";
  if (hour < 17) return "afternoon";
  return "evening";
}

function groupSlotsByPeriod(slots: TimeSlot[]): Record<string, TimeSlot[]> {
  const grouped: Record<string, TimeSlot[]> = {
    morning: [],
    afternoon: [],
    evening: [],
  };

  slots.forEach((slot) => {
    const period = getTimeSlotPeriod(slot.time);
    grouped[period].push(slot);
  });

  return grouped;
}

function normalizeSlots(slots: string[] | TimeSlot[]): TimeSlot[] {
  if (slots.length === 0) return [];
  
  // Check if first element is a string or object
  if (typeof slots[0] === "string") {
    return (slots as string[]).map((time) => ({
      time,
      available: true,
    }));
  }
  
  return slots as TimeSlot[];
}

function formatTime12Hour(time: string): string {
  const [hours, minutes] = time.split(":").map(Number);
  const period = hours >= 12 ? "PM" : "AM";
  const hour12 = hours % 12 || 12;
  return `${hour12}:${minutes.toString().padStart(2, "0")} ${period}`;
}

// ─── Period Config ────────────────────────────────────────────────────────────
const PERIOD_CONFIG = {
  morning: {
    label: "Morning",
    icon: Sun,
    color: "text-amber-500",
    bg: "bg-amber-50",
    description: "6:00 AM - 11:59 AM",
  },
  afternoon: {
    label: "Afternoon",
    icon: Sunset,
    color: "text-orange-500",
    bg: "bg-orange-50",
    description: "12:00 PM - 4:59 PM",
  },
  evening: {
    label: "Evening",
    icon: Moon,
    color: "text-indigo-500",
    bg: "bg-indigo-50",
    description: "5:00 PM - 11:59 PM",
  },
};

// ─── Component ────────────────────────────────────────────────────────────────
export default function SlotSelector({
  slots,
  selectedTime,
  onTimeSelect,
  loading = false,
  groupByPeriod = true,
  showPopularity = true,
  showRemaining = false,
  timezone = "IST",
  nextAvailable,
}: SlotSelectorProps) {
  const normalizedSlots = useMemo(() => normalizeSlots(slots), [slots]);
  
  const groupedSlots = useMemo(() => {
    if (!groupByPeriod) return null;
    return groupSlotsByPeriod(normalizedSlots);
  }, [normalizedSlots, groupByPeriod]);

  // Loading state
  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="h-6 w-32 bg-slate-200 rounded animate-pulse" />
          <div className="h-4 w-20 bg-slate-200 rounded animate-pulse" />
        </div>
        <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-3">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((i) => (
            <div key={i} className="h-16 bg-slate-200 rounded-xl animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  // Empty state
  if (normalizedSlots.length === 0) {
    return (
      <div className="text-center py-12">
        <Clock className="h-12 w-12 text-slate-300 mx-auto mb-3" />
        <p className="text-slate-500 mb-1" style={{ fontWeight: 600 }}>
          No slots available
        </p>
        <p className="text-sm text-slate-400">Please choose another date</p>
      </div>
    );
  }

  // Render slot button
  const renderSlotButton = (slot: TimeSlot) => {
    const isSelected = selectedTime === slot.time;
    const isNextAvailable = nextAvailable === slot.time;
    const isAvailable = slot.available;

    return (
      <button
        key={slot.time}
        onClick={() => isAvailable && onTimeSelect(slot.time)}
        disabled={!isAvailable}
        className={`
          relative p-3 rounded-xl text-center transition-all duration-300
          ${!isAvailable ? "cursor-not-allowed opacity-40 bg-slate-100" : "cursor-pointer hover:shadow-md"}
          ${isSelected ? "border-2 border-primary bg-primary/5 shadow-lg scale-105" : "border-2 border-slate-200"}
          ${!isSelected && isAvailable ? "hover:border-slate-300" : ""}
          ${isNextAvailable && !isSelected ? "ring-2 ring-primary/30" : ""}
        `}
      >
        {/* Next Available Badge */}
        {isNextAvailable && !isSelected && (
          <div className="absolute -top-2 left-1/2 -translate-x-1/2 px-2 py-0.5 bg-primary text-white text-xs rounded-full whitespace-nowrap" style={{ fontWeight: 600 }}>
            <Zap className="h-3 w-3 inline mr-1" />
            Next
          </div>
        )}

        {/* Time */}
        <p
          className={`text-sm mb-1 ${
            isSelected ? "text-primary" : isAvailable ? "text-slate-900" : "text-slate-400"
          }`}
          style={{ fontWeight: isSelected ? 700 : 600 }}
        >
          {formatTime12Hour(slot.time)}
        </p>

        {/* Popularity Indicator */}
        {showPopularity && slot.popularity && isAvailable && !isSelected && (
          <div className="flex items-center justify-center gap-1 mt-1">
            {slot.popularity === "high" && (
              <>
                <TrendingUp className="h-3 w-3 text-red-500" />
                <span className="text-xs text-red-600" style={{ fontWeight: 600 }}>
                  Popular
                </span>
              </>
            )}
            {slot.popularity === "medium" && (
              <span className="text-xs text-amber-600" style={{ fontWeight: 500 }}>
                Filling fast
              </span>
            )}
          </div>
        )}

        {/* Remaining Slots */}
        {showRemaining && slot.remainingSlots !== undefined && isAvailable && !isSelected && (
          <p className="text-xs text-slate-500 mt-1">
            {slot.remainingSlots} left
          </p>
        )}

        {/* Unavailable Label */}
        {!isAvailable && (
          <p className="text-xs text-slate-400 mt-1">Booked</p>
        )}
      </button>
    );
  };

  // Grouped view
  if (groupByPeriod && groupedSlots) {
    return (
      <div className="space-y-6">
        {/* Timezone Display */}
        {timezone && (
          <div className="flex items-center justify-between">
            <h3 className="text-lg text-slate-900" style={{ fontWeight: 700 }}>
              Available Times
            </h3>
            <span className="text-xs text-slate-500 px-3 py-1 bg-slate-100 rounded-full" style={{ fontWeight: 600 }}>
              {timezone}
            </span>
          </div>
        )}

        {/* Morning Slots */}
        {groupedSlots.morning.length > 0 && (
          <div>
            <div className="flex items-center gap-2 mb-3">
              <div className={`p-2 rounded-lg ${PERIOD_CONFIG.morning.bg}`}>
                <Sun className={`h-4 w-4 ${PERIOD_CONFIG.morning.color}`} />
              </div>
              <div>
                <h4 className="text-sm text-slate-900" style={{ fontWeight: 700 }}>
                  {PERIOD_CONFIG.morning.label}
                </h4>
                <p className="text-xs text-slate-500">{PERIOD_CONFIG.morning.description}</p>
              </div>
              <span className="ml-auto text-xs text-slate-500 px-2 py-1 bg-slate-100 rounded-full">
                {groupedSlots.morning.filter((s) => s.available).length} slots
              </span>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-3">
              {groupedSlots.morning.map(renderSlotButton)}
            </div>
          </div>
        )}

        {/* Afternoon Slots */}
        {groupedSlots.afternoon.length > 0 && (
          <div>
            <div className="flex items-center gap-2 mb-3">
              <div className={`p-2 rounded-lg ${PERIOD_CONFIG.afternoon.bg}`}>
                <Sunset className={`h-4 w-4 ${PERIOD_CONFIG.afternoon.color}`} />
              </div>
              <div>
                <h4 className="text-sm text-slate-900" style={{ fontWeight: 700 }}>
                  {PERIOD_CONFIG.afternoon.label}
                </h4>
                <p className="text-xs text-slate-500">{PERIOD_CONFIG.afternoon.description}</p>
              </div>
              <span className="ml-auto text-xs text-slate-500 px-2 py-1 bg-slate-100 rounded-full">
                {groupedSlots.afternoon.filter((s) => s.available).length} slots
              </span>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-3">
              {groupedSlots.afternoon.map(renderSlotButton)}
            </div>
          </div>
        )}

        {/* Evening Slots */}
        {groupedSlots.evening.length > 0 && (
          <div>
            <div className="flex items-center gap-2 mb-3">
              <div className={`p-2 rounded-lg ${PERIOD_CONFIG.evening.bg}`}>
                <Moon className={`h-4 w-4 ${PERIOD_CONFIG.evening.color}`} />
              </div>
              <div>
                <h4 className="text-sm text-slate-900" style={{ fontWeight: 700 }}>
                  {PERIOD_CONFIG.evening.label}
                </h4>
                <p className="text-xs text-slate-500">{PERIOD_CONFIG.evening.description}</p>
              </div>
              <span className="ml-auto text-xs text-slate-500 px-2 py-1 bg-slate-100 rounded-full">
                {groupedSlots.evening.filter((s) => s.available).length} slots
              </span>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-3">
              {groupedSlots.evening.map(renderSlotButton)}
            </div>
          </div>
        )}
      </div>
    );
  }

  // Simple grid view (no grouping)
  return (
    <div className="space-y-4">
      {/* Timezone Display */}
      {timezone && (
        <div className="flex items-center justify-between">
          <h3 className="text-lg text-slate-900" style={{ fontWeight: 700 }}>
            Available Times
          </h3>
          <span className="text-xs text-slate-500 px-3 py-1 bg-slate-100 rounded-full" style={{ fontWeight: 600 }}>
            {timezone}
          </span>
        </div>
      )}

      <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-3">
        {normalizedSlots.map(renderSlotButton)}
      </div>
    </div>
  );
}
