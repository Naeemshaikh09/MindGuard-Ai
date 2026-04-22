"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Calendar, Clock, Eye, EyeOff, Filter, RefreshCw, Loader2 } from "lucide-react";
import api from "@/lib/api";

// ─── Types ────────────────────────────────────────────────────────────────────
interface SlotData {
  date: string;
  day: string;
  slots: string[];
  bookedSlots: string[];
  availableSlots: string[];
}

interface SlotViewerProps {
  doctorId?: string; // If not provided, uses current doctor
  viewMode?: 'calendar' | 'list';
  onSlotClick?: (date: string, time: string, isBooked: boolean) => void;
}

// ─── Component ────────────────────────────────────────────────────────────────
export default function SlotViewer({
  doctorId,
  viewMode = 'calendar',
  onSlotClick,
}: SlotViewerProps) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [slotsData, setSlotsData] = useState<{ [date: string]: SlotData }>({});
  const [loading, setLoading] = useState(false);
  const [showBookedSlots, setShowBookedSlots] = useState(true);
  const [filterType, setFilterType] = useState<'all' | 'available' | 'booked'>('all');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadSlotsForMonth();
  }, [currentDate, doctorId]);

  const loadSlotsForMonth = async () => {
    setLoading(true);
    setError(null);

    try {
      const startDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
      const endDate = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0);
      const dates = [];

      // Generate all dates in the month
      for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
        dates.push(d.toISOString().split('T')[0]);
      }

      const slotsPromises = dates.map(async (date) => {
        try {
          const endpoint = doctorId 
            ? `/doctors/${doctorId}/slots?date=${date}`
            : `/doctors/availability/slots?date=${date}`;
          
          const response = await api.get(endpoint);
          return {
            date,
            data: response.data.success ? response.data.data : null,
          };
        } catch (err) {
          return { date, data: null };
        }
      });

      const results = await Promise.all(slotsPromises);
      const newSlotsData: { [date: string]: SlotData } = {};

      results.forEach(({ date, data }) => {
        if (data) {
          newSlotsData[date] = {
            date,
            day: data.day,
            slots: data.slots || [],
            bookedSlots: data.bookedSlots || [],
            availableSlots: (data.slots || []).filter(
              (slot: string) => !(data.bookedSlots || []).includes(slot)
            ),
          };
        }
      });

      setSlotsData(newSlotsData);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load slots');
    } finally {
      setLoading(false);
    }
  };

  const navigateMonth = (direction: 'prev' | 'next') => {
    setCurrentDate(prev => {
      const newDate = new Date(prev);
      if (direction === 'prev') {
        newDate.setMonth(newDate.getMonth() - 1);
      } else {
        newDate.setMonth(newDate.getMonth() + 1);
      }
      return newDate;
    });
  };

  const goToToday = () => {
    setCurrentDate(new Date());
  };

  const getDaysInMonth = () => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    const days = [];

    // Add empty cells for days before the first day of the month
    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push(null);
    }

    // Add all days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(year, month, day);
      const dateStr = date.toISOString().split('T')[0];
      days.push({
        date: dateStr,
        day,
        isToday: dateStr === new Date().toISOString().split('T')[0],
        isPast: date < new Date(new Date().toDateString()),
        slotData: slotsData[dateStr],
      });
    }

    return days;
  };

  const getSlotStatusColor = (slot: string, slotData: SlotData) => {
    if (slotData.bookedSlots.includes(slot)) {
      return 'bg-red-100 text-red-700 border-red-200';
    }
    return 'bg-green-100 text-green-700 border-green-200';
  };

  const getFilteredSlots = (slotData: SlotData) => {
    switch (filterType) {
      case 'available':
        return slotData.availableSlots;
      case 'booked':
        return slotData.bookedSlots;
      default:
        return slotData.slots;
    }
  };

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  if (viewMode === 'list') {
    return (
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold text-slate-900">Slot Overview</h2>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setFilterType(filterType === 'all' ? 'available' : filterType === 'available' ? 'booked' : 'all')}
            >
              <Filter className="w-4 h-4 mr-1" />
              {filterType === 'all' ? 'All' : filterType === 'available' ? 'Available' : 'Booked'}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={loadSlotsForMonth}
              disabled={loading}
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </Button>
          </div>
        </div>

        {/* List View */}
        <div className="space-y-4">
          {Object.entries(slotsData)
            .filter(([_, slotData]) => getFilteredSlots(slotData).length > 0)
            .map(([date, slotData]) => (
              <div key={date} className="bg-white rounded-lg border border-slate-200 p-4">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-medium text-slate-900">
                    {new Date(date).toLocaleDateString('en-IN', {
                      weekday: 'long',
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                    })}
                  </h3>
                  <div className="text-sm text-slate-500">
                    {slotData.availableSlots.length} available, {slotData.bookedSlots.length} booked
                  </div>
                </div>
                
                <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2">
                  {getFilteredSlots(slotData).map((slot) => (
                    <button
                      key={slot}
                      onClick={() => onSlotClick?.(date, slot, slotData.bookedSlots.includes(slot))}
                      className={`px-3 py-2 text-sm rounded-md border transition-colors ${
                        getSlotStatusColor(slot, slotData)
                      } hover:opacity-80`}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              </div>
            ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <h2 className="text-2xl font-bold text-slate-900">
            {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
          </h2>
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigateMonth('prev')}
            >
              ←
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={goToToday}
            >
              Today
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigateMonth('next')}
            >
              →
            </Button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowBookedSlots(!showBookedSlots)}
          >
            {showBookedSlots ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
            <span className="ml-1">Booked</span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={loadSlotsForMonth}
            disabled={loading}
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Legend */}
      <div className="flex items-center gap-4 text-sm">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 bg-green-500 rounded"></div>
          <span>Available</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 bg-red-500 rounded"></div>
          <span>Booked</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 bg-slate-300 rounded"></div>
          <span>No slots</span>
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
        {/* Day Headers */}
        <div className="grid grid-cols-7 bg-slate-50 border-b border-slate-200">
          {dayNames.map(day => (
            <div key={day} className="p-3 text-center text-sm font-medium text-slate-700">
              {day}
            </div>
          ))}
        </div>

        {/* Calendar Days */}
        <div className="grid grid-cols-7">
          {getDaysInMonth().map((dayInfo, index) => (
            <div
              key={index}
              className={`min-h-[120px] border-r border-b border-slate-200 p-2 ${
                dayInfo?.isPast ? 'bg-slate-50' : 'bg-white'
              }`}
            >
              {dayInfo && (
                <>
                  {/* Day Number */}
                  <div className={`text-sm font-medium mb-2 ${
                    dayInfo.isToday 
                      ? 'text-teal-600 font-bold' 
                      : dayInfo.isPast 
                        ? 'text-slate-400' 
                        : 'text-slate-900'
                  }`}>
                    {dayInfo.day}
                  </div>

                  {/* Slots */}
                  {dayInfo.slotData && (
                    <div className="space-y-1">
                      {/* Available slots */}
                      {dayInfo.slotData.availableSlots.slice(0, 3).map(slot => (
                        <button
                          key={slot}
                          onClick={() => onSlotClick?.(dayInfo.date, slot, false)}
                          className="block w-full text-xs px-2 py-1 bg-green-100 text-green-700 rounded hover:bg-green-200 transition-colors"
                        >
                          {slot}
                        </button>
                      ))}

                      {/* Booked slots */}
                      {showBookedSlots && dayInfo.slotData.bookedSlots.slice(0, 2).map(slot => (
                        <button
                          key={slot}
                          onClick={() => onSlotClick?.(dayInfo.date, slot, true)}
                          className="block w-full text-xs px-2 py-1 bg-red-100 text-red-700 rounded hover:bg-red-200 transition-colors"
                        >
                          {slot}
                        </button>
                      ))}

                      {/* More indicator */}
                      {dayInfo.slotData.slots.length > 5 && (
                        <div className="text-xs text-slate-500 text-center">
                          +{dayInfo.slotData.slots.length - 5} more
                        </div>
                      )}
                    </div>
                  )}

                  {/* No slots indicator */}
                  {dayInfo.slotData && dayInfo.slotData.slots.length === 0 && (
                    <div className="text-xs text-slate-400 text-center">
                      No slots
                    </div>
                  )}

                  {/* Loading indicator */}
                  {loading && !dayInfo.slotData && (
                    <div className="flex items-center justify-center">
                      <Loader2 className="w-4 h-4 animate-spin text-slate-400" />
                    </div>
                  )}
                </>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}