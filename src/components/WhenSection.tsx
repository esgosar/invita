import React, { useState } from 'react';
import { CalendarDays, Clock, Minus, Plus, X } from 'lucide-react';
import { format24hTo12h, formatDateShort, parseTimeSlotMinutes, sortTimeSlots } from '../utils/cmsLogic';
import { RepeatCalendarPicker } from './RepeatCalendarPicker';

interface WhenSectionProps {
  lessThanDay: boolean;
  horas: number;
  dias: number;
  /** Días marcados, "YYYY-MM-DD". */
  fechas: string[];
  /** Horas de inicio en formato "08:00 am" (sólo experiencias de unas horas). */
  horarios: string[];
  /** Hora de inicio "HH:MM" (experiencias de varios días). */
  horaInicio?: string;
  /** Con transporte, la hora la marcan los puntos de salida. */
  incluyeTransporte: boolean;
  errors: Record<string, string>;
  onChange: (patch: {
    lessThanDay?: boolean;
    horas?: number;
    dias?: number;
    fechas?: string[];
    horarios?: string[];
    horaInicio?: string;
  }) => void;
}

const SUGERIDAS = ['06:00', '08:00', '10:00', '14:00', '16:00', '18:00', '20:00'];

function to12(hhmm: string): string {
  return format24hTo12h(hhmm);
}

function pretty(slot: string): string {
  return slot.replace(/^0/, '');
}

/** "08:00 am" + 3 h → "11:00 am" */
function plusHours(slot: string, horas: number): string {
  const mins = parseTimeSlotMinutes(slot) + horas * 60;
  const h = Math.floor(mins / 60) % 24;
  const m = mins % 60;
  return pretty(to12(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`));
}

const Counter: React.FC<{
  id: string;
  value: number;
  min: number;
  max: number;
  unit: (n: number) => string;
  onChange: (n: number) => void;
}> = ({ id, value, min, max, unit, onChange }) => (
  <div className="inline-flex items-center gap-2">
    <button
      type="button"
      onClick={() => onChange(Math.max(min, value - 1))}
      disabled={value <= min}
      aria-label="Menos"
      className="w-9 h-9 rounded-lg border border-[#CBD5E1] bg-white grid place-items-center hover:bg-[#F1F5F9] disabled:opacity-40"
    >
      <Minus className="w-4 h-4" />
    </button>
    <output id={id} className="min-w-[2.5rem] text-center text-lg font-extrabold tabular-nums text-[#0F291E]">
      {value}
    </output>
    <button
      type="button"
      onClick={() => onChange(Math.min(max, value + 1))}
      disabled={value >= max}
      aria-label="Más"
      className="w-9 h-9 rounded-lg border border-[#CBD5E1] bg-white grid place-items-center hover:bg-[#F1F5F9] disabled:opacity-40"
    >
      <Plus className="w-4 h-4" />
    </button>
    <span className="text-sm text-[#475569]">{unit(value)}</span>
  </div>
);

/**
 * "¿Cuándo se vive?": duración → días en el calendario → hora de inicio.
 * Un solo flujo en lugar de fecha, repetición, duración y horarios por separado.
 */
export const WhenSection: React.FC<WhenSectionProps> = ({
  lessThanDay,
  horas,
  dias,
  fechas,
  horarios,
  horaInicio,
  incluyeTransporte,
  errors,
  onChange,
}) => {
  const [otraHora, setOtraHora] = useState('');
  const sorted = [...fechas].sort();

  const toggleHora = (hhmm: string) => {
    const slot = to12(hhmm);
    if (!slot) return;
    if (!lessThanDay) {
      onChange({ horaInicio: hhmm });
      return;
    }
    onChange({
      horarios: horarios.includes(slot)
        ? horarios.filter((h) => h !== slot)
        : sortTimeSlots([...horarios, slot]),
    });
  };

  const isActive = (hhmm: string) =>
    lessThanDay ? horarios.includes(to12(hhmm)) : horaInicio === hhmm;

  const resumen = (() => {
    if (sorted.length === 0) return '';
    const primera = formatDateShort(sorted[0]);
    const cuando =
      sorted.length === 1
        ? primera
        : `${primera} y ${sorted.length - 1} fecha${sorted.length - 1 === 1 ? '' : 's'} más`;
    const duracion = lessThanDay ? `${horas} h` : `${dias} ${dias_label(dias)}`;
    if (incluyeTransporte) return `${cuando} · ${duracion}. La hora la marca el primer punto de recogida.`;
    if (lessThanDay && horarios.length > 0) {
      return `${cuando} · ${horarios.map((h) => `${pretty(h)} a ${plusHours(h, horas)}`).join(', ')}.`;
    }
    if (!lessThanDay && horaInicio) return `${cuando} · desde las ${pretty(to12(horaInicio))} · ${duracion}.`;
    return `${cuando} · ${duracion}.`;
  })();

  return (
    <div className="space-y-5">
      {/* 1. Duración */}
      <div>
        <p className="text-sm font-bold text-[#0F291E] mb-2">¿Cuánto dura?</p>
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex rounded-lg border border-[#CBD5E1] bg-[#FAF9F6] p-0.5" role="group" aria-label="Tipo de duración">
            {[
              { v: true, label: 'Unas horas' },
              { v: false, label: 'Uno o más días' },
            ].map((opt) => (
              <button
                key={opt.label}
                type="button"
                aria-pressed={lessThanDay === opt.v}
                onClick={() => onChange({ lessThanDay: opt.v })}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                  lessThanDay === opt.v ? 'bg-[#0F291E] text-white' : 'text-[#475569] hover:text-[#0F291E]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          {lessThanDay ? (
            <Counter
              id="exp-horas"
              value={horas}
              min={1}
              max={23}
              unit={(n) => (n === 1 ? 'hora' : 'horas')}
              onChange={(n) => onChange({ horas: n })}
            />
          ) : (
            <Counter
              id="exp-dias"
              value={dias}
              min={1}
              max={60}
              unit={dias_label}
              onChange={(n) => onChange({ dias: n })}
            />
          )}
        </div>
      </div>

      {/* 2. Días */}
      <div id="exp-cuando-dias">
        <p className="flex items-center gap-1.5 text-sm font-bold text-[#0F291E]">
          <CalendarDays className="w-4 h-4 text-[#EA580C]" aria-hidden="true" />
          ¿Qué días?
        </p>
        <p className="text-[11px] text-[#64748B] mb-2">
          Tocá los días en el calendario. Si se repite, marcá todas las fechas. Si todavía no tenés
          fecha, dejalo vacío: la gente podrá tocar &ldquo;Me interesa&rdquo; y vas a ver cuántos hay.
          {!lessThanDay && dias > 1 ? ' Marcá sólo el día en que empieza.' : ''}
        </p>
        <RepeatCalendarPicker
          anchorDate={sorted[0] || ''}
          selectedDates={sorted}
          onChange={(next) => onChange({ fechas: next })}
          error={errors.fechaSalida}
        />
      </div>

      {/* 3. Hora */}
      {!incluyeTransporte && (
        <div id="exp-hora-inicio">
          <p className="flex items-center gap-1.5 text-sm font-bold text-[#0F291E]">
            <Clock className="w-4 h-4 text-[#EA580C]" aria-hidden="true" />
            ¿A qué hora empieza?
          </p>
          <p className="text-[11px] text-[#64748B] mb-2">
            {lessThanDay
              ? 'Podés ofrecer varios horarios el mismo día: cada persona elige uno al reservar.'
              : 'Hora de encuentro el primer día.'}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {Array.from(
              new Set([
                ...SUGERIDAS,
                ...(lessThanDay ? [] : horaInicio ? [horaInicio] : []),
              ]),
            )
              .sort()
              .map((hhmm) => {
                const active = isActive(hhmm);
                return (
                  <button
                    key={hhmm}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleHora(hhmm)}
                    className={`px-3 h-9 rounded-lg border text-xs font-semibold tabular-nums transition-colors ${
                      active
                        ? 'bg-[#EA580C] border-[#EA580C] text-white'
                        : 'bg-white border-[#CBD5E1] text-[#334155] hover:border-[#0F291E]/50'
                    }`}
                  >
                    {pretty(to12(hhmm))}
                  </button>
                );
              })}
            <span className="inline-flex items-center gap-1.5">
              <input
                type="time"
                value={otraHora}
                onChange={(e) => setOtraHora(e.target.value)}
                aria-label="Otra hora"
                className="h-9 w-[120px] px-2 rounded-lg border border-[#CBD5E1] text-xs tabular-nums focus:outline-none focus:border-[#0F291E]"
              />
              <button
                type="button"
                disabled={!otraHora}
                onClick={() => {
                  toggleHora(otraHora);
                  setOtraHora('');
                }}
                className="px-2.5 h-9 rounded-lg border border-[#CBD5E1] bg-white text-xs font-semibold text-[#0F291E] hover:bg-[#F1F5F9] disabled:opacity-40"
              >
                Agregar
              </button>
            </span>
          </div>

          {lessThanDay && horarios.length > 0 && (
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {horarios.map((h) => (
                <li
                  key={h}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#FFF7ED] border border-[#FED7AA] text-xs text-[#9A3412]"
                >
                  {pretty(h)} → termina {plusHours(h, horas)}
                  <button
                    type="button"
                    onClick={() => onChange({ horarios: horarios.filter((x) => x !== h) })}
                    aria-label={`Quitar ${h}`}
                    className="hover:text-[#DC2626]"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          {(errors.horariosDisponibles || errors.horaDestino) && (
            <p className="mt-1 text-xs text-[#DC2626]">
              {errors.horariosDisponibles || errors.horaDestino}
            </p>
          )}
        </div>
      )}

      {resumen && (
        <p className="rounded-lg bg-[#F0FDFA] border border-[#99F6E4] px-3 py-2 text-xs text-[#115E59]">
          <b>Resumen:</b> {resumen}
        </p>
      )}
    </div>
  );
};

function dias_label(n: number): string {
  if (n === 1) return 'día';
  return `días · ${n - 1} ${n - 1 === 1 ? 'noche' : 'noches'}`;
}
