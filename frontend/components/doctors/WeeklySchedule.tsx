"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Plus, Trash2, Clock, Save, Loader2 } from "lucide-react";
import api from "@/lib/api";

// ─── Types ────────────────────────────────────────────────────────────────────
interface WeeklyScheduleProps {
  onSave?: (schedule: WeeklySchedule) => void;
}

interface WeeklySchedule {
  [key: string]: string[];
}

interface DaySchedule {
  day: string;
  displayName: string;
  slots: string[];
}

// ─── Component ────────────────────────────────────────────────────────────────
export default function WeeklySchedule({ onSave }: WeeklyScheduleProps) {
  const [schedule, setSchedule] = useState<WeeklySchedule>({
    monday: [],
    tuesday: [],
    wednesday: [],
    thursday: [],
    friday: [],
    saturday: [],
    sunday: [],
  });
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const days: DaySchedule[] = [
    { day: 'monday', displayName: 'Monday', slots: schedule.monday },
    { day: 'tuesday', displayName: 'Tuesday', slots: schedule.tuesday },
    { day: 'wednesday', displayName: 'Wednesday', slots: schedule.wednesday },
    { day: 'thursday', displayName: 'Thursday', slots: schedule.thursday },
    { day: 'friday', displayName: 'Friday', slots: schedule.friday },
    { day: 'saturday', displayName: 'Saturday', slots: schedule.saturday },
    { day: 'sunday', displayName: 'Sunday', slots: schedule.sunday },
  ];

  // Load current schedule
  useEffect(() => {
    loadSchedule();
  }, []);

  const loadSchedule = async () => {
    setLoading(true);
    try {
      const response = await api.get('/doctors/availability/settings');
      if (response.data.success) {
        const { weeklySchedule } = response.data.data;
        const scheduleMap: WeeklySchedule = {
          monday: [],
          tuesday: [],
          wednesday: [],
          thursday: [],
          friday: [],
          saturday: [],
          sunday: [],
        };

        weeklySchedule.forEach((dayAvail: any) => {
          scheduleMap[dayAvail.day] = dayAvail.slots || [];
        });

        setSchedule(scheduleMap);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load schedule');
    } finally {
      setLoading(false);
    }
  };

  const addTimeSlot = (day: string) => {
    const newSlot = '09:00'; // Default time
    setSchedule(prev => ({
      ...prev,
      [day]: [...prev[day], newSlot].sort(),
    }));
  };

  const updateTimeSlot = (day: string, index: number, newTime: string) => {
    setSchedule(prev => ({
      ...prev,
      [day]: prev[day].map((slot, i) => i === index ? newTime : slot).sort(),
    }));
  };

  const removeTimeSlot = (day: string, index: number) => {
    setSchedule(prev => ({
      ...prev,
      [day]: prev[day].filter((_, i) => i !== index),
    }));
  };

  const copyFromPreviousDay = (day: string) => {
    const dayIndex = days.findIndex(d => d.day === day);
    if (dayIndex > 0) {
      const previousDay = days[dayIndex - 1];
      setSchedule(prev => ({
        ...prev,
        [day]: [...previousDay.slots],
      }));
    }
  };

  const clearDay = (day: string) => {
    setSchedule(prev => ({
      ...prev,
      [day]: [],
    }));
  };

  const saveSchedule = async () => {
    setSaving(true);
    setError(null);

    try {
      const response = await api.put('/doctors/availability/schedule', { schedule });
      if (response.data.success) {
        onSave?.(schedule);
      } else {
        setError(response.data.message || 'Failed to save schedule');
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to save schedule');
    } finally {
      setSaving(false);
    }
  };

  const generateTimeOptions = () => {
    const options = [];
    for (let hour = 6; hour <= 22; hour++) {
      for (let minute = 0; minute < 60; minute += 30) {
        const time = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
        options.push(time);
      }
    }
    return options;
  };

  const timeOptions = generateTimeOptions();

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="w-6 h-6 animate-spin text-teal-600" />
        <span className="ml-2 text-slate-600">Loading schedule...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Weekly Schedule</h2>
          <p className="text-slate-600">Set your availability for each day of the week</p>
        </div>
        <Button
          onClick={saveSchedule}
          disabled={saving}
          className="bg-teal-600 hover:bg-teal-700"
        >
          {saving ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <Save className="w-4 h-4 mr-2" />
              Save Schedule
            </>
          )}
        </Button>
      </div>

      {/* Error Message */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Schedule Grid */}
      <div className="grid gap-6">
        {days.map((dayInfo, dayIndex) => (
          <div key={dayInfo.day} className="bg-white rounded-lg border border-slate-200 p-6">
            {/* Day Header */}
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <h3 className="text-lg font-semibold text-slate-900">
                  {dayInfo.displayName}
                </h3>
                <span className="text-sm text-slate-500">
                  {dayInfo.slots.length} {dayInfo.slots.length === 1 ? 'slot' : 'slots'}
                </span>
              </div>
              
              <div className="flex items-center gap-2">
                {dayIndex > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => copyFromPreviousDay(dayInfo.day)}
                    className="text-xs"
                  >
                    Copy from {days[dayIndex - 1].displayName}
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => clearDay(dayInfo.day)}
                  className="text-xs text-red-600 hover:text-red-700"
                >
                  Clear All
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => addTimeSlot(dayInfo.day)}
                >
                  <Plus className="w-4 h-4 mr-1" />
                  Add Slot
                </Button>
              </div>
            </div>

            {/* Time Slots */}
            {dayInfo.slots.length === 0 ? (
              <div className="text-center py-8 text-slate-500">
                <Clock className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                <p>No slots available</p>
                <p className="text-sm">Click "Add Slot" to set your availability</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                {dayInfo.slots.map((slot, slotIndex) => (
                  <div key={slotIndex} className="flex items-center gap-2">
                    <select
                      value={slot}
                      onChange={(e) => updateTimeSlot(dayInfo.day, slotIndex, e.target.value)}
                      className="flex-1 px-3 py-2 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
                    >
                      {timeOptions.map(time => (
                        <option key={time} value={time}>
                          {time}
                        </option>
                      ))}
                    </select>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => removeTimeSlot(dayInfo.day, slotIndex)}
                      className="h-8 w-8 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Summary */}
      <div className="bg-teal-50 border border-teal-200 rounded-lg p-4">
        <h4 className="font-medium text-teal-900 mb-2">Schedule Summary</h4>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
          {days.map(dayInfo => (
            <div key={dayInfo.day} className="flex justify-between">
              <span className="text-teal-700">{dayInfo.displayName.slice(0, 3)}:</span>
              <span className="font-medium text-teal-900">
                {dayInfo.slots.length} slots
              </span>
            </div>
          ))}
        </div>
        <div className="mt-3 pt-3 border-t border-teal-200">
          <div className="flex justify-between text-sm">
            <span className="text-teal-700">Total weekly slots:</span>
            <span className="font-semibold text-teal-900">
              {Object.values(schedule).reduce((sum, slots) => sum + slots.length, 0)} slots
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}