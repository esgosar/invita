import React from 'react';
import { AlertTriangle, X } from 'lucide-react';
import type { Experience, Host } from '../types/cms';
import { canSafelyDeleteHost } from '../utils/cmsLogic';

interface DeleteHostModalProps {
  host: Host | null;
  experiences: Experience[];
  onClose: () => void;
  onConfirmDelete: (host: Host) => Promise<void>;
}

export const DeleteHostModal: React.FC<DeleteHostModalProps> = ({
  host,
  experiences,
  onClose,
  onConfirmDelete,
}) => {
  if (!host) return null;

  const { hasActiveAssignments, assignedExperiences, activeExperiences } =
    canSafelyDeleteHost(host.id, experiences);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F291E]/60 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="del-host-title"
    >
      <div className="bg-white w-full max-w-md rounded-2xl border border-[#E5E3DC] p-6 shadow-2xl space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                hasActiveAssignments
                  ? 'bg-[#FFF7ED] text-[#EA580C]'
                  : 'bg-[#FEF2F2] text-[#DC2626]'
              }`}
            >
              <AlertTriangle className="w-5 h-5" aria-hidden="true" />
            </div>
            <h3 id="del-host-title" className="text-lg font-extrabold text-[#111815]">
              {hasActiveAssignments
                ? 'Anfitrión asignado a experiencias'
                : '¿Eliminar este anfitrión?'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar confirmación"
            className="p-1.5 rounded-lg text-[#64748B] hover:bg-[#F6F5F1]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {hasActiveAssignments ? (
          <div className="space-y-3 text-sm text-[#334155]">
            <p>
              <strong className="text-[#111815]">{host.nombre}</strong> está
              asignado actualmente a{' '}
              <strong className="tabular-nums">
                {assignedExperiences.length}
              </strong>{' '}
              {assignedExperiences.length === 1 ? 'experiencia' : 'experiencias'}
              {activeExperiences.length > 0
                ? ` (${activeExperiences.length} con cupos activos)`
                : ''}
              :
            </p>
            <ul className="max-h-36 overflow-y-auto rounded-xl border border-[#FDBA74] bg-[#FFF7ED] p-3 space-y-1.5 text-xs text-[#9A3412]">
              {assignedExperiences.map((exp) => (
                <li key={exp.id} className="font-semibold">
                  • {exp.titulo} ({exp.destino} · {exp.cuposDisponibles} cupos)
                </li>
              ))}
            </ul>
            <p className="text-xs text-[#64748B]">
              Si confirmás la eliminación, se desvinculará automáticamente de esas
              rutas en la relación N:M.
            </p>
          </div>
        ) : (
          <p className="text-sm text-[#475569]">
            Vas a eliminar el perfil de{' '}
            <strong className="text-[#111815]">{host.nombre}</strong>. No tiene
            experiencias activas asignadas.
          </p>
        )}

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-[#CBD5E1] text-sm font-semibold text-[#334155]"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => onConfirmDelete(host)}
            className="px-4 py-2 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-sm font-bold"
          >
            {hasActiveAssignments ? 'Desvincular y eliminar' : 'Sí, eliminar'}
          </button>
        </div>
      </div>
    </div>
  );
};
