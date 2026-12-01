import React, { useMemo, useState } from 'react';
import { Check, Clock, Lock, MailPlus, Search, X } from 'lucide-react';
import type { Host } from '../types/cms';
import {
  normalizeCollaborationState,
  toggleHostCollaborationSelection,
} from '../utils/cmsLogic';
import { ResilientImage } from './ResilientImage';

interface MultiHostSelectorProps {
  hosts: Host[];
  selectedIds: string[];
  pendingIds?: string[];
  lockedHostId?: string;
  onChange: (nextConfirmedIds: string[], nextPendingIds: string[]) => void;
  error?: string;
}

export const MultiHostSelector: React.FC<MultiHostSelectorProps> = ({
  hosts,
  selectedIds,
  pendingIds = [],
  lockedHostId,
  onChange,
  error,
}) => {
  const [query, setQuery] = useState('');

  const hostMap = useMemo(() => new Map(hosts.map((h) => [h.id, h])), [hosts]);

  const confirmedHosts = useMemo(
    () =>
      selectedIds
        .map((id) => hostMap.get(id))
        .filter((h): h is Host => Boolean(h)),
    [hostMap, selectedIds],
  );

  const pendingHosts = useMemo(
    () =>
      pendingIds
        .filter((id) => !selectedIds.includes(id))
        .map((id) => hostMap.get(id))
        .filter((h): h is Host => Boolean(h)),
    [hostMap, pendingIds, selectedIds],
  );

  const filteredHosts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return hosts.filter((host) => {
      if (!q) return true;
      return (
        host.nombre.toLowerCase().includes(q) ||
        host.tipo.toLowerCase().includes(q) ||
        host.especialidad.toLowerCase().includes(q)
      );
    });
  }, [hosts, query]);

  const hasRemovable = lockedHostId
    ? selectedIds.some((id) => id !== lockedHostId) || pendingIds.length > 0
    : selectedIds.length > 0 || pendingIds.length > 0;

  const handleToggle = (hostId: string) => {
    const next = toggleHostCollaborationSelection({
      hostId,
      anfitrionesIds: selectedIds,
      invitacionesPendientesIds: pendingIds,
      lockedHostId,
    });
    onChange(next.anfitrionesIds, next.invitacionesPendientesIds);
  };

  const handleClearCollaborators = () => {
    const next = normalizeCollaborationState(
      lockedHostId ? [lockedHostId] : [],
      [],
      lockedHostId,
    );
    onChange(next.anfitrionesIds, next.invitacionesPendientesIds);
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-[#0F291E]">
          Anfitriones y colaboradores · {selectedIds.length} confirmados
          {pendingHosts.length > 0
            ? ` · ${pendingHosts.length} invitación${pendingHosts.length === 1 ? '' : 'es'} pendiente${pendingHosts.length === 1 ? '' : 's'}`
            : ''}
        </span>
        {hasRemovable && (
          <button
            type="button"
            onClick={handleClearCollaborators}
            className="text-xs font-semibold text-[#64748B] hover:text-[#DC2626]"
          >
            {lockedHostId ? 'Quitar colaboradores' : 'Quitar todos'}
          </button>
        )}
      </div>

      <p className="text-xs text-[#64748B]">
        {lockedHostId
          ? 'Al elegir otros guías o agencias, se les enviará una invitación a colaborar y aparecerán en la experiencia cuando la acepten.'
          : selectedIds.length === 0
            ? 'Seleccioná primero al anfitrión titular; los siguientes guías recibirán una invitación a colaborar hasta que acepten.'
            : 'Los guías adicionales que selecciones recibirán una invitación pendiente y se sumarán al equipo al aceptarla.'}
      </p>

      {/* Confirmed hosts chips */}
      {confirmedHosts.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {confirmedHosts.map((host) => {
            const isLocked = Boolean(lockedHostId && host.id === lockedHostId);
            return (
              <div
                key={host.id}
                className="inline-flex items-center gap-2 pl-1.5 pr-2 py-1 rounded-lg bg-[#0F291E] text-white text-xs font-medium"
              >
                <div className="w-5 h-5 rounded-full overflow-hidden bg-[#18201D] shrink-0">
                  <ResilientImage
                    src={host.fotoUrl}
                    alt={host.nombre}
                    variant="avatar"
                    isLogo={host.tipo === 'Agencia'}
                    className="w-full h-full"
                  />
                </div>
                <span>{host.nombre}</span>
                <span className="text-white/70 text-[11px]">
                  ({isLocked ? 'Tu cuenta' : 'Confirmado'})
                </span>
                {isLocked ? (
                  <Lock className="w-3 h-3 text-white/70 ml-0.5" aria-label="Cuenta propietaria fija" />
                ) : (
                  <button
                    type="button"
                    onClick={() => handleToggle(host.id)}
                    aria-label={`Quitar colaborador ${host.nombre}`}
                    className="p-0.5 rounded hover:bg-white/20 transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Pending collaboration invitation chips */}
      {pendingHosts.length > 0 && (
        <div className="space-y-1.5">
          <span className="block text-[11px] font-bold uppercase tracking-wide text-[#B45309]">
            Invitaciones enviadas (pendientes de aceptar)
          </span>
          <div className="flex flex-wrap gap-2">
            {pendingHosts.map((host) => (
              <div
                key={host.id}
                className="inline-flex items-center gap-2 pl-1.5 pr-2 py-1 rounded-lg bg-[#FEF3C7] border border-[#F59E0B]/40 text-[#92400E] text-xs font-semibold"
              >
                <div className="w-5 h-5 rounded-full overflow-hidden bg-[#18201D] shrink-0">
                  <ResilientImage
                    src={host.fotoUrl}
                    alt={host.nombre}
                    variant="avatar"
                    isLogo={host.tipo === 'Agencia'}
                    className="w-full h-full"
                  />
                </div>
                <span>{host.nombre}</span>
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#B45309]">
                  <Clock className="w-3 h-3" aria-hidden="true" />
                  Pendiente
                </span>
                <button
                  type="button"
                  onClick={() => handleToggle(host.id)}
                  aria-label={`Cancelar invitación a ${host.nombre}`}
                  className="p-0.5 rounded hover:bg-[#F59E0B]/20 transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Search & List */}
      <div
        className={`rounded-xl border ${
          error ? 'border-[#DC2626]' : 'border-[#CBD5E1]'
        } bg-white overflow-hidden`}
      >
        <div className="flex items-center gap-2 px-3 py-2 border-b border-[#E5E3DC] bg-[#F6F5F1]/60">
          <Search className="w-4 h-4 text-[#64748B] shrink-0" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscá guía o agencia para invitar a colaborar..."
            aria-label="Filtrar anfitriones para invitar"
            className="w-full bg-transparent text-xs sm:text-sm text-[#111815] placeholder:text-[#94A3B8] focus:outline-none"
          />
        </div>

        <div className="max-h-48 overflow-y-auto divide-y divide-[#F0EFEA]">
          {filteredHosts.length > 0 ? (
            filteredHosts.map((host) => {
              const isConfirmed = selectedIds.includes(host.id);
              const isPending = !isConfirmed && pendingIds.includes(host.id);
              const isLocked = Boolean(lockedHostId && host.id === lockedHostId);
              const willBePrimary = !lockedHostId && selectedIds.length === 0 && !isConfirmed && !isPending;

              return (
                <button
                  key={host.id}
                  type="button"
                  onClick={() => handleToggle(host.id)}
                  disabled={isLocked}
                  aria-pressed={isConfirmed || isPending}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 text-left transition-colors ${
                    isLocked
                      ? 'bg-[#F6F5F1] cursor-default'
                      : isConfirmed
                        ? 'bg-[#ECFDF5]/60 hover:bg-[#ECFDF5]'
                        : isPending
                          ? 'bg-[#FFFBEB] hover:bg-[#FEF3C7]/60'
                          : 'hover:bg-[#F8FAFC]'
                  }`}
                >
                  <div className="w-8 h-8 rounded-full overflow-hidden bg-[#141917] shrink-0">
                    <ResilientImage
                      src={host.fotoUrl}
                      alt={host.nombre}
                      variant="avatar"
                      isLogo={host.tipo === 'Agencia'}
                      className="w-full h-full"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-[#111815] truncate">
                        {host.nombre}
                      </span>
                      <span className="text-[11px] font-semibold text-[#EA580C] shrink-0">
                        {isLocked ? 'Tu cuenta' : host.insignia}
                      </span>
                    </div>
                    <p className="text-xs text-[#64748B] truncate">
                      {host.tipo} · {host.especialidad}
                    </p>
                  </div>

                  {isLocked ? (
                    <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#0F291E] text-white text-[11px] font-semibold shrink-0">
                      <Lock className="w-3 h-3" aria-hidden="true" />
                      Titular
                    </span>
                  ) : isConfirmed ? (
                    <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#0F766E] text-white text-[11px] font-semibold shrink-0">
                      <Check className="w-3 h-3" aria-hidden="true" />
                      Confirmado
                    </span>
                  ) : isPending ? (
                    <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#FEF3C7] border border-[#F59E0B]/40 text-[#92400E] text-[11px] font-semibold shrink-0">
                      <Clock className="w-3 h-3" aria-hidden="true" />
                      Invitado
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-[#CBD5E1] bg-white text-[#0F291E] text-[11px] font-semibold shrink-0">
                      <MailPlus className="w-3 h-3" aria-hidden="true" />
                      {willBePrimary ? 'Titular' : 'Invitar'}
                    </span>
                  )}
                </button>
              );
            })
          ) : (
            <p className="p-4 text-xs text-center text-[#64748B]">
              No hay anfitriones que coincidan con "{query}".
            </p>
          )}
        </div>
      </div>

      {error && <p className="text-xs font-medium text-[#DC2626]">{error}</p>}
    </div>
  );
};
