import React, { useState } from 'react';
import { Clock, Plus, X } from 'lucide-react';
import {
  DEFAULT_SERVICE_TIME_SLOTS,
  format24hTo12h,
  sortTimeSlots,
} from '../utils/cmsLogic';

interface TimeSlotPickerMenuProps {
  selectedSlots: string[];
  onChange: (nextSlots: string[]) => void;
  error?: string;
}

const MORNING_PRESET = ['07:00 am', '08:00 am', '09:00 am', '10:00 am', '11:00 am'];
const AFTERNOON_PRESET = ['01:00 pm', '02:00 pm', '03:00 pm', '04:00 pm', '05:00 pm'];

export const TimeSlotPickerMenu: React.FC<TimeSlotPickerMenuProps> = ({
  selectedSlots,
  onChange,
  error,
}) => {
  const [customTime, setCustomTime] = useState('08:30');

  const selectedSet = new Set(selectedSlots);

  const toggleSlot = (slot: string) => {
    if (selectedSet.has(slot)) {
      onChange(selectedSlots.filter((s) => s !== slot));
    } else {
      onChange(sortTimeSlots([...selectedSlots, slot]));
    }
  };

  const applyPreset = (presetSlots: string[]) => {
    onChange(sortTimeSlots([...selectedSlots, ...presetSlots]));
  };

  const handleAddCustom = () => {
    const formatted = format24hTo12h(customTime);
    if (!formatted) return;
    if (!selectedSet.has(formatted)) {
      onChange(sortTimeSlots([...selectedSlots, formatted]));
    }
  };

  const allSlots = sortTimeSlots([
    ...DEFAULT_SERVICE_TIME_SLOTS,
    ...selectedSlots,
  ]);

  return (
    <div
      className="rounded-xl border border-[#E5E3DC] bg-[#FAF9F6] p-3.5 space-y-3"
      data-testid="time-slot-picker-menu"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-[#EA580C]" aria-hidden="true" />
          <span className="text-xs font-bold text-[#0F291E]">
            Menú de horarios disponibles para reservar ({selectedSlots.length})
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => applyPreset(MORNING_PRESET)}
            className="px-2 py-1 rounded-md bg-white border border-[#CBD5E1] text-[11px] font-semibold text-[#0F291E] hover:bg-[#F1F5F9]"
          >
            + Mañana
          </button>
          <button
            type="button"
            onClick={() => applyPreset(AFTERNOON_PRESET)}
            className="px-2 py-1 rounded-md bg-white border border-[#CBD5E1] text-[11px] font-semibold text-[#0F291E] hover:bg-[#F1F5F9]"
          >
            + Tarde
          </button>
          {selectedSlots.length > 0 && (
            <button
              type="button"
              onClick={() => onChange([])}
              className="px-2 py-1 rounded-md text-[11px] font-semibold text-[#DC2626] hover:underline"
            >
              Limpiar
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
        {allSlots.map((slot) => {
          const isActive = selectedSet.has(slot);
          return (
            <button
              key={slot}
              type="button"
              onClick={() => toggleSlot(slot)}
              aria-pressed={isActive}
              className={`h-8 px-2 rounded-lg text-xs font-semibold border transition-colors ${
                isActive
                  ? 'bg-[#0F291E] text-white border-[#0F291E]'
                  : 'bg-white text-[#334155] border-[#CBD5E1] hover:border-[#0F291E]/50'
              }`}
            >
              {slot}
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E5E3DC]">
        <label htmlFor="custom-slot-time" className="text-[11px] font-semibold text-[#475569]">
          Otra hora:
        </label>
        <input
          id="custom-slot-time"
          type="time"
          value={customTime}
          onChange={(e) => setCustomTime(e.target.value)}
          className="h-8 px-2 rounded-lg border border-[#CBD5E1] bg-white text-xs font-semibold text-[#0F291E] focus:outline-none focus:border-[#0F291E]"
        />
        <button
          type="button"
          onClick={handleAddCustom}
          className="inline-flex items-center gap-1 px-2.5 h-8 rounded-lg bg-white border border-[#CBD5E1] text-xs font-semibold text-[#0F291E] hover:bg-[#F1F5F9]"
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          Agregar horario
        </button>
      </div>

      {selectedSlots.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {selectedSlots.map((slot) => (
            <span
              key={slot}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#FFF7ED] border border-[#FDBA74] text-[11px] font-semibold text-[#C2410C]"
            >
              <span>{slot}</span>
              <button
                type="button"
                onClick={() => toggleSlot(slot)}
                aria-label={`Quitar horario ${slot}`}
                className="hover:text-[#9A3412]"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
      )}

      {error && <p className="text-xs text-[#DC2626]">{error}</p>}
    </div>
  );
};
