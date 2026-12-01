import React from 'react';
import { Calendar, MapPin, Star, X } from 'lucide-react';
import type { Experience, Host } from '../types/cms';
import {
  formatDateShort,
  formatExplorers,
  formatGTQ,
  getHostAssignedExperiences,
} from '../utils/cmsLogic';
import { ResilientImage } from './ResilientImage';
import { SocialLinksRow } from './SocialLinksRow';

interface HostDetailDrawerProps {
  host: Host | null;
  experiences: Experience[];
  onClose: () => void;
  onEditHost: (host: Host) => void;
  onOpenExperience: (exp: Experience) => void;
}

export const HostDetailDrawer: React.FC<HostDetailDrawerProps> = ({
  host,
  experiences,
  onClose,
  onEditHost,
  onOpenExperience,
}) => {
  if (!host) return null;

  const assignedExperiences = getHostAssignedExperiences(host.id, experiences);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#0F291E]/55 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="host-drawer-title"
    >
      <div className="bg-white w-full max-w-lg h-full border-l border-[#E5E3DC] shadow-2xl flex flex-col">
        <div className="px-6 py-4 border-b border-[#E5E3DC] flex items-center justify-between">
          <h2 id="host-drawer-title" className="text-base font-extrabold text-[#0F291E]">
            Detalle de anfitrión
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar detalle de anfitrión"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-[#475569] hover:bg-[#F6F5F1]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          <div className="flex items-start gap-4">
            <div className="w-20 h-20 rounded-2xl overflow-hidden bg-[#141917] shrink-0 border border-[#E5E3DC]">
              <ResilientImage
                src={host.fotoUrl}
                alt={host.nombre}
                variant="avatar"
                isLogo={host.tipo === 'Agencia'}
                className="w-full h-full"
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-xl font-extrabold text-[#111815]">
                  {host.nombre}
                </h3>
                <span className="text-xs font-bold text-[#EA580C]">
                  {host.insignia}
                </span>
              </div>
              <p className="text-sm text-[#475569] mt-0.5">
                {host.tipo} · {host.estado}
              </p>
              <p className="text-xs font-semibold text-[#0F766E] mt-1">
                {host.especialidad}
              </p>
              {host.idiomas && host.idiomas.length > 0 && (
                <p className="text-xs text-[#475569] mt-0.5">
                  Habla: {host.idiomas.join(', ')}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 p-4 rounded-xl bg-[#F6F5F1] border border-[#E5E3DC] text-center">
            <div>
              <span className="text-[11px] text-[#64748B] block">Rating</span>
              <span className="inline-flex items-center gap-1 text-base font-extrabold text-[#0F291E] tabular-nums">
                <Star className="w-4 h-4 text-[#D97706] fill-[#D97706]" aria-hidden="true" />
                {host.rating.toFixed(1)}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-[#64748B] block">Exploradores</span>
              <span className="text-base font-extrabold text-[#0F291E] tabular-nums">
                {formatExplorers(host.exploradoresAtendidos)}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-[#64748B] block">Rutas N:M</span>
              <span className="text-base font-extrabold text-[#0F291E] tabular-nums">
                {assignedExperiences.length}
              </span>
            </div>
          </div>

          <div>
            <h4 className="text-xs font-bold text-[#0F291E] mb-1.5">Biografía</h4>
            <p className="text-sm text-[#334155] leading-relaxed">
              {host.biografia}
            </p>
          </div>

          {(host.instagramUrl ||
            host.facebookUrl ||
            host.tiktokUrl ||
            host.whatsappNumber ||
            host.websiteUrl) && (
            <div className="pt-3 border-t border-[#E5E3DC]">
              <h4 className="text-xs font-bold text-[#0F291E] mb-2">
                Redes sociales y contacto
              </h4>
              <SocialLinksRow host={host} showLabels />
            </div>
          )}

          <div className="pt-4 border-t border-[#E5E3DC]">
            <h4 className="text-sm font-bold text-[#0F291E] mb-3">
              Experiencias asignadas ({assignedExperiences.length})
            </h4>

            {assignedExperiences.length > 0 ? (
              <ul className="space-y-3">
                {assignedExperiences.map((exp) => (
                  <li
                    key={exp.id}
                    className="p-3 rounded-xl border border-[#E5E3DC] hover:border-[#0F291E]/40 transition-colors flex items-center gap-3"
                  >
                    <div className="w-14 h-12 rounded-lg overflow-hidden bg-[#141917] shrink-0">
                      <ResilientImage
                        src={exp.imagenPrincipal}
                        alt={exp.titulo}
                        className="w-full h-full"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => onOpenExperience(exp)}
                        className="text-left text-sm font-bold text-[#111815] hover:text-[#EA580C] line-clamp-1"
                      >
                        {exp.titulo}
                      </button>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B] mt-0.5 tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3 h-3" aria-hidden="true" />
                          {exp.destino}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3 h-3" aria-hidden="true" />
                          {formatDateShort(exp.fechaSalida)}
                        </span>
                      </div>
                    </div>
                    <span className="text-sm font-extrabold text-[#0F291E] tabular-nums shrink-0">
                      {formatGTQ(exp.precioGTQ)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-[#64748B] bg-[#F6F5F1] rounded-xl p-4">
                Este anfitrión todavía no está asignado a ninguna experiencia.
              </p>
            )}
          </div>
        </div>

        <div className="px-6 py-4 border-t border-[#E5E3DC] bg-[#F6F5F1] flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-[#CBD5E1] bg-white text-sm font-semibold text-[#334155]"
          >
            Cerrar
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onEditHost(host);
            }}
            className="px-4 py-2 rounded-lg bg-[#0F291E] hover:bg-[#193E2E] text-white text-sm font-bold"
          >
            Editar perfil
          </button>
        </div>
      </div>
    </div>
  );
};
