import React, { useMemo, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { formatDateShort } from '../utils/cmsLogic';

interface RepeatCalendarPickerProps {
  anchorDate: string;
  selectedDates: string[];
  onChange: (nextDates: string[]) => void;
  error?: string;
}

const MONTH_NAMES_ES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

const WEEKDAYS_ES = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

function toIsoDate(year: number, monthZeroBased: number, day: number): string {
  return `${year}-${String(monthZeroBased + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function getInitialMonth(anchorDate: string, selectedDates: string[]): { year: number; month: number } {
  const candidate = anchorDate || selectedDates[0] || '';
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(candidate);
  if (match) {
    return { year: Number(match[1]), month: Number(match[2]) - 1 };
  }
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() };
}

export const RepeatCalendarPicker: React.FC<RepeatCalendarPickerProps> = ({
  anchorDate,
  selectedDates,
  onChange,
  error,
}) => {
  const initial = useMemo(
    () => getInitialMonth(anchorDate, selectedDates),
    [anchorDate, selectedDates],
  );
  const [viewYear, setViewYear] = useState(initial.year);
  const [viewMonth, setViewMonth] = useState(initial.month);

  const selectedSet = useMemo(() => new Set(selectedDates), [selectedDates]);

  const calendarCells = useMemo(() => {
    const firstOfMonth = new Date(viewYear, viewMonth, 1);
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    // Monday = 0 .. Sunday = 6
    const leadingBlanks = (firstOfMonth.getDay() + 6) % 7;

    const cells: Array<{ day: number; iso: string } | null> = [];
    for (let i = 0; i < leadingBlanks; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ day: d, iso: toIsoDate(viewYear, viewMonth, d) });
    }
    while (cells.length % 7 !== 0) cells.push(null);
    return cells;
  }, [viewYear, viewMonth]);

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const toggleDate = (iso: string) => {
    if (selectedSet.has(iso)) {
      onChange(selectedDates.filter((d) => d !== iso));
    } else {
      onChange([...selectedDates, iso].sort());
    }
  };

  return (
    <div
      className="rounded-xl border border-[#E5E3DC] bg-[#FAF9F6] p-3.5 space-y-3"
      data-testid="repeat-calendar-picker"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-[#EA580C]" aria-hidden="true" />
          <span className="text-xs font-bold text-[#0F291E]">
            {MONTH_NAMES_ES[viewMonth]} {viewYear}
          </span>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={goPrevMonth}
            aria-label="Mes anterior"
            className="w-7 h-7 rounded-md border border-[#CBD5E1] bg-white hover:bg-[#F1F5F9] flex items-center justify-center text-[#0F291E]"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={goNextMonth}
            aria-label="Mes siguiente"
            className="w-7 h-7 rounded-md border border-[#CBD5E1] bg-white hover:bg-[#F1F5F9] flex items-center justify-center text-[#0F291E]"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center">
        {WEEKDAYS_ES.map((wd) => (
          <span
            key={wd}
            className="text-[11px] font-bold text-[#64748B] py-1 select-none"
          >
            {wd}
          </span>
        ))}
        {calendarCells.map((cell, idx) => {
          if (!cell) {
            return <span key={`empty-${idx}`} className="h-8" />;
          }
          const isSelected = selectedSet.has(cell.iso);
          const isAnchor = anchorDate === cell.iso;
          return (
            <button
              key={cell.iso}
              type="button"
              onClick={() => toggleDate(cell.iso)}
              aria-pressed={isSelected}
              aria-label={`Seleccionar fecha ${cell.iso}`}
              data-date={cell.iso}
              className={`h-8 rounded-lg text-xs font-semibold transition-colors relative flex items-center justify-center ${
                isSelected
                  ? 'bg-[#EA580C] text-white shadow-sm'
                  : isAnchor
                    ? 'bg-[#FFF7ED] text-[#C2410C] border border-[#FDBA74] hover:bg-[#FFEDD5]'
                    : 'bg-white text-[#0F291E] border border-[#E2E8F0] hover:border-[#0F291E]/50'
              }`}
            >
              <span>{cell.day}</span>
              {isAnchor && (
                <span
                  title="Fecha principal de salida"
                  className={`absolute bottom-0.5 w-1 h-1 rounded-full ${
                    isSelected ? 'bg-white' : 'bg-[#EA580C]'
                  }`}
                />
              )}
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#E5E3DC]">
        <span className="text-[11px] text-[#64748B]">
          Tocá los días en el calendario en los que se repite esta salida.
        </span>
        {selectedDates.length > 0 && (
          <button
            type="button"
            onClick={() => onChange([])}
            className="text-[11px] font-semibold text-[#DC2626] hover:underline"
          >
            Limpiar ({selectedDates.length})
          </button>
        )}
      </div>

      {selectedDates.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {selectedDates.map((iso) => (
            <span
              key={iso}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-[#FDBA74] text-[11px] font-semibold text-[#0F291E]"
            >
              <span>{formatDateShort(iso)}</span>
              <button
                type="button"
                onClick={() => toggleDate(iso)}
                aria-label={`Quitar fecha ${iso}`}
                className="text-[#64748B] hover:text-[#DC2626]"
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
