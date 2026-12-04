import React, { useMemo, useState } from 'react';
import {
  Check,
  FileUp,
  Repeat,
  Users,
  Clock,
  Copy,
  Eye,
  Mail,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type { Experience, Host, Interes } from '../types/cms';
import {
  ELEMENT_ORDER,
  ELEMENTS_META,
  filterExperiences,
  formatDateShort,
  formatGTQ,
  getExperienceElements,
  getFechasProximas,
  getSiguienteFecha,
  getUniqueDestinations,
  resolveExperienceHosts,
} from '../utils/cmsLogic';
import { InterestsModal } from './InterestsModal';
import { ResilientImage } from './ResilientImage';
import { StackedHostAvatars } from './StackedHostAvatars';

interface ExperiencesCmsModuleProps {
  experiences: Experience[];
  hosts: Host[];
  scopedHost?: Host | null;
  pendingInvitations?: Experience[];
  onCreateExperience: () => void;
  onEditExperience: (exp: Experience) => void;
  onDuplicateExperience: (exp: Experience) => Promise<void>;
  onDeleteExperience: (exp: Experience) => Promise<void>;
  onPreviewExperience: (exp: Experience) => void;
  onAcceptInvitation?: (exp: Experience) => Promise<void>;
  onDeclineInvitation?: (exp: Experience) => Promise<void>;
  /** Contenido extra arriba del módulo (estado del servidor, reservas pendientes). */
  topSlot?: React.ReactNode;
  /** Sólo admin: agregar experiencias desde un archivo. */
  onImportExperiences?: () => void;
  /** Personas interesadas por experiencia (id → lista). */
  interesados?: Record<string, Interes[]>;
  /** Abre el editor para poner nuevas fechas. */
  onRepeatExperience?: (exp: Experience) => void;
  onDeleteInterest?: (id: string) => Promise<void>;
}

export const ExperiencesCmsModule: React.FC<ExperiencesCmsModuleProps> = ({
  experiences,
  hosts,
  scopedHost = null,
  pendingInvitations = [],
  onCreateExperience,
  onEditExperience,
  onDuplicateExperience,
  onDeleteExperience,
  onPreviewExperience,
  onAcceptInvitation,
  onDeclineInvitation,
  topSlot,
  onImportExperiences,
  interesados = {},
  onRepeatExperience,
  onDeleteInterest,
}) => {
  const [interestsFor, setInterestsFor] = useState<Experience | null>(null);
  const [query, setQuery] = useState('');
  const [elementFilter, setElementFilter] = useState('Todos');
  const [destFilter, setDestFilter] = useState('Todos');
  const [hostFilter, setHostFilter] = useState('Todos');
  const [confirmDeleteExp, setConfirmDeleteExp] = useState<Experience | null>(
    null,
  );
  const [respondingId, setRespondingId] = useState<string | null>(null);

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

  const totalInteresados = useMemo(
    () =>
      experiences.reduce(
        (acc, e) => acc + (interesados[e.id] || []).reduce((a, i) => a + (i.personas || 1), 0),
        0,
      ),
    [experiences, interesados],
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

        <div className="flex flex-wrap items-center gap-2">
        {onImportExperiences && (
          <button
            type="button"
            onClick={onImportExperiences}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-[#0F291E] text-sm font-bold whitespace-nowrap"
          >
            <FileUp className="w-4 h-4" aria-hidden="true" />
            Importar experiencias
          </button>
        )}
        <button
          type="button"
          onClick={onCreateExperience}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] text-white text-sm font-bold transition-colors whitespace-nowrap"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          Nueva experiencia
        </button>
        </div>
      </div>

      {topSlot}

      {/* Pending collaboration invitations for scoped host */}
      {scopedHost && pendingInvitations.length > 0 && (
        <section
          aria-label="Invitaciones para colaborar"
          className="bg-[#FFFBEB] rounded-2xl border border-[#F59E0B]/40 p-5 space-y-3"
        >
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#F59E0B]/20 text-[#B45309] flex items-center justify-center shrink-0">
                <Mail className="w-4 h-4" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-sm font-extrabold text-[#111815]">
                  Invitaciones para colaborar ({pendingInvitations.length})
                </h2>
                <p className="text-xs text-[#64748B]">
                  Te invitaron a sumarte como guía o co-anfitrión. Aceptá para unirte al equipo y gestionar esta salida.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {pendingInvitations.map((inv) => {
              const inviterNames = resolveExperienceHosts(inv, hosts)
                .map((h) => h.nombre)
                .join(' + ');
              const busy = respondingId === inv.id;
              return (
                <div
                  key={inv.id}
                  className="bg-white rounded-xl border border-[#E5E3DC] p-3.5 flex items-center gap-3 justify-between flex-wrap sm:flex-nowrap"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div className="w-12 h-12 rounded-lg overflow-hidden bg-[#141917] shrink-0">
                      <ResilientImage
                        src={inv.imagenPrincipal}
                        alt={inv.titulo}
                        className="w-full h-full"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#111815] truncate">
                        {inv.titulo}
                      </p>
                      <p className="text-xs text-[#64748B] truncate">
                        Invita: {inviterNames || 'Anfitrión INVITÁ'} · {formatDateShort(inv.fechaSalida)} · {formatGTQ(inv.precioGTQ)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onPreviewExperience(inv)}
                      title="Ver página de la experiencia"
                      aria-label={`Ver ${inv.titulo}`}
                      className="px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#334155] hover:bg-[#F8FAFC]"
                    >
                      Ver
                    </button>
                    {onDeclineInvitation && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={async () => {
                          setRespondingId(inv.id);
                          try {
                            await onDeclineInvitation(inv);
                          } finally {
                            setRespondingId(null);
                          }
                        }}
                        aria-label={`Rechazar invitación de ${inv.titulo}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] text-xs font-semibold text-[#DC2626] hover:bg-[#FEE2E2] disabled:opacity-50"
                      >
                        <X className="w-3.5 h-3.5" aria-hidden="true" />
                        Rechazar
                      </button>
                    )}
                    {onAcceptInvitation && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={async () => {
                          setRespondingId(inv.id);
                          try {
                            await onAcceptInvitation(inv);
                          } finally {
                            setRespondingId(null);
                          }
                        }}
                        aria-label={`Aceptar invitación de ${inv.titulo}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-bold disabled:opacity-50"
                      >
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        Aceptar
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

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
            Con transporte incluido
          </span>
          <p className="text-2xl font-extrabold text-[#0F291E] mt-1 tabular-nums">
            {experiences.filter((e) => e.incluyeTransporte).length}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-[#E5E3DC] p-4">
          <span className="text-xs font-medium text-[#64748B]">Personas interesadas</span>
          <p className="text-2xl font-extrabold text-[#0F291E] mt-1 tabular-nums">
            {totalInteresados}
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
                              {exp.oculta && (
                                <span className="ml-1.5 inline-flex items-center px-1.5 py-0.5 rounded bg-[#F1F5F9] text-[10px] font-bold text-[#475569] align-middle">
                                  OCULTA
                                </span>
                              )}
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
                          <span>{getExperienceElements(exp).join(' · ')}</span>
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
                        {Array.isArray(exp.invitacionesPendientesIds) &&
                          exp.invitacionesPendientesIds.length > 0 && (
                            <span className="inline-flex items-center gap-1 mt-1 text-[11px] font-semibold text-[#B45309]">
                              <Clock className="w-3 h-3" aria-hidden="true" />
                              +{exp.invitacionesPendientesIds.length}{' '}
                              {exp.invitacionesPendientesIds.length === 1
                                ? 'invitación pendiente'
                                : 'invitaciones pendientes'}
                            </span>
                          )}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap tabular-nums">
                        {(() => {
                          const sig = getSiguienteFecha(exp);
                          const lista = interesados[exp.id] || [];
                          const personasInt = lista.reduce((a, i) => a + (i.personas || 1), 0);
                          if (sig) {
                            return (
                              <>
                                <p className="font-medium text-[#111815]">{formatDateShort(sig.fecha)}</p>
                                <p className="text-xs text-[#64748B]">
                                  {sig.libres} de {exp.cuposTotales} libres
                                  {getFechasProximas(exp).length > 1
                                    ? ` · +${getFechasProximas(exp).length - 1} fechas`
                                    : ''}
                                </p>
                              </>
                            );
                          }
                          return (
                            <div className="space-y-1">
                              <p className="text-xs font-semibold text-[#B45309]">Sin fechas próximas</p>
                              <div className="flex flex-wrap gap-1">
                                {onRepeatExperience && (
                                  <button
                                    type="button"
                                    onClick={() => onRepeatExperience(exp)}
                                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#EA580C] hover:bg-[#C2410C] text-white text-[11px] font-bold"
                                  >
                                    <Repeat className="w-3 h-3" aria-hidden="true" />
                                    Repetir experiencia
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => setInterestsFor(exp)}
                                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[11px] font-bold ${
                                    personasInt > 0
                                      ? 'border-[#FDBA74] bg-[#FFF7ED] text-[#C2410C]'
                                      : 'border-[#E5E3DC] text-[#64748B]'
                                  }`}
                                >
                                  <Users className="w-3 h-3" aria-hidden="true" />
                                  {personasInt} interesad{personasInt === 1 ? 'a' : 'as'}
                                </button>
                              </div>
                            </div>
                          );
                        })()}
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
      {interestsFor && (
        <InterestsModal
          experience={interestsFor}
          intereses={interesados[interestsFor.id] || []}
          onRepeat={() => {
            const exp = interestsFor;
            setInterestsFor(null);
            onRepeatExperience?.(exp);
          }}
          onDelete={async (id) => {
            await onDeleteInterest?.(id);
          }}
          onClose={() => setInterestsFor(null)}
        />
      )}
    </div>
  );
};
