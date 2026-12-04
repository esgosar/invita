import React, { useState } from 'react';
import { Mail, MessageCircle, Repeat, Trash2, Users, X } from 'lucide-react';
import type { Experience, Interes } from '../types/cms';
import { TIPOS_RESERVA, buildWhatsAppUrl } from '../utils/cmsLogic';
import { formatFechaHora } from '../utils/reservas';

interface InterestsModalProps {
  experience: Experience;
  intereses: Interes[];
  onRepeat: () => void;
  onDelete: (id: string) => Promise<void>;
  onClose: () => void;
}

/** Personas interesadas en una experiencia sin fecha, con sus datos de contacto. */
export const InterestsModal: React.FC<InterestsModalProps> = ({
  experience,
  intereses,
  onRepeat,
  onDelete,
  onClose,
}) => {
  const [busy, setBusy] = useState<string | null>(null);
  const totalPersonas = intereses.reduce((acc, i) => acc + (i.personas || 1), 0);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F291E]/60 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="interests-title"
    >
      <div className="bg-white w-full max-w-lg max-h-[90vh] rounded-2xl border border-[#E5E3DC] shadow-2xl flex flex-col overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E5E3DC] flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#FFF7ED] text-[#C2410C] grid place-items-center shrink-0">
            <Users className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 id="interests-title" className="text-base font-extrabold text-[#111815]">
              {intereses.length} {intereses.length === 1 ? 'persona interesada' : 'personas interesadas'}
              {totalPersonas > intereses.length ? ` · ${totalPersonas} lugares` : ''}
            </h3>
            <p className="text-xs text-[#64748B] truncate">{experience.titulo}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="w-8 h-8 rounded-lg grid place-items-center text-[#475569] hover:bg-[#F1F5F9]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <ul className="flex-1 overflow-y-auto divide-y divide-[#F0EFEA]">
          {intereses.length === 0 && (
            <li className="p-5 text-sm text-[#64748B]">Todavía nadie dejó sus datos.</li>
          )}
          {intereses.map((i) => {
            const wa = buildWhatsAppUrl(i.contacto);
            const isMail = /@/.test(i.contacto);
            const texto = encodeURIComponent(
              `¡Hola ${i.nombre.split(' ')[0]}! Te escribo de INVITÁ: abrimos fecha para "${experience.titulo}".`,
            );
            return (
              <li key={i.id} className="px-5 py-3 space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#111815]">
                      {i.nombre}{' '}
                      <span className="font-normal text-[#64748B]">
                        · {i.personas} {i.personas === 1 ? 'persona' : 'personas'}
                        {i.tipo ? ` · ${TIPOS_RESERVA.find((t) => t.id === i.tipo)?.label}` : ''}
                      </span>
                    </p>
                    <p className="text-xs text-[#475569]">{i.contacto}</p>
                    {i.mensaje && <p className="text-xs text-[#64748B] italic">"{i.mensaje}"</p>}
                    <p className="text-[11px] text-[#94A3B8]">{formatFechaHora(i.creadaEn)}</p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {wa && !isMail && (
                      <a
                        href={`${wa}?text=${texto}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#334155] hover:bg-[#F8FAFC]"
                      >
                        <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                        WhatsApp
                      </a>
                    )}
                    {isMail && (
                      <a
                        href={`mailto:${i.contacto}?subject=${encodeURIComponent(experience.titulo)}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#334155] hover:bg-[#F8FAFC]"
                      >
                        <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                        Correo
                      </a>
                    )}
                    <button
                      type="button"
                      disabled={busy === i.id}
                      onClick={async () => {
                        setBusy(i.id);
                        try {
                          await onDelete(i.id);
                        } finally {
                          setBusy(null);
                        }
                      }}
                      title="Quitar de la lista (ya le avisaste)"
                      aria-label={`Quitar a ${i.nombre}`}
                      className="p-2 rounded-lg text-[#64748B] hover:text-[#DC2626] hover:bg-[#FEF2F2] disabled:opacity-40"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>

        <div className="px-5 py-3.5 border-t border-[#E5E3DC] flex items-center justify-between gap-3">
          <p className="text-[11px] text-[#64748B]">Cuando abras una fecha, escribiles para que reserven.</p>
          <button
            type="button"
            onClick={onRepeat}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] text-white text-sm font-bold whitespace-nowrap"
          >
            <Repeat className="w-4 h-4" aria-hidden="true" />
            Repetir experiencia
          </button>
        </div>
      </div>
    </div>
  );
};
