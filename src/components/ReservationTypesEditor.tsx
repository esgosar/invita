import React from 'react';
import { Check, Lock, User, Users } from 'lucide-react';
import type { TipoReserva } from '../types/cms';
import { TIPOS_RESERVA } from '../utils/cmsLogic';
import { SmartNumberInput } from './SmartNumberInput';

interface ReservationTypesEditorProps {
  cuposTotales: number;
  tipos: Partial<Record<TipoReserva, number>>;
  onChange: (patch: { cuposTotales?: number; tipos?: Partial<Record<TipoReserva, number>> }) => void;
  errors: Record<string, string>;
}

const ICONS: Record<TipoReserva, React.ReactNode> = {
  publico: <Users className="w-4 h-4" aria-hidden="true" />,
  privado: <Lock className="w-4 h-4" aria-hidden="true" />,
  individual: <User className="w-4 h-4" aria-hidden="true" />,
};

const PriceInput: React.FC<{
  id: string;
  value: number | undefined;
  onChange: (n: number | undefined) => void;
  suffix: string;
}> = ({ id, value, onChange, suffix }) => (
  <div className="flex items-center gap-2">
    <div className="relative w-32">
      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-[#64748B] pointer-events-none">
        Q
      </span>
      <SmartNumberInput
        id={id}
        value={value ?? Number.NaN}
        onChangeNumber={(n) => onChange(Number.isFinite(n) && n > 0 ? n : undefined)}
        placeholder="0"
        className="w-full h-10 pl-7 pr-3 rounded-lg border border-[#CBD5E1] bg-white text-sm tabular-nums focus:outline-none focus:border-[#0F291E]"
      />
    </div>
    <span className="text-xs text-[#64748B]">{suffix}</span>
  </div>
);

/**
 * Cupo máximo + cómo se reserva + cuánto cuesta.
 * Cupo 1 → individual. Más de 1 → grupo público y/o grupo privado (e individual opcional).
 */
export const ReservationTypesEditor: React.FC<ReservationTypesEditorProps> = ({
  cuposTotales,
  tipos,
  onChange,
  errors,
}) => {
  const total = Math.max(1, Math.round(Number(cuposTotales) || 1));
  const esIndividual = total <= 1;

  const setTipo = (id: TipoReserva, precio: number | undefined, activo: boolean) => {
    const next = { ...tipos };
    if (activo) next[id] = precio ?? next[id] ?? 0;
    else delete next[id];
    onChange({ tipos: next });
  };

  return (
    <div className="space-y-4">
      <div>
        <label htmlFor="exp-cupos-totales" className="block text-sm font-bold text-[#0F291E]">
          ¿Cuántas personas como máximo?
        </label>
        <p className="text-[11px] text-[#64748B] mt-0.5 mb-1.5">
          Si es 1, la experiencia es individual. Con más, elegís si es en grupo privado o público.
        </p>
        <SmartNumberInput
          id="exp-cupos-totales"
          value={cuposTotales}
          onChangeNumber={(n) => {
            const nextTotal = Math.max(1, Math.round(Number(n) || 1));
            if (nextTotal <= 1) {
              // Individual: se conserva un precio existente como precio individual
              const precio = tipos.individual ?? tipos.privado ?? tipos.publico;
              onChange({ cuposTotales: nextTotal, tipos: precio ? { individual: precio } : { individual: 0 } });
            } else if (esIndividual) {
              onChange({ cuposTotales: nextTotal, tipos: { publico: tipos.individual || 0 } });
            } else {
              onChange({ cuposTotales: nextTotal });
            }
          }}
          placeholder="12"
          className="w-32 h-10 px-3 rounded-lg border border-[#CBD5E1] text-sm tabular-nums focus:outline-none focus:border-[#0F291E]"
        />
        {errors.cuposTotales && <p className="mt-1 text-xs text-[#DC2626]">{errors.cuposTotales}</p>}
      </div>

      <div id="exp-precio">
        <p className="text-sm font-bold text-[#0F291E]">
          {esIndividual ? '¿Cuánto cobrarás?' : '¿Cómo se reserva y cuánto cobrarás?'}
        </p>
        <p className="text-[11px] text-[#64748B] mt-0.5 mb-2">
          {esIndividual
            ? 'Experiencia individual: una sola persona, de forma privada.'
            : 'Podés ofrecer más de una opción; cada una con su precio.'}
        </p>

        {esIndividual ? (
          <PriceInput
            id="exp-precio-individual"
            value={tipos.individual || undefined}
            onChange={(n) => onChange({ tipos: { individual: n || 0 } })}
            suffix="por la experiencia"
          />
        ) : (
          <ul className="space-y-2">
            {TIPOS_RESERVA.map((t) => {
              const activo = tipos[t.id] !== undefined;
              return (
                <li
                  key={t.id}
                  className={`rounded-xl border p-3 transition-colors ${
                    activo ? 'border-[#0F291E] bg-[#FAF9F6]' : 'border-[#E5E3DC] bg-white'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      aria-pressed={activo}
                      onClick={() => setTipo(t.id, undefined, !activo)}
                      className="flex items-start gap-2.5 text-left min-w-0 flex-1"
                    >
                      <span
                        className={`mt-0.5 w-5 h-5 rounded-md border grid place-items-center shrink-0 ${
                          activo ? 'bg-[#0F291E] border-[#0F291E] text-white' : 'border-[#CBD5E1] bg-white'
                        }`}
                      >
                        {activo && <Check className="w-3.5 h-3.5" />}
                      </span>
                      <span className="min-w-0">
                        <span className="flex items-center gap-1.5 text-sm font-semibold text-[#0F291E]">
                          {ICONS[t.id]}
                          {t.label}
                        </span>
                        <span className="block text-[11px] text-[#64748B]">
                          {t.id === 'privado'
                            ? `Una reserva ocupa los ${total} lugares: sólo va su grupo.`
                            : t.descripcion}
                        </span>
                      </span>
                    </button>
                    {activo && (
                      <PriceInput
                        id={`exp-precio-${t.id}`}
                        value={tipos[t.id] || undefined}
                        onChange={(n) => setTipo(t.id, n || 0, true)}
                        suffix={t.id === 'individual' ? 'por persona sola' : 'por persona'}
                      />
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        {errors.precioGTQ && <p className="mt-1 text-xs text-[#DC2626]">{errors.precioGTQ}</p>}
      </div>
    </div>
  );
};
