import React, { useMemo, useState } from 'react';
import { Check, Lock, Search, X } from 'lucide-react';
import type { Host } from '../types/cms';
import { ResilientImage } from './ResilientImage';

interface MultiHostSelectorProps {
  hosts: Host[];
  selectedIds: string[];
  lockedHostId?: string;
  onChange: (nextIds: string[]) => void;
  error?: string;
}

export const MultiHostSelector: React.FC<MultiHostSelectorProps> = ({
  hosts,
  selectedIds,
  lockedHostId,
  onChange,
  error,
}) => {
  const [query, setQuery] = useState('');

  const selectedHosts = useMemo(() => {
    const map = new Map(hosts.map((h) => [h.id, h]));
    return selectedIds.map((id) => map.get(id)).filter((h): h is Host => Boolean(h));
  }, [hosts, selectedIds]);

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

  const hasCollaborators = lockedHostId
    ? selectedIds.some((id) => id !== lockedHostId)
    : selectedIds.length > 0;

  const toggleHost = (hostId: string) => {
    if (lockedHostId && hostId === lockedHostId) {
      return;
    }
    if (selectedIds.includes(hostId)) {
      onChange(selectedIds.filter((id) => id !== hostId));
    } else {
      onChange([...selectedIds, hostId]);
    }
  };

  const handleClear = () => {
    if (lockedHostId) {
      onChange([lockedHostId]);
    } else {
      onChange([]);
    }
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-[#0F291E]">
          {lockedHostId
            ? `Anfitriones y guías colaboradores · ${selectedIds.length} ${selectedIds.length === 1 ? 'asignado' : 'asignados'}`
            : `Anfitriones y colaboradores (N:M) · ${selectedIds.length} seleccionados`}
        </span>
        {hasCollaborators && (
          <button
            type="button"
            onClick={handleClear}
            className="text-xs font-semibold text-[#64748B] hover:text-[#DC2626]"
          >
            {lockedHostId ? 'Quitar colaboradores' : 'Quitar todos'}
          </button>
        )}
      </div>

      {lockedHostId && (
        <p className="text-xs text-[#64748B]">
          Tu cuenta permanece vinculada; podés añadir o quitar otros guías y agencias para colaborar en esta experiencia.
        </p>
      )}

      {/* Selected hosts chips */}
      {selectedHosts.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {selectedHosts.map((host) => {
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
                <span className="text-white/60 text-[11px]">
                  ({isLocked ? 'Tu cuenta' : host.tipo === 'Agencia' ? 'Agencia' : 'Guía'})
                </span>
                {isLocked ? (
                  <Lock className="w-3 h-3 text-white/70 ml-0.5" aria-label="Cuenta propietaria fija" />
                ) : (
                  <button
                    type="button"
                    onClick={() => toggleHost(host.id)}
                    aria-label={`Quitar a ${host.nombre}`}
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
            placeholder="Buscá guía o agencia para colaborar (ej. Jef, Natalia, A La Torre GT)..."
            aria-label="Filtrar anfitriones para asignar"
            className="w-full bg-transparent text-xs sm:text-sm text-[#111815] placeholder:text-[#94A3B8] focus:outline-none"
          />
        </div>

        <div className="max-h-48 overflow-y-auto divide-y divide-[#F0EFEA]">
          {filteredHosts.length > 0 ? (
            filteredHosts.map((host) => {
              const isSelected = selectedIds.includes(host.id);
              const isLocked = Boolean(lockedHostId && host.id === lockedHostId);
              return (
                <button
                  key={host.id}
                  type="button"
                  onClick={() => toggleHost(host.id)}
                  disabled={isLocked}
                  aria-pressed={isSelected}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 text-left transition-colors ${
                    isLocked
                      ? 'bg-[#F6F5F1] cursor-default'
                      : isSelected
                        ? 'bg-[#FFF7ED]'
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
                  <div
                    className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 border ${
                      isLocked
                        ? 'bg-[#0F291E] border-[#0F291E] text-white'
                        : isSelected
                          ? 'bg-[#EA580C] border-[#EA580C] text-white'
                          : 'border-[#CBD5E1] bg-white'
                    }`}
                  >
                    {isLocked ? (
                      <Lock className="w-3 h-3" aria-hidden="true" />
                    ) : (
                      isSelected && <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                  </div>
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
