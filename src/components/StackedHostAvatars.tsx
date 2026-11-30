import React from 'react';
import type { Host } from '../types/cms';
import { ResilientImage } from './ResilientImage';

interface StackedHostAvatarsProps {
  hosts: Host[];
  maxVisible?: number;
  size?: 'sm' | 'md';
}

export const StackedHostAvatars: React.FC<StackedHostAvatarsProps> = ({
  hosts,
  maxVisible = 4,
  size = 'sm',
}) => {
  if (hosts.length === 0) {
    return (
      <span className="text-xs text-[#64748B]">Sin anfitrión asignado</span>
    );
  }

  const visible = hosts.slice(0, maxVisible);
  const overflow = hosts.length - visible.length;
  const dim = size === 'sm' ? 'w-7 h-7' : 'w-9 h-9';
  const namesSummary = hosts.map((h) => h.nombre).join(' + ');

  return (
    <div className="flex items-center gap-2.5 min-w-0">
      <div className="flex items-center -space-x-2 shrink-0" aria-label={`Anfitriones: ${namesSummary}`}>
        {visible.map((host) => (
          <div
            key={host.id}
            title={`${host.nombre} (${host.tipo} · ${host.insignia})`}
            className={`${dim} rounded-full overflow-hidden ring-2 ring-white bg-[#141917] shrink-0`}
          >
            <ResilientImage
              src={host.fotoUrl}
              alt={host.nombre}
              variant="avatar"
              isLogo={host.tipo === 'Agencia'}
              className="w-full h-full"
            />
          </div>
        ))}
        {overflow > 0 && (
          <div
            className={`${dim} rounded-full ring-2 ring-white bg-[#0F291E] text-white text-[11px] font-semibold flex items-center justify-center shrink-0 tabular-nums`}
          >
            +{overflow}
          </div>
        )}
      </div>
      <span className="text-xs font-medium text-[#334155] truncate" title={namesSummary}>
        {namesSummary}
      </span>
    </div>
  );
};
