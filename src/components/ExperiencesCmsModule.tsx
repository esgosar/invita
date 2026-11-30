import React, { useMemo, useState } from 'react';
import {
  Copy,
  Eye,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import type { Experience, Host } from '../types/cms';
import {
  ELEMENT_ORDER,
  ELEMENTS_META,
  filterExperiences,
  formatDateShort,
  formatGTQ,
  getUniqueDestinations,
  resolveExperienceHosts,
} from '../utils/cmsLogic';
import { ResilientImage } from './ResilientImage';
import { StackedHostAvatars } from './StackedHostAvatars';

interface ExperiencesCmsModuleProps {
  experiences: Experience[];
  hosts: Host[];
  scopedHost?: Host | null;
  onCreateExperience: () => void;
  onEditExperience: (exp: Experience) => void;
  onDuplicateExperience: (exp: Experience) => Promise<void>;
  onDeleteExperience: (exp: Experience) => Promise<void>;
  onPreviewExperience: (exp: Experience) => void;
}

export const ExperiencesCmsModule: React.FC<ExperiencesCmsModuleProps> = ({
  experiences,
  hosts,
  scopedHost = null,
  onCreateExperience,
  onEditExperience,
  onDuplicateExperience,
  onDeleteExperience,
  onPreviewExperience,
}) => {
  const [query, setQuery] = useState('');
  const [elementFilter, setElementFilter] = useState('Todos');
  const [destFilter, setDestFilter] = useState('Todos');
  const [hostFilter, setHostFilter] = useState('Todos');
  const [confirmDeleteExp, setConfirmDeleteExp] = useState<Experience | null>(
    null,
  );

  const destinations = useMemo(
    () => getUniqueDestinations(experiences),
    [experiences],
  );

  const filtered = useMemo(
    () =>
      filterExperiences(
        experiences,
        query,
        elementFilter,
        destFilter,
        hostFilter,
      ),
    [experiences, query, elementFilter, destFilter, hostFilter],
  );

  const totalOpenSpots = useMemo(
    () => experiences.reduce((acc, e) => acc + (e.cuposDisponibles || 0), 0),
    [experiences],
  );

  const avgPrice = useMemo(() => {
    if (experiences.length === 0) return 0;
    const sum = experiences.reduce((acc, e) => acc + (e.precioGTQ || 0), 0);
    return Math.round(sum / experiences.length);
  }, [experiences]);

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F291E]">
            {scopedHost
              ? `Mis Experiencias · ${scopedHost.nombre}`
              : 'Gestión de Experiencias'}
          </h1>
          <p className="text-sm text-[#475569] mt-1">
            {scopedHost
              ? 'Publicá, editá y controlá los cupos de tus propias salidas en INVITÁ.'
              : 'Creá, duplicá y conectá cada salida con uno o varios anfitriones verificados.'}
          </p>
        </div>

        <button
          type="button"
          onClick={onCreateExperience}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] text-white text-sm font-bold transition-colors whitespace-nowrap"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          Nueva experiencia
        </button>
      </div>

      {/* Metrics Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-[#E5E3DC] p-4">
          <span className="text-xs font-medium text-[#64748B]">Total de rutas</span>
          <p className="text-2xl font-extrabold text-[#0F291E] mt-1 tabular-nums">
            {experiences.length}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-[#E5E3DC] p-4">
          <span className="text-xs font-medium text-[#64748B]">
            Salidas destacadas
          </span>
          <p className="text-2xl font-extrabold text-[#0F291E] mt-1 tabular-nums">
            {experiences.filter((e) => e.destacada).length}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-[#E5E3DC] p-4">
          <span className="text-xs font-medium text-[#64748B]">Cupos libres</span>
          <p className="text-2xl font-extrabold text-[#0F291E] mt-1 tabular-nums">
            {totalOpenSpots}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-[#E5E3DC] p-4">
          <span className="text-xs font-medium text-[#64748B]">
            Precio promedio
          </span>
          <p className="text-2xl font-extrabold text-[#0F291E] mt-1 tabular-nums">
            {formatGTQ(avgPrice)}
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div
        className={`bg-white rounded-xl border border-[#E5E3DC] p-4 grid grid-cols-1 sm:grid-cols-2 ${
          scopedHost ? 'lg:grid-cols-3' : 'lg:grid-cols-4'
        } gap-3`}
      >
        <div className="relative">
          <Search
            className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar ruta o palabra clave..."
            aria-label="Buscar experiencias"
            className="w-full h-10 pl-9 pr-3 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#0F291E]"
          />
        </div>

        <select
          value={elementFilter}
          onChange={(e) => setElementFilter(e.target.value)}
          aria-label="Filtrar por elemento"
          className="h-10 px-3 rounded-lg border border-[#CBD5E1] text-sm bg-white focus:outline-none focus:border-[#0F291E]"
        >
          <option value="Todos">Todos los elementos</option>
          {ELEMENT_ORDER.map((el) => (
            <option key={el} value={el}>
              Elemento: {el}
            </option>
          ))}
        </select>

        <select
          value={destFilter}
          onChange={(e) => setDestFilter(e.target.value)}
          aria-label="Filtrar por destino"
          className="h-10 px-3 rounded-lg border border-[#CBD5E1] text-sm bg-white focus:outline-none focus:border-[#0F291E]"
        >
          <option value="Todos">Todos los destinos</option>
          {destinations.map((dest) => (
            <option key={dest} value={dest}>
              {dest}
            </option>
          ))}
        </select>

        {!scopedHost && (
          <select
            value={hostFilter}
            onChange={(e) => setHostFilter(e.target.value)}
            aria-label="Filtrar por anfitrión asignado"
            className="h-10 px-3 rounded-lg border border-[#CBD5E1] text-sm bg-white focus:outline-none focus:border-[#0F291E]"
          >
            <option value="Todos">Todos los anfitriones</option>
            {hosts.map((host) => (
              <option key={host.id} value={host.id}>
                {host.nombre} ({host.tipo})
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Table */}
      {filtered.length > 0 ? (
        <div className="bg-white rounded-2xl border border-[#E5E3DC] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E5E3DC] bg-[#F6F5F1]/70 text-xs font-bold text-[#475569]">
                  <th className="py-3.5 px-4">Experiencia</th>
                  <th className="py-3.5 px-4">Elemento · Destino</th>
                  <th className="py-3.5 px-4">Equipo anfitrión (N:M)</th>
                  <th className="py-3.5 px-4">Salida · Cupos</th>
                  <th className="py-3.5 px-4 text-right">Precio</th>
                  <th className="py-3.5 px-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0EFEA] text-sm">
                {filtered.map((exp) => {
                  const assignedHosts = resolveExperienceHosts(exp, hosts);
                  const elMeta = ELEMENTS_META[exp.elemento] || ELEMENTS_META.Fuego;
                  return (
                    <tr
                      key={exp.id}
                      className="hover:bg-[#F8FAFC] transition-colors"
                    >
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3 min-w-[230px]">
                          <div className="w-14 h-11 rounded-lg overflow-hidden bg-[#141917] shrink-0">
                            <ResilientImage
                              src={exp.imagenPrincipal}
                              alt={exp.titulo}
                              className="w-full h-full"
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="font-bold text-[#111815] line-clamp-1">
                              {exp.titulo}
                            </p>
                            <p className="text-xs text-[#64748B]">
                              {exp.duracion} · {exp.dificultad}
                              {exp.destacada ? ' · Destacada' : ''}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-1.5 font-semibold text-[#111815]">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: elMeta.dotColor }}
                            aria-hidden="true"
                          />
                          <span>{exp.elemento}</span>
                        </div>
                        <span className="text-xs text-[#64748B]">
                          {exp.destino}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 max-w-[240px]">
                        <StackedHostAvatars
                          hosts={assignedHosts}
                          maxVisible={3}
                          size="sm"
                        />
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap tabular-nums">
                        <p className="font-medium text-[#111815]">
                          {formatDateShort(exp.fechaSalida)}
                        </p>
                        <p className="text-xs text-[#64748B]">
                          {exp.cuposDisponibles} / {exp.cuposTotales} disponibles
                        </p>
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap font-extrabold text-[#0F291E] tabular-nums">
                        {formatGTQ(exp.precioGTQ)}
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onPreviewExperience(exp)}
                            aria-label={`Ver detalle de ${exp.titulo}`}
                            title="Vista previa"
                            className="p-2 rounded-lg text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0F291E] transition-colors"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onEditExperience(exp)}
                            aria-label={`Editar ${exp.titulo}`}
                            title="Editar experiencia"
                            className="p-2 rounded-lg text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0F291E] transition-colors"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDuplicateExperience(exp)}
                            aria-label={`Duplicar ${exp.titulo}`}
                            title="Duplicar experiencia"
                            className="p-2 rounded-lg text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0F291E] transition-colors"
                          >
                            <Copy className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteExp(exp)}
                            aria-label={`Eliminar ${exp.titulo}`}
                            title="Eliminar experiencia"
                            className="p-2 rounded-lg text-[#475569] hover:bg-[#FEF2F2] hover:text-[#DC2626] transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-[#E5E3DC] p-10 text-center">
          <h3 className="text-base font-bold text-[#0F291E]">
            No hay experiencias que coincidan
          </h3>
          <p className="text-sm text-[#64748B] mt-1">
            Ajustá los filtros o publicá una nueva ruta de aventura en Guatemala.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setElementFilter('Todos');
              setDestFilter('Todos');
              setHostFilter('Todos');
            }}
            className="mt-4 px-4 py-2 rounded-lg border border-[#CBD5E1] text-sm font-semibold text-[#0F291E] hover:bg-[#F6F5F1]"
          >
            Limpiar filtros
          </button>
        </div>
      )}

      {/* Delete confirmation modal */}
      {confirmDeleteExp && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F291E]/60 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="del-exp-title"
        >
          <div className="bg-white w-full max-w-md rounded-2xl border border-[#E5E3DC] p-6 shadow-2xl space-y-4">
            <h3 id="del-exp-title" className="text-lg font-extrabold text-[#111815]">
              ¿Eliminar esta experiencia?
            </h3>
            <p className="text-sm text-[#475569]">
              Vas a eliminar{' '}
              <strong className="text-[#111815]">{confirmDeleteExp.titulo}</strong>.
              Esta acción la quitará de inmediato de la vista pública.
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteExp(null)}
                className="px-4 py-2 rounded-lg border border-[#CBD5E1] text-sm font-semibold text-[#334155]"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={async () => {
                  const target = confirmDeleteExp;
                  setConfirmDeleteExp(null);
                  await onDeleteExperience(target);
                }}
                className="px-4 py-2 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-sm font-bold"
              >
                Sí, eliminar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
