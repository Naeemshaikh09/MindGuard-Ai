"use client";

import { useState, useMemo } from "react";
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon } from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────
type CalendarView = "week" | "month";

type CalendarProps = {
  selectedDate: string; // YYYY-MM-DD
  onDateSelect: (date: string) => void;
  availableDates?: string[]; // Optional: dates with available slots
  minDate?: Date; // Minimum selectable date (default: today)
  maxDate?: Date; // Maximum selectable date (default: 3 months from now)
  view?: CalendarView; // Default view
  showViewToggle?: boolean; // Show week/month toggle
};

// ─── Helpers ──────────────────────────────────────────────────────────────────
function formatDate(date: Date): string {
  return date.toISOString().split("T")[0];
}

function isSameDay(date1: Date, date2: Date): boolean {
  return formatDate(date1) === formatDate(date2);
}

function getMonthDays(year: number, month: number): Date[] {
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const days: Date[] = [];

  // Add days from previous month to fill first week
  const firstDayOfWeek = firstDay.getDay();
  for (let i = firstDayOfWeek - 1; i >= 0; i--) {
    const date = new Date(year, month, -i);
    days.push(date);
  }

  // Add all days of current month
  for (let day = 1; day <= lastDay.getDate(); day++) {
    days.push(new Date(year, month, day));
  }

  // Add days from next month to fill last week
  const remainingDays = 7 - (days.length % 7);
  if (remainingDays < 7) {
    for (let i = 1; i <= remainingDays; i++) {
      days.push(new Date(year, month + 1, i));
    }
  }

  return days;
}

function getWeekDays(date: Date): Date[] {
  const days: Date[] = [];
  const currentDay = new Date(date);
  const dayOfWeek = currentDay.getDay();
  
  // Start from Sunday
  currentDay.setDate(currentDay.getDate() - dayOfWeek);
  
  for (let i = 0; i < 7; i++) {
    days.push(new Date(currentDay));
    currentDay.setDate(currentDay.getDate() + 1);
  }
  
  return days;
}

// ─── Component ────────────────────────────────────────────────────────────────
export default function EnhancedCalendar({
  selectedDate,
  onDateSelect,
  availableDates = [],
  minDate = new Date(),
  maxDate = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000), // 3 months
  view: initialView = "week",
  showViewToggle = true,
}: CalendarProps) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [view, setView] = useState<CalendarView>(initialView);

  const selectedDateObj = useMemo(() => {
    return selectedDate ? new Date(selectedDate + "T00:00:00") : null;
  }, [selectedDate]);

  const currentMonth = currentDate.getMonth();
  const currentYear = currentDate.getFullYear();

  const days = useMemo(() => {
    return view === "month" 
      ? getMonthDays(currentYear, currentMonth)
      : getWeekDays(currentDate);
  }, [view, currentYear, currentMonth, currentDate]);

  const monthName = currentDate.toLocaleDateString("en-IN", { month: "long", year: "numeric" });

  // Navigation handlers
  const goToPrevious = () => {
    if (view === "month") {
      setCurrentDate(new Date(currentYear, currentMonth - 1, 1));
    } else {
      const newDate = new Date(currentDate);
      newDate.setDate(newDate.getDate() - 7);
      setCurrentDate(newDate);
    }
  };

  const goToNext = () => {
    if (view === "month") {
      setCurrentDate(new Date(currentYear, currentMonth + 1, 1));
    } else {
      const newDate = new Date(currentDate);
      newDate.setDate(newDate.getDate() + 7);
      setCurrentDate(newDate);
    }
  };

  const goToToday = () => {
    setCurrentDate(new Date());
  };

  // Date validation
  const isDateDisabled = (date: Date): boolean => {
    const dateStr = formatDate(date);
    const today = formatDate(new Date());
    
    // Disable past dates
    if (dateStr < today) return true;
    
    // Disable dates outside min/max range
    if (date < minDate || date > maxDate) return true;
    
    return false;
  };

  const isDateAvailable = (date: Date): boolean => {
    if (availableDates.length === 0) return true; // No availability data = assume available
    return availableDates.includes(formatDate(date));
  };

  const isDateSelected = (date: Date): boolean => {
    return selectedDateObj ? isSameDay(date, selectedDateObj) : false;
  };

  const isToday = (date: Date): boolean => {
    return isSameDay(date, new Date());
  };

  const isCurrentMonth = (date: Date): boolean => {
    return date.getMonth() === currentMonth;
  };

  // Handle date click
  const handleDateClick = (date: Date) => {
    if (isDateDisabled(date)) return;
    onDateSelect(formatDate(date));
  };

  // Get date label
  const getDateLabel = (date: Date): string => {
    if (isToday(date)) return "Today";
    if (isSameDay(date, new Date(Date.now() + 24 * 60 * 60 * 1000))) return "Tomorrow";
    return date.toLocaleDateString("en-IN", { weekday: "short", day: "numeric" });
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <CalendarIcon className="h-5 w-5 text-primary" />
          <h3 className="text-lg text-slate-900" style={{ fontWeight: 700 }}>
            {view === "month" ? monthName : "Select Date"}
          </h3>
        </div>

        <div className="flex items-center gap-2">
          {/* View Toggle */}
          {showViewToggle && (
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg mr-2">
              <button
                onClick={() => setView("week")}
                className={`px-3 py-1.5 rounded-md text-xs transition-all ${
                  view === "week"
                    ? "bg-white text-primary shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
                style={{ fontWeight: view === "week" ? 600 : 500 }}
              >
                Week
              </button>
              <button
                onClick={() => setView("month")}
                className={`px-3 py-1.5 rounded-md text-xs transition-all ${
                  view === "month"
                    ? "bg-white text-primary shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
                style={{ fontWeight: view === "month" ? 600 : 500 }}
              >
                Month
              </button>
            </div>
          )}

          {/* Today Button */}
          <button
            onClick={goToToday}
            className="px-3 py-1.5 rounded-lg text-xs text-primary hover:bg-primary/5 transition-all"
            style={{ fontWeight: 600 }}
          >
            Today
          </button>

          {/* Navigation */}
          <div className="flex items-center gap-1">
            <button
              onClick={goToPrevious}
              className="p-2 rounded-lg hover:bg-slate-100 transition-all"
              aria-label="Previous"
            >
              <ChevronLeft className="h-4 w-4 text-slate-600" />
            </button>
            <button
              onClick={goToNext}
              className="p-2 rounded-lg hover:bg-slate-100 transition-all"
              aria-label="Next"
            >
              <ChevronRight className="h-4 w-4 text-slate-600" />
            </button>
          </div>
        </div>
      </div>

      {/* Calendar Grid */}
      {view === "month" ? (
        <div>
          {/* Weekday Headers */}
          <div className="grid grid-cols-7 gap-2 mb-2">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
              <div
                key={day}
                className="text-center text-xs text-slate-500 py-2"
                style={{ fontWeight: 600 }}
              >
                {day}
              </div>
            ))}
          </div>

          {/* Date Grid */}
          <div className="grid grid-cols-7 gap-2">
            {days.map((date, index) => {
              const disabled = isDateDisabled(date);
              const available = isDateAvailable(date);
              const selected = isDateSelected(date);
              const today = isToday(date);
              const currentMonthDate = isCurrentMonth(date);

              return (
                <button
                  key={index}
                  onClick={() => handleDateClick(date)}
                  disabled={disabled}
                  className={`
                    relative p-3 rounded-xl text-center transition-all duration-200
                    ${disabled ? "cursor-not-allowed opacity-30" : "cursor-pointer hover:shadow-md"}
                    ${!currentMonthDate ? "opacity-40" : ""}
                    ${selected ? "bg-primary text-white shadow-lg scale-105" : ""}
                    ${!selected && today ? "border-2 border-primary" : "border-2 border-transparent"}
                    ${!selected && !disabled && available ? "bg-slate-50 hover:bg-slate-100" : ""}
                    ${!selected && !disabled && !available ? "bg-red-50" : ""}
                  `}
                >
                  <span
                    className={`text-sm ${
                      selected ? "text-white" : currentMonthDate ? "text-slate-900" : "text-slate-400"
                    }`}
                    style={{ fontWeight: selected || today ? 700 : 500 }}
                  >
                    {date.getDate()}
                  </span>

                  {/* Availability Indicator */}
                  {!disabled && !selected && available && (
                    <div className="absolute bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-green-500" />
                  )}

                  {/* No Availability Indicator */}
                  {!disabled && !selected && !available && availableDates.length > 0 && (
                    <div className="absolute bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-red-500" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        // Week View
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {days.map((date, index) => {
            const disabled = isDateDisabled(date);
            const available = isDateAvailable(date);
            const selected = isDateSelected(date);
            const today = isToday(date);

            return (
              <button
                key={index}
                onClick={() => handleDateClick(date)}
                disabled={disabled}
                className={`
                  relative p-4 rounded-2xl text-center transition-all duration-300
                  ${disabled ? "cursor-not-allowed opacity-30" : "cursor-pointer hover:shadow-lg"}
                  ${selected ? "border-2 border-primary bg-primary/5 shadow-lg scale-105" : "border-2 border-slate-200"}
                  ${!selected && today ? "border-2 border-primary/50" : ""}
                  ${!selected && !disabled ? "hover:border-slate-300" : ""}
                `}
              >
                <p
                  className={`text-xs mb-1 ${
                    selected ? "text-primary" : today ? "text-primary" : "text-slate-500"
                  }`}
                  style={{ fontWeight: selected || today ? 700 : 500 }}
                >
                  {getDateLabel(date)}
                </p>
                <p
                  className={`text-2xl ${
                    selected ? "text-primary" : "text-slate-900"
                  }`}
                  style={{ fontWeight: selected ? 800 : 600 }}
                >
                  {date.getDate()}
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  {date.toLocaleDateString("en-IN", { month: "short" })}
                </p>

                {/* Availability Indicator */}
                {!disabled && available && (
                  <div className="absolute top-2 right-2 w-2 h-2 rounded-full bg-green-500" />
                )}

                {/* No Availability Indicator */}
                {!disabled && !available && availableDates.length > 0 && (
                  <div className="absolute top-2 right-2 w-2 h-2 rounded-full bg-red-500" />
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Legend */}
      {availableDates.length > 0 && (
        <div className="flex items-center justify-center gap-6 mt-6 pt-6 border-t border-slate-200">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-green-500" />
            <span className="text-xs text-slate-600">Available</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-red-500" />
            <span className="text-xs text-slate-600">No slots</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded border-2 border-primary" />
            <span className="text-xs text-slate-600">Today</span>
          </div>
        </div>
      )}
    </div>
  );
}
