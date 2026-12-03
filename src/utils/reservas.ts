import type { ReservaEstado } from '../types/cms';

export interface EstadoVisual {
  label: string;
  short: string;
  descripcion: string;
  /** Colores para el panel (Tailwind arbitrario). */
  bg: string;
  text: string;
  border: string;
}

export const ESTADOS_RESERVA: Record<ReservaEstado, EstadoVisual> = {
  pendiente_pago: {
    label: 'Reservada · pendiente de pago',
    short: 'Pendiente de pago',
    descripcion:
      'Tu lugar está apartado. El anfitrión confirmará tu pago y el estado cambiará a "Pagada".',
    bg: '#FFFBEB',
    text: '#92400E',
    border: '#FCD34D',
  },
  pagada: {
    label: 'Pagada · confirmada',
    short: 'Pagada',
    descripcion: 'Tu pago fue confirmado. ¡Nos vemos el día de la experiencia!',
    bg: '#ECFDF5',
    text: '#047857',
    border: '#6EE7B7',
  },
  cancelada: {
    label: 'Cancelada',
    short: 'Cancelada',
    descripcion: 'Esta reserva fue cancelada y los cupos se liberaron.',
    bg: '#F1F5F9',
    text: '#475569',
    border: '#CBD5E1',
  },
};

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const DIAS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];

/** "YYYY-MM-DD" → "sáb 28 dic 2026" */
export function formatFechaReserva(fecha: string): string {
  const d = new Date(`${fecha}T12:00:00`);
  if (Number.isNaN(d.getTime())) return fecha;
  return `${DIAS[d.getDay()]} ${d.getDate()} ${MESES[d.getMonth()]} ${d.getFullYear()}`;
}

export function formatFechaHora(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const hh = d.getHours();
  const mm = String(d.getMinutes()).padStart(2, '0');
  const h12 = hh % 12 === 0 ? 12 : hh % 12;
  return `${d.getDate()} ${MESES[d.getMonth()]} · ${h12}:${mm} ${hh >= 12 ? 'pm' : 'am'}`;
}

/** true si la fecha de salida ya pasó. */
export function salidaYaPaso(fecha: string): boolean {
  const d = new Date(`${fecha}T23:59:59`);
  return !Number.isNaN(d.getTime()) && d.getTime() < Date.now();
}

/** Convierte una fecha local a "YYYY-MM-DD" sin desfase de zona horaria. */
export function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
