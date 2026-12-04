import React from 'react';
import { Calendar } from 'lucide-react';
import type { Experience, Host } from '../types/cms';
import {
  describeExigencia,
  ELEMENTS_META,
  getExigenciaScore,
  formatDateShort,
  formatGTQ,
  getExperienceElements,
  getSiguienteFecha,
  resolveExperienceHosts,
} from '../utils/cmsLogic';
import { ResilientImage } from './ResilientImage';
import { StackedHostAvatars } from './StackedHostAvatars';

interface ExperienceCardProps {
  experience: Experience;
  hosts: Host[];
  onSelect?: (experience: Experience) => void;
}

export const ExperienceCard: React.FC<ExperienceCardProps> = ({
  experience,
  hosts,
  onSelect,
}) => {
  const assignedHosts = resolveExperienceHosts(experience, hosts);
  const elementList = getExperienceElements(experience);
  const elementMetas = (elementList.length > 0 ? elementList : ['Fuego' as const]).map(
    (el) => ELEMENTS_META[el] || ELEMENTS_META.Fuego,
  );
  const siguiente = getSiguienteFecha(experience);
  const libres = siguiente ? siguiente.libres : 0;
  const lowAvailability = Boolean(siguiente) && libres > 0 && libres <= 4;
  const soldOut = Boolean(siguiente) && libres === 0;

  return (
    <article className="group bg-white rounded-2xl border border-[#E5E3DC] overflow-hidden flex flex-col transition-shadow duration-200 hover:shadow-[0_14px_34px_-16px_rgba(15,41,30,0.28)]">
      <div className="relative aspect-[4/3] overflow-hidden bg-[#141917]">
        <ResilientImage
          src={experience.imagenPrincipal}
          alt={experience.titulo}
          className="w-full h-full transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent pointer-events-none" />

        <div className="absolute bottom-3 left-3.5 right-3.5 flex items-center justify-between gap-2 text-white">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide drop-shadow-sm min-w-0">
            <span className="inline-flex -space-x-0.5 shrink-0" aria-hidden="true">
              {elementMetas.map((m) => (
                <span
                  key={m.id}
                  className="w-2 h-2 rounded-full ring-1 ring-black/20"
                  style={{ backgroundColor: m.dotColor }}
                />
              ))}
            </span>
            <span className="truncate">{elementMetas.map((m) => m.label).join(' · ')}</span>
          </span>
          <span className="text-xs font-semibold tabular-nums drop-shadow-sm">
            {!siguiente
              ? 'Sin fecha aún'
              : soldOut
                ? 'Cupo lleno'
                : lowAvailability
                  ? `Últimos ${libres} lugares`
                  : `${libres} lugares libres`}
          </span>
        </div>
      </div>

      <div className="p-4 flex flex-col flex-1 gap-2.5">
        {/* Clean unboxed typographic metadata (Zero-Pill Discipline) */}
        <div className="flex items-center gap-1.5 text-xs text-[#64748B] font-medium truncate">
          <span className="text-[#0F291E] font-semibold">{experience.destino}</span>
          <span aria-hidden="true">·</span>
          <span>{experience.duracion}</span>
          <span aria-hidden="true">·</span>
          <span>{describeExigencia(getExigenciaScore(experience))}</span>
        </div>

        <h3 className="text-[16px] font-bold leading-snug text-[#111815] line-clamp-2 min-h-[2.75rem]">
          {onSelect ? (
            <button
              type="button"
              onClick={() => onSelect(experience)}
              className="text-left hover:text-[#EA580C] transition-colors focus-visible:outline-none focus-visible:underline"
            >
              {experience.titulo}
            </button>
          ) : (
            experience.titulo
          )}
        </h3>

        <div className="flex items-center gap-3 text-xs text-[#64748B] tabular-nums">
          <span className="inline-flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5 text-[#64748B]" aria-hidden="true" />
            {siguiente ? formatDateShort(siguiente.fecha) : "Sin fecha aún"}
          </span>
        </div>

        <div className="pt-2.5 mt-auto border-t border-[#F0EFEA] flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <StackedHostAvatars hosts={assignedHosts} maxVisible={3} size="sm" />
          </div>
          <div className="text-right shrink-0">
            <span className="block text-[11px] text-[#64748B] leading-none">Por persona</span>
            <span className="text-[17px] font-extrabold text-[#0F291E] tabular-nums">
              {formatGTQ(experience.precioGTQ)}
            </span>
          </div>
        </div>
      </div>
    </article>
  );
};
