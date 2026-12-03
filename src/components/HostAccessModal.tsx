import React, { useMemo, useState } from 'react';
import { KeyRound, Link2, Trash2, UserPlus, X } from 'lucide-react';
import type { Host, HostAccountSummary } from '../types/cms';

interface HostAccessModalProps {
  host: Host;
  hosts: Host[];
  accounts: HostAccountSummary[];
  onSave: (payload: {
    hostId: string;
    username: string;
    password?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  onRemove?: (username: string) => Promise<void>;
  onClose: () => void;
}

function suggestUsername(nombre: string): string {
  return nombre
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '')
    .slice(0, 20);
}

/** Usuarios con los que un anfitrión entra al panel: vincular existentes o crear nuevos. */
export const HostAccessModal: React.FC<HostAccessModalProps> = ({
  host,
  hosts,
  accounts,
  onSave,
  onRemove,
  onClose,
}) => {
  const hostName = (id: string) => hosts.find((h) => h.id === id)?.nombre || '';
  const linked = useMemo(() => accounts.filter((a) => a.hostId === host.id), [accounts, host.id]);
  const others = useMemo(() => accounts.filter((a) => a.hostId !== host.id), [accounts, host.id]);

  const [linkUser, setLinkUser] = useState(others[0]?.username || '');
  const [newUser, setNewUser] = useState(suggestUsername(host.nombre));
  const [newPass, setNewPass] = useState('');
  const [busy, setBusy] = useState<'link' | 'create' | string | null>(null);
  const [error, setError] = useState('');

  const run = async (kind: string, fn: () => Promise<void>) => {
    setBusy(kind);
    setError('');
    try {
      await fn();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo completar.');
    } finally {
      setBusy(null);
    }
  };

  const linkTarget = accounts.find((a) => a.username === linkUser);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F291E]/60 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="host-access-title"
    >
      <div className="bg-white w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-2xl border border-[#E5E3DC] p-6 shadow-2xl space-y-5">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#0F291E] text-white flex items-center justify-center shrink-0">
            <KeyRound className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="flex-1">
            <h3 id="host-access-title" className="text-base font-extrabold text-[#111815]">
              Acceso de {host.nombre}
            </h3>
            <p className="text-xs text-[#64748B]">
              Con estos usuarios entra por &ldquo;Iniciar sesión&rdquo; y ve solo sus rutas y reservas.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="w-8 h-8 rounded-lg grid place-items-center text-[#475569] hover:bg-[#F1F5F9]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Usuarios vinculados */}
        <section className="space-y-2">
          <h4 className="text-xs font-bold text-[#0F291E]">Usuarios vinculados ({linked.length})</h4>
          {linked.length === 0 ? (
            <p className="text-xs text-[#64748B] bg-[#F8FAFC] border border-dashed border-[#CBD5E1] rounded-lg p-3">
              Todavía no tiene usuario. Vinculá uno existente o creá uno nuevo.
            </p>
          ) : (
            <ul className="space-y-1.5">
              {linked.map((a) => (
                <li
                  key={a.username}
                  className="flex items-center justify-between gap-2 rounded-lg border border-[#E5E3DC] px-3 py-2"
                >
                  <span className="text-sm">
                    <b className="font-mono">@{a.username}</b>{' '}
                    <span className="text-[11px] text-[#64748B]">
                      {a.source === 'env' ? '· clave en Cloudflare (HOST_ACCOUNTS)' : '· clave guardada en el panel'}
                    </span>
                  </span>
                  {onRemove && (
                    <button
                      type="button"
                      disabled={busy === a.username}
                      onClick={() => run(a.username, () => onRemove(a.username))}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#DC2626] hover:underline disabled:opacity-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      {a.source === 'env' ? 'Desvincular' : 'Eliminar'}
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Vincular existente */}
        <section className="space-y-2 rounded-xl border border-[#E5E3DC] bg-[#FAF9F6] p-3.5">
          <h4 className="flex items-center gap-1.5 text-xs font-bold text-[#0F291E]">
            <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
            Vincular un usuario que ya tiene clave
          </h4>
          {others.length === 0 ? (
            <p className="text-xs text-[#64748B]">No hay otros usuarios guardados.</p>
          ) : (
            <>
              <div className="flex gap-2">
                <select
                  value={linkUser}
                  onChange={(e) => setLinkUser(e.target.value)}
                  aria-label="Usuario existente"
                  className="flex-1 min-w-0 h-10 px-3 rounded-lg border border-[#CBD5E1] bg-white text-sm focus:outline-none focus:border-[#0F291E]"
                >
                  {others.map((a) => (
                    <option key={a.username} value={a.username}>
                      @{a.username} —{' '}
                      {a.hostId ? `ahora con ${hostName(a.hostId) || a.hostId}` : 'sin anfitrión'}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={!linkUser || busy === 'link'}
                  onClick={() =>
                    run('link', async () => {
                      const r = await onSave({ hostId: host.id, username: linkUser });
                      if (!r.ok) throw new Error(r.error);
                    })
                  }
                  className="px-4 h-10 rounded-lg bg-[#0F291E] hover:bg-[#1a3d2e] text-white text-sm font-bold disabled:opacity-60"
                >
                  {busy === 'link' ? 'Vinculando…' : 'Vincular'}
                </button>
              </div>
              {linkTarget?.hostId && (
                <p className="text-[11px] text-[#92400E]">
                  @{linkTarget.username} dejará de entrar como {hostName(linkTarget.hostId) || 'su anfitrión actual'}.
                  Conserva su misma clave.
                </p>
              )}
            </>
          )}
        </section>

        {/* Crear nuevo */}
        <form
          className="space-y-2 rounded-xl border border-[#E5E3DC] p-3.5"
          onSubmit={(e) => {
            e.preventDefault();
            run('create', async () => {
              if (newPass.length < 6) throw new Error('La clave debe tener al menos 6 caracteres.');
              const r = await onSave({ hostId: host.id, username: newUser.trim().toLowerCase(), password: newPass });
              if (!r.ok) throw new Error(r.error);
              setNewPass('');
            });
          }}
        >
          <h4 className="flex items-center gap-1.5 text-xs font-bold text-[#0F291E]">
            <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
            Crear un usuario nuevo
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              type="text"
              value={newUser}
              onChange={(e) => setNewUser(e.target.value)}
              aria-label="Usuario nuevo"
              placeholder="usuario"
              autoComplete="off"
              className="h-10 px-3 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#0F291E]"
            />
            <input
              type="password"
              value={newPass}
              onChange={(e) => setNewPass(e.target.value)}
              aria-label="Clave nueva"
              placeholder="Clave (mín. 6)"
              autoComplete="new-password"
              className="h-10 px-3 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#0F291E]"
            />
          </div>
          <p className="text-[11px] text-[#64748B]">
            Si el usuario ya existe en el panel, se le cambia la clave y se vincula aquí.
          </p>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={busy === 'create'}
              className="px-4 py-2 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] disabled:opacity-60 text-white text-sm font-bold"
            >
              {busy === 'create' ? 'Guardando…' : 'Crear y vincular'}
            </button>
          </div>
        </form>

        {error && (
          <p role="alert" className="text-xs text-[#DC2626] font-medium">
            {error}
          </p>
        )}
      </div>
    </div>
  );
};
