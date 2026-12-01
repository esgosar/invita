import React from 'react';
import type { Host } from '../types/cms';

interface Sello {
  label: string;
  cls: string;
}

/**
 * Sellos públicos coherentes con el estado real del anfitrión:
 * solo se muestra "Verificado" cuando el estado es "Activo".
 */
export function getHostSellos(host: Pick<Host, 'insignia' | 'estado'>): Sello[] {
  const verified = host.estado === 'Activo';
  const sellos: Sello[] = [];
  if (host.insignia === 'Pionero') sellos.push({ label: 'Pionero', cls: 'sello-pionero' });
  if (host.insignia === 'Élite') sellos.push({ label: 'Élite', cls: 'sello-elite' });
  if (verified) {
    sellos.push({ label: 'Verificado', cls: 'sello-verde' });
  } else if (host.estado === 'Pendiente de verificación') {
    sellos.push({ label: 'Verificación pendiente', cls: 'sello-pendiente' });
  } else {
    sellos.push({ label: 'Inactivo', cls: 'sello-inactivo' });
  }
  return sellos;
}

export const HostSellos: React.FC<{ host: Pick<Host, 'insignia' | 'estado'> }> = ({ host }) => (
  <>
    {getHostSellos(host).map((s) => (
      <span key={s.label} className={`sello ${s.cls}`}>
        {s.label}
      </span>
    ))}
  </>
);
