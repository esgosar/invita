import React from 'react';
import { Calendar, Check, Clock, MapPin, ShieldCheck, Star, Users, X } from 'lucide-react';
import type { Experience, Host } from '../types/cms';
import {
  ELEMENTS_META,
  formatDateShort,
  formatExplorers,
  formatGTQ,
  resolveExperienceHosts,
} from '../utils/cmsLogic';
import { ResilientImage } from './ResilientImage';
import { SocialLinksRow } from './SocialLinksRow';

interface ExperienceDetailModalProps {
  experience: Experience | null;
  hosts: Host[];
  onClose: () => void;
  onEditInCms?: (experience: Experience) => void;
}

export const ExperienceDetailModal: React.FC<ExperienceDetailModalProps> = ({
  experience,
  hosts,
  onClose,
  onEditInCms,
}) => {
  if (!experience) return null;

  const assignedHosts = resolveExperienceHosts(experience, hosts);
  const elMeta = ELEMENTS_META[experience.elemento] || ELEMENTS_META.Fuego;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F291E]/60 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="exp-detail-title"
    >
      <div className="bg-white w-full max-w-3xl max-h-[90vh] rounded-2xl border border-[#E5E3DC] shadow-2xl overflow-hidden flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E5E3DC]">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#475569]">
            <span
              className="w-2.5 h-2.5 rounded-full"
              style={{ backgroundColor: elMeta.dotColor }}
              aria-hidden="true"
            />
            <span>Elemento {elMeta.label}</span>
            <span aria-hidden="true">·</span>
            <span>{experience.destino}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar detalle de experiencia"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-[#475569] hover:bg-[#F6F5F1] hover:text-[#0F291E] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-stretch">
            <div className="md:col-span-6 aspect-[4/3] md:aspect-auto md:min-h-[240px] rounded-xl overflow-hidden bg-[#141917]">
              <ResilientImage
                src={experience.imagenPrincipal}
                alt={experience.titulo}
                className="w-full h-full"
              />
            </div>

            <div className="md:col-span-6 flex flex-col justify-between gap-4">
              <div>
                <h2
                  id="exp-detail-title"
                  className="text-2xl font-extrabold text-[#111815] leading-tight"
                >
                  {experience.titulo}
                </h2>
                <p className="mt-3 text-sm text-[#475569] leading-relaxed">
                  {experience.descripcion}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-4 border-t border-[#F0EFEA] text-sm">
                <div className="flex items-center gap-2 text-[#334155]">
                  <Calendar className="w-4 h-4 text-[#EA580C] shrink-0" aria-hidden="true" />
                  <span className="tabular-nums">{formatDateShort(experience.fechaSalida)}</span>
                </div>
                <div className="flex items-center gap-2 text-[#334155]">
                  <Clock className="w-4 h-4 text-[#EA580C] shrink-0" aria-hidden="true" />
                  <span>{experience.duracion}</span>
                </div>
                <div className="flex items-center gap-2 text-[#334155]">
                  <MapPin className="w-4 h-4 text-[#EA580C] shrink-0" aria-hidden="true" />
                  <span>{experience.destino}</span>
                </div>
                <div className="flex items-center gap-2 text-[#334155]">
                  <Users className="w-4 h-4 text-[#EA580C] shrink-0" aria-hidden="true" />
                  <span className="tabular-nums">
                    {experience.cuposDisponibles} / {experience.cuposTotales} cupos
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Qué incluye */}
          <div className="pt-5 border-t border-[#E5E3DC]">
            <h3 className="text-sm font-bold text-[#0F291E] mb-3">
              Lo que incluye esta salida
            </h3>
            {experience.incluye.length > 0 ? (
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {experience.incluye.map((item, idx) => (
                  <li
                    key={`${item}-${idx}`}
                    className="flex items-start gap-2 text-sm text-[#334155]"
                  >
                    <Check
                      className="w-4 h-4 text-[#0F766E] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-[#64748B]">
                Consultá el detalle logístico con el equipo anfitrión.
              </p>
            )}
          </div>

          {/* Equipo anfitrión N:M */}
          <div className="pt-5 border-t border-[#E5E3DC]">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h3 className="text-sm font-bold text-[#0F291E]">
                ¿Con quién vas? Equipo asignado ({assignedHosts.length})
              </h3>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-[#0F766E]">
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                Anfitriones verificados
              </span>
            </div>

            {assignedHosts.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {assignedHosts.map((host) => (
                  <div
                    key={host.id}
                    className="flex items-center gap-3 p-3 rounded-xl border border-[#E5E3DC] bg-[#F6F5F1]/60"
                  >
                    <div className="w-12 h-12 rounded-xl overflow-hidden bg-[#141917] shrink-0">
                      <ResilientImage
                        src={host.fotoUrl}
                        alt={host.nombre}
                        variant="avatar"
                        isLogo={host.tipo === 'Agencia'}
                        className="w-full h-full"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-[#111815] truncate">
                          {host.nombre}
                        </span>
                        <span className="text-xs font-semibold text-[#EA580C]">
                          {host.insignia}
                        </span>
                      </div>
                      <p className="text-xs text-[#475569] truncate">
                        {host.tipo} · {host.especialidad}
                      </p>
                      <p className="text-xs text-[#64748B] flex items-center gap-1.5 mt-0.5 tabular-nums">
                        <Star className="w-3 h-3 text-[#D97706] fill-[#D97706]" aria-hidden="true" />
                        <span>{host.rating.toFixed(1)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatExplorers(host.exploradoresAtendidos)} exploradores</span>
                      </p>
                      <SocialLinksRow host={host} className="mt-1.5" />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-[#64748B]">
                Aún no hay guías o agencias vinculados a esta experiencia.
              </p>
            )}
          </div>
        </div>

        <div className="px-6 py-4 bg-[#F6F5F1] border-t border-[#E5E3DC] flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="block text-xs text-[#64748B]">Precio por explorador</span>
            <span className="text-2xl font-extrabold text-[#0F291E] tabular-nums">
              {formatGTQ(experience.precioGTQ)}
            </span>
          </div>
          <div className="flex items-center gap-3">
            {onEditInCms && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEditInCms(experience);
                }}
                className="px-4 py-2.5 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-sm font-semibold text-[#0F291E] transition-colors"
              >
                Editar en CMS
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] text-white text-sm font-semibold transition-colors"
            >
              Cerrar vista
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
