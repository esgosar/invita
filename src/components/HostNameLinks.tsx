import React from 'react';
import type { Host } from '../types/cms';

export function hostProfileHref(hostId: string): string {
  return `/anfitrion?id=${encodeURIComponent(hostId)}`;
}

/** Navega al perfil del anfitrión sin recargar la página (la app escucha popstate). */
export function goToHostProfile(hostId: string): void {
  window.history.pushState({}, '', hostProfileHref(hostId));
  window.dispatchEvent(new PopStateEvent('popstate'));
  window.scrollTo({ top: 0 });
}

interface HostNameLinksProps {
  hosts: Host[];
  fallback?: string;
  separator?: string;
  /** Envuelve cada nombre en <b>. */
  bold?: boolean;
}

/** Nombres de anfitriones, cada uno con enlace a su perfil público. */
export const HostNameLinks: React.FC<HostNameLinksProps> = ({
  hosts,
  fallback = 'INVITÁ',
  separator = ' + ',
  bold = false,
}) => {
  if (hosts.length === 0) return <>{fallback}</>;
  return (
    <>
      {hosts.map((h, idx) => (
        <React.Fragment key={h.id}>
          {idx > 0 && separator}
          <a
            href={hostProfileHref(h.id)}
            className="anf-link"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              goToHostProfile(h.id);
            }}
          >
            {bold ? <b>{h.nombre}</b> : h.nombre}
          </a>
        </React.Fragment>
      ))}
    </>
  );
};
