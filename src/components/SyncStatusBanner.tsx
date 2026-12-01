import React from 'react';
import { AlertTriangle, CloudUpload, HardDrive } from 'lucide-react';
import type { RemoteStatus } from '../services/dataService';

interface SyncStatusBannerProps {
  status: RemoteStatus;
  isAdmin: boolean;
  publishing: boolean;
  onPublish: () => Promise<void>;
}

/** Avisa en el panel si los datos se guardan en el servidor o sólo en este navegador. */
export const SyncStatusBanner: React.FC<SyncStatusBannerProps> = ({
  status,
  isAdmin,
  publishing,
  onPublish,
}) => {
  if (status === 'online' || status === 'unknown') return null;

  if (status === 'empty') {
    return (
      <section className="rounded-2xl border border-[#0F766E]/30 bg-[#F0FDFA] p-4 flex flex-wrap items-center gap-3 justify-between">
        <div className="flex items-start gap-3 min-w-0">
          <CloudUpload className="w-5 h-5 text-[#0F766E] shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <p className="text-sm font-bold text-[#0F291E]">La base de datos está lista, pero vacía</p>
            <p className="text-xs text-[#475569] mt-0.5">
              {isAdmin
                ? 'Publicá los anfitriones y experiencias de este navegador para que todos los visitantes los vean y puedan reservar.'
                : 'El administrador tiene que publicar los datos antes de que tus cambios se guarden para todos.'}
            </p>
          </div>
        </div>
        {isAdmin && (
          <button
            type="button"
            onClick={() => onPublish()}
            disabled={publishing}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F766E] hover:bg-[#115E59] text-white text-sm font-bold disabled:opacity-60"
          >
            <CloudUpload className="w-4 h-4" aria-hidden="true" />
            {publishing ? 'Publicando…' : 'Publicar datos en el servidor'}
          </button>
        )}
      </section>
    );
  }

  if (status === 'local') {
    if (!isAdmin) return null;
    return (
      <section className="rounded-2xl border border-[#F59E0B]/40 bg-[#FFFBEB] p-4 flex items-start gap-3">
        <HardDrive className="w-5 h-5 text-[#B45309] shrink-0 mt-0.5" aria-hidden="true" />
        <div>
          <p className="text-sm font-bold text-[#0F291E]">Modo local: los datos sólo viven en este navegador</p>
          <p className="text-xs text-[#475569] mt-0.5">
            Los visitantes no ven tus cambios y las reservas no llegan a los anfitriones. Para activarlo,
            en Cloudflare Pages creá una base D1 y agregala en Settings → Bindings con el nombre{' '}
            <code className="font-mono font-bold">DB</code>. Después volvé a desplegar.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="rounded-2xl border border-[#FCA5A5] bg-[#FEF2F2] p-4 flex items-start gap-3">
      <AlertTriangle className="w-5 h-5 text-[#DC2626] shrink-0 mt-0.5" aria-hidden="true" />
      <div>
        <p className="text-sm font-bold text-[#0F291E]">Sin conexión con el servidor</p>
        <p className="text-xs text-[#475569] mt-0.5">
          No se pueden guardar cambios ahora. Revisá tu internet y recargá la página.
        </p>
      </div>
    </section>
  );
};
