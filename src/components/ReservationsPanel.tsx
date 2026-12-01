import React, { useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Mail,
  MessageCircle,
  RefreshCw,
  Ticket,
  Undo2,
  X,
} from 'lucide-react';
import type { Experience, Reserva, ReservaEstado } from '../types/cms';
import { buildWhatsAppUrl, formatGTQ } from '../utils/cmsLogic';
import { ESTADOS_RESERVA, formatFechaHora, formatFechaReserva } from '../utils/reservas';
import { ResilientImage } from './ResilientImage';

interface ReservationsPanelProps {
  reservas: Reserva[];
  experiences: Experience[];
  loading: boolean;
  isAdmin: boolean;
  onRefresh: () => Promise<void> | void;
  onUpdateStatus: (codigo: string, estado: ReservaEstado) => Promise<void>;
  onPreviewExperience: (experienceId: string) => void;
}

const EstadoChip: React.FC<{ estado: ReservaEstado }> = ({ estado }) => {
  const v = ESTADOS_RESERVA[estado];
  return (
    <span
      className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold border"
      style={{ background: v.bg, color: v.text, borderColor: v.border }}
    >
      {v.short}
    </span>
  );
};

export const ReservationsPanel: React.FC<ReservationsPanelProps> = ({
  reservas,
  experiences,
  loading,
  isAdmin,
  onRefresh,
  onUpdateStatus,
  onPreviewExperience,
}) => {
  const [busyCode, setBusyCode] = useState<string | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState<string | null>(null);

  const pendientes = useMemo(
    () => reservas.filter((r) => r.estado === 'pendiente_pago'),
    [reservas],
  );
  const otras = useMemo(
    () => reservas.filter((r) => r.estado !== 'pendiente_pago').slice(0, 30),
    [reservas],
  );
  const expById = useMemo(() => new Map(experiences.map((e) => [e.id, e])), [experiences]);

  const run = async (codigo: string, estado: ReservaEstado) => {
    setBusyCode(codigo);
    try {
      await onUpdateStatus(codigo, estado);
    } finally {
      setBusyCode(null);
      setConfirmCancel(null);
    }
  };

  if (reservas.length === 0 && !loading) return null;

  const renderCard = (r: Reserva) => {
    const exp = expById.get(r.experienciaId);
    const busy = busyCode === r.codigo;
    const whatsapp = buildWhatsAppUrl(r.cliente.telefono);
    const waText = encodeURIComponent(
      `¡Hola ${r.cliente.nombre}! Te escribo por tu reserva ${r.codigo} de "${r.experienciaTitulo}".`,
    );
    return (
      <div
        key={r.codigo}
        className="bg-white rounded-xl border border-[#E5E3DC] p-3.5 space-y-3"
      >
        <div className="flex items-start gap-3">
          <button
            type="button"
            onClick={() => onPreviewExperience(r.experienciaId)}
            className="w-12 h-12 rounded-lg overflow-hidden bg-[#141917] shrink-0"
            aria-label={`Ver ${r.experienciaTitulo}`}
          >
            <ResilientImage
              src={exp?.imagenPrincipal || r.experienciaImagen || ''}
              alt=""
              className="w-full h-full"
            />
          </button>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-bold text-[#0F291E]">{r.codigo}</span>
              <EstadoChip estado={r.estado} />
            </div>
            <p className="text-sm font-bold text-[#111815] truncate mt-0.5">
              {r.experienciaTitulo}
            </p>
            <p className="text-xs text-[#64748B]">
              {formatFechaReserva(r.fecha)}
              {r.horario ? ` · ${r.horario}` : ''} · {r.personas}{' '}
              {r.personas === 1 ? 'persona' : 'personas'} · Sale de {r.puntoSalida}
            </p>
          </div>
          <div className="text-right shrink-0">
            <p className="text-sm font-extrabold text-[#0F291E] tabular-nums">
              {formatGTQ(r.aPagar)}
            </p>
            <p className="text-[11px] text-[#64748B]">
              {r.plan === 'anticipo' ? `Anticipo de ${formatGTQ(r.total)}` : 'Total'} ·{' '}
              {r.metodoPago === 'transferencia' ? 'Transferencia' : 'Tarjeta'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-[#F0EFEA]">
          <div className="min-w-0 text-xs text-[#334155]">
            <b>
              {r.cliente.nombre} {r.cliente.apellido}
            </b>
            <span className="text-[#94A3B8]"> · reservó {formatFechaHora(r.creadaEn)}</span>
            {r.nota && <p className="text-[#64748B] italic mt-0.5">"{r.nota}"</p>}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {whatsapp && (
              <a
                href={`${whatsapp}?text=${waText}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#334155] hover:bg-[#F8FAFC]"
                title={r.cliente.telefono}
              >
                <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                WhatsApp
              </a>
            )}
            <a
              href={`mailto:${r.cliente.correo}?subject=${encodeURIComponent(`Tu reserva ${r.codigo}`)}`}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#334155] hover:bg-[#F8FAFC]"
              title={r.cliente.correo}
            >
              <Mail className="w-3.5 h-3.5" aria-hidden="true" />
              Correo
            </a>

            {r.estado === 'pendiente_pago' && confirmCancel !== r.codigo && (
              <>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setConfirmCancel(r.codigo)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] text-xs font-semibold text-[#DC2626] hover:bg-[#FEE2E2] disabled:opacity-50"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => run(r.codigo, 'pagada')}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-bold disabled:opacity-50"
                >
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  {busy ? 'Guardando…' : 'Marcar como pagada'}
                </button>
              </>
            )}

            {r.estado === 'pagada' && confirmCancel !== r.codigo && (
              <>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => run(r.codigo, 'pendiente_pago')}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#334155] hover:bg-[#F8FAFC] disabled:opacity-50"
                  title="Volver a pendiente de pago"
                >
                  <Undo2 className="w-3.5 h-3.5" aria-hidden="true" />
                  Deshacer pago
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setConfirmCancel(r.codigo)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] text-xs font-semibold text-[#DC2626] hover:bg-[#FEE2E2] disabled:opacity-50"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                  Cancelar
                </button>
              </>
            )}

            {confirmCancel === r.codigo && (
              <span className="inline-flex items-center gap-1.5 text-xs">
                <span className="font-semibold text-[#DC2626]">
                  ¿Cancelar y liberar {r.personas} {r.personas === 1 ? 'cupo' : 'cupos'}?
                </span>
                <button
                  type="button"
                  onClick={() => setConfirmCancel(null)}
                  className="px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] font-semibold text-[#334155] hover:bg-[#F8FAFC]"
                >
                  No
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => run(r.codigo, 'cancelada')}
                  className="px-2.5 py-1.5 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white font-bold disabled:opacity-50"
                >
                  {busy ? 'Cancelando…' : 'Sí, cancelar'}
                </button>
              </span>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <section
      aria-label="Reservas"
      className={`rounded-2xl border p-5 space-y-3 ${
        pendientes.length > 0
          ? 'bg-[#FFF7ED] border-[#EA580C]/30'
          : 'bg-white border-[#E5E3DC]'
      }`}
    >
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#EA580C]/15 text-[#C2410C] flex items-center justify-center shrink-0">
            <Ticket className="w-4 h-4" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-sm font-extrabold text-[#111815]">
              Reservas pendientes de pago ({pendientes.length})
            </h2>
            <p className="text-xs text-[#64748B]">
              {pendientes.length > 0
                ? 'Cuando recibas el pago, marcá la reserva como pagada. El cliente lo verá con su código.'
                : isAdmin
                  ? 'No hay reservas esperando pago.'
                  : 'No tenés reservas esperando pago.'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onRefresh()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#CBD5E1] bg-white text-xs font-semibold text-[#334155] hover:bg-[#F8FAFC] disabled:opacity-60"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          Actualizar
        </button>
      </div>

      {pendientes.length > 0 && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">{pendientes.map(renderCard)}</div>
      )}

      {otras.length > 0 && (
        <div>
          <button
            type="button"
            onClick={() => setShowHistory((v) => !v)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F291E] hover:underline"
            aria-expanded={showHistory}
          >
            {showHistory ? (
              <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            {showHistory ? 'Ocultar' : 'Ver'} reservas pagadas y canceladas ({otras.length})
          </button>
          {showHistory && (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-3 mt-3">{otras.map(renderCard)}</div>
          )}
        </div>
      )}
    </section>
  );
};
