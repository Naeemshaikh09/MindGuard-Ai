"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Calendar, Plus, Trash2, Clock, AlertTriangle, Loader2 } from "lucide-react";
import api from "@/lib/api";

// ─── Types ────────────────────────────────────────────────────────────────────
interface Exception {
  _id?: string;
  date: string;
  type: 'unavailable' | 'custom_slots';
  reason: string;
  customSlots?: string[];
}

interface ExceptionManagerProps {
  onUpdate?: () => void;
}

// ─── Component ────────────────────────────────────────────────────────────────
export default function ExceptionManager({ onUpdate }: ExceptionManagerProps) {
  const [exceptions, setExceptions] = useState<Exception[]>([]);
  const [loading, setLoading] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newException, setNewException] = useState<Exception>({
    date: '',
    type: 'unavailable',
    reason: '',
    customSlots: [],
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadExceptions();
  }, []);

  const loadExceptions = async () => {
    setLoading(true);
    try {
      const response = await api.get('/doctors/availability/settings');
      if (response.data.success) {
        setExceptions(response.data.data.exceptions || []);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load exceptions');
    } finally {
      setLoading(false);
    }
  };

  const addException = async () => {
    if (!newException.date) {
      setError('Please select a date');
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const response = await api.post('/doctors/availability/exception', newException);
      if (response.data.success) {
        await loadExceptions();
        setNewException({
          date: '',
          type: 'unavailable',
          reason: '',
          customSlots: [],
        });
        setShowAddForm(false);
        onUpdate?.();
      } else {
        setError(response.data.message || 'Failed to add exception');
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to add exception');
    } finally {
      setSaving(false);
    }
  };

  const removeException = async (date: string) => {
    try {
      const response = await api.delete(`/doctors/availability/exception/${date}`);
      if (response.data.success) {
        await loadExceptions();
        onUpdate?.();
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to remove exception');
    }
  };

  const addCustomSlot = () => {
    setNewException(prev => ({
      ...prev,
      customSlots: [...(prev.customSlots || []), '09:00'],
    }));
  };

  const updateCustomSlot = (index: number, time: string) => {
    setNewException(prev => ({
      ...prev,
      customSlots: prev.customSlots?.map((slot, i) => i === index ? time : slot),
    }));
  };

  const removeCustomSlot = (index: number) => {
    setNewException(prev => ({
      ...prev,
      customSlots: prev.customSlots?.filter((_, i) => i !== index),
    }));
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-IN', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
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

  // Get minimum date (today)
  const today = new Date().toISOString().split('T')[0];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Schedule Exceptions</h2>
          <p className="text-slate-600">Manage holidays, breaks, and custom availability</p>
        </div>
        <Button
          onClick={() => setShowAddForm(true)}
          className="bg-teal-600 hover:bg-teal-700"
        >
          <Plus className="w-4 h-4 mr-2" />
          Add Exception
        </Button>
      </div>

      {/* Error Message */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Add Exception Form */}
      {showAddForm && (
        <div className="bg-white rounded-lg border border-slate-200 p-6">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">Add New Exception</h3>
          
          <div className="space-y-4">
            {/* Date */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Date
              </label>
              <Input
                type="date"
                value={newException.date}
                min={today}
                onChange={(e) => setNewException(prev => ({ ...prev, date: e.target.value }))}
                className="max-w-xs"
              />
            </div>

            {/* Type */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Exception Type
              </label>
              <div className="flex gap-4">
                <label className="flex items-center">
                  <input
                    type="radio"
                    value="unavailable"
                    checked={newException.type === 'unavailable'}
                    onChange={(e) => setNewException(prev => ({ ...prev, type: e.target.value as any }))}
                    className="mr-2"
                  />
                  <span className="text-sm">Unavailable (Holiday/Break)</span>
                </label>
                <label className="flex items-center">
                  <input
                    type="radio"
                    value="custom_slots"
                    checked={newException.type === 'custom_slots'}
                    onChange={(e) => setNewException(prev => ({ ...prev, type: e.target.value as any }))}
                    className="mr-2"
                  />
                  <span className="text-sm">Custom Schedule</span>
                </label>
              </div>
            </div>

            {/* Reason */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Reason (Optional)
              </label>
              <Textarea
                value={newException.reason}
                onChange={(e) => setNewException(prev => ({ ...prev, reason: e.target.value }))}
                placeholder="e.g., National Holiday, Personal Leave, Conference"
                className="max-w-md"
              />
            </div>

            {/* Custom Slots */}
            {newException.type === 'custom_slots' && (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-sm font-medium text-slate-700">
                    Custom Time Slots
                  </label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={addCustomSlot}
                  >
                    <Plus className="w-4 h-4 mr-1" />
                    Add Slot
                  </Button>
                </div>
                
                {newException.customSlots && newException.customSlots.length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {newException.customSlots.map((slot, index) => (
                      <div key={index} className="flex items-center gap-2">
                        <select
                          value={slot}
                          onChange={(e) => updateCustomSlot(index, e.target.value)}
                          className="flex-1 px-3 py-2 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
                        >
                          {timeOptions.map(time => (
                            <option key={time} value={time}>
                              {time}
                            </option>
                          ))}
                        </select>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => removeCustomSlot(index)}
                          className="h-8 w-8 p-0 text-red-600 hover:text-red-700"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-slate-500">No custom slots added</p>
                )}
              </div>
            )}

            {/* Actions */}
            <div className="flex gap-3 pt-4">
              <Button
                onClick={addException}
                disabled={saving}
                className="bg-teal-600 hover:bg-teal-700"
              >
                {saving ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Adding...
                  </>
                ) : (
                  'Add Exception'
                )}
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setShowAddForm(false);
                  setNewException({
                    date: '',
                    type: 'unavailable',
                    reason: '',
                    customSlots: [],
                  });
                  setError(null);
                }}
              >
                Cancel
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Exceptions List */}
      {loading ? (
        <div className="flex items-center justify-center p-8">
          <Loader2 className="w-6 h-6 animate-spin text-teal-600" />
          <span className="ml-2 text-slate-600">Loading exceptions...</span>
        </div>
      ) : exceptions.length === 0 ? (
        <div className="text-center py-12 bg-slate-50 rounded-lg">
          <Calendar className="w-12 h-12 mx-auto mb-4 text-slate-300" />
          <h3 className="text-lg font-medium text-slate-900 mb-2">No Exceptions Set</h3>
          <p className="text-slate-600 mb-4">
            You haven't set any schedule exceptions yet
          </p>
          <Button
            onClick={() => setShowAddForm(true)}
            variant="outline"
          >
            Add Your First Exception
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          {exceptions.map((exception, index) => (
            <div key={index} className="bg-white rounded-lg border border-slate-200 p-4">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <div className={`w-3 h-3 rounded-full ${
                      exception.type === 'unavailable' ? 'bg-red-500' : 'bg-blue-500'
                    }`} />
                    <h4 className="font-medium text-slate-900">
                      {formatDate(exception.date)}
                    </h4>
                    <span className={`px-2 py-1 text-xs rounded-full ${
                      exception.type === 'unavailable' 
                        ? 'bg-red-100 text-red-700' 
                        : 'bg-blue-100 text-blue-700'
                    }`}>
                      {exception.type === 'unavailable' ? 'Unavailable' : 'Custom Schedule'}
                    </span>
                  </div>
                  
                  {exception.reason && (
                    <p className="text-sm text-slate-600 mb-2">{exception.reason}</p>
                  )}
                  
                  {exception.type === 'custom_slots' && exception.customSlots && (
                    <div className="flex items-center gap-2 text-sm text-slate-600">
                      <Clock className="w-4 h-4" />
                      <span>
                        {exception.customSlots.length} custom slots: {exception.customSlots.join(', ')}
                      </span>
                    </div>
                  )}
                </div>
                
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => removeException(exception.date)}
                  className="text-red-600 hover:text-red-700 hover:bg-red-50"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}