import React, { useMemo, useState } from 'react';
import { Eye, KeyRound, Pencil, Plus, Search, Star, Trash2 } from 'lucide-react';
import type { Experience, Host, HostAccountSummary } from '../types/cms';
import {
  filterHosts,
  formatExplorers,
  getHostAssignedExperiences,
} from '../utils/cmsLogic';
import { DeleteHostModal } from './DeleteHostModal';
import { HostDetailDrawer } from './HostDetailDrawer';
import { HostFormModal } from './HostFormModal';
import { ResilientImage } from './ResilientImage';
import { SocialLinksRow } from './SocialLinksRow';

interface HostsCmsModuleProps {
  hosts: Host[];
  experiences: Experience[];
  hostAccounts?: HostAccountSummary[];
  onSaveHost: (payload: Omit<Host, 'id'> & { id?: string }) => Promise<void>;
  onDeleteHost: (host: Host) => Promise<void>;
  onOpenExperience: (exp: Experience) => void;
  onSaveHostCredentials?: (payload: {
    hostId: string;
    username: string;
    password: string;
    label: string;
  }) => Promise<{ ok: boolean; error?: string; pagesOnly?: boolean }>;
  onRemoveHostCredentials?: (hostId: string) => Promise<void>;
}

export const HostsCmsModule: React.FC<HostsCmsModuleProps> = ({
  hosts,
  experiences,
  hostAccounts = [],
  onSaveHost,
  onDeleteHost,
  onOpenExperience,
  onSaveHostCredentials,
  onRemoveHostCredentials,
}) => {
  const [query, setQuery] = useState('');
  const [tipoFilter, setTipoFilter] = useState('Todos');
  const [insigniaFilter, setInsigniaFilter] = useState('Todas');

  const [formOpen, setFormOpen] = useState(false);
  const [editingHost, setEditingHost] = useState<Host | null>(null);
  const [detailHost, setDetailHost] = useState<Host | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Host | null>(null);

  const [credHost, setCredHost] = useState<Host | null>(null);
  const [credUsername, setCredUsername] = useState('');
  const [credPassword, setCredPassword] = useState('');
  const [credError, setCredError] = useState('');
  const [credSaving, setCredSaving] = useState(false);
  const [pagesSnippet, setPagesSnippet] = useState('');

  const filtered = useMemo(
    () => filterHosts(hosts, query, tipoFilter, insigniaFilter),
    [hosts, query, tipoFilter, insigniaFilter],
  );

  const agenciesCount = useMemo(
    () => hosts.filter((h) => h.tipo === 'Agencia').length,
    [hosts],
  );
  const guidesCount = useMemo(
    () => hosts.filter((h) => h.tipo === 'Guía Individual').length,
    [hosts],
  );
  const activeCount = useMemo(
    () => hosts.filter((h) => h.estado === 'Activo').length,
    [hosts],
  );

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F291E]">
            Gestión de Anfitriones
          </h1>
          <p className="text-sm text-[#475569] mt-1">
            Administrá agencias y guías individuales verificados y revisá sus
            rutas asignadas.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingHost(null);
            setFormOpen(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] text-white text-sm font-bold transition-colors whitespace-nowrap"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          Nuevo anfitrión
        </button>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-[#E5E3DC] p-4">
          <span className="text-xs font-medium text-[#64748B]">
            Total perfiles
          </span>
          <p className="text-2xl font-extrabold text-[#0F291E] mt-1 tabular-nums">
            {hosts.length}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-[#E5E3DC] p-4">
          <span className="text-xs font-medium text-[#64748B]">Agencias</span>
          <p className="text-2xl font-extrabold text-[#0F291E] mt-1 tabular-nums">
            {agenciesCount}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-[#E5E3DC] p-4">
          <span className="text-xs font-medium text-[#64748B]">
            Guías individuales
          </span>
          <p className="text-2xl font-extrabold text-[#0F291E] mt-1 tabular-nums">
            {guidesCount}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-[#E5E3DC] p-4">
          <span className="text-xs font-medium text-[#64748B]">Activos</span>
          <p className="text-2xl font-extrabold text-[#0F291E] mt-1 tabular-nums">
            {activeCount}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-[#E5E3DC] p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative">
          <Search
            className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar por nombre o especialidad..."
            aria-label="Buscar anfitriones"
            className="w-full h-10 pl-9 pr-3 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#0F291E]"
          />
        </div>

        <select
          value={tipoFilter}
          onChange={(e) => setTipoFilter(e.target.value)}
          aria-label="Filtrar por tipo de anfitrión"
          className="h-10 px-3 rounded-lg border border-[#CBD5E1] text-sm bg-white focus:outline-none focus:border-[#0F291E]"
        >
          <option value="Todos">Todos los tipos</option>
          <option value="Guía Individual">Guía Individual</option>
          <option value="Agencia">Agencia</option>
        </select>

        <select
          value={insigniaFilter}
          onChange={(e) => setInsigniaFilter(e.target.value)}
          aria-label="Filtrar por insignia"
          className="h-10 px-3 rounded-lg border border-[#CBD5E1] text-sm bg-white focus:outline-none focus:border-[#0F291E]"
        >
          <option value="Todas">Todas las insignias</option>
          <option value="Pionero">Pionero</option>
          <option value="Élite">Élite</option>
          <option value="Verificado">Verificado</option>
        </select>
      </div>

      {/* Host Table */}
      {filtered.length > 0 ? (
        <div className="bg-white rounded-2xl border border-[#E5E3DC] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E5E3DC] bg-[#F6F5F1]/70 text-xs font-bold text-[#475569]">
                  <th className="py-3.5 px-4">Anfitrión</th>
                  <th className="py-3.5 px-4">Tipo · Insignia</th>
                  <th className="py-3.5 px-4">Estado</th>
                  <th className="py-3.5 px-4 text-right">Rating · Exploradores</th>
                  <th className="py-3.5 px-4 text-right">Experiencias N:M</th>
                  <th className="py-3.5 px-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0EFEA] text-sm">
                {filtered.map((host) => {
                  const assigned = getHostAssignedExperiences(
                    host.id,
                    experiences,
                  );
                  return (
                    <tr
                      key={host.id}
                      className="hover:bg-[#F8FAFC] transition-colors"
                    >
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3 min-w-[220px]">
                          <div className="w-11 h-11 rounded-xl overflow-hidden bg-[#141917] shrink-0">
                            <ResilientImage
                              src={host.fotoUrl}
                              alt={host.nombre}
                              variant="avatar"
                              isLogo={host.tipo === 'Agencia'}
                              className="w-full h-full"
                            />
                          </div>
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => setDetailHost(host)}
                              className="font-bold text-[#111815] hover:text-[#EA580C] text-left block truncate"
                            >
                              {host.nombre}
                            </button>
                            <p className="text-xs text-[#64748B] truncate">
                              {host.especialidad}
                              {host.idiomas && host.idiomas.length > 0
                                ? ` · ${host.idiomas.join(', ')}`
                                : ''}
                            </p>
                            <SocialLinksRow host={host} className="mt-1.5" />
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="font-semibold text-[#111815] block">
                          {host.tipo}
                        </span>
                        <span className="text-xs font-bold text-[#EA580C]">
                          {host.insignia}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`text-xs font-semibold ${
                            host.estado === 'Activo'
                              ? 'text-[#0F766E]'
                              : host.estado === 'Pendiente de verificación'
                                ? 'text-[#D97706]'
                                : 'text-[#64748B]'
                          }`}
                        >
                          {host.estado}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap tabular-nums">
                        <span className="inline-flex items-center justify-end gap-1 font-bold text-[#111815]">
                          <Star
                            className="w-3.5 h-3.5 text-[#D97706] fill-[#D97706]"
                            aria-hidden="true"
                          />
                          {host.rating.toFixed(1)}
                        </span>
                        <span className="block text-xs text-[#64748B]">
                          {formatExplorers(host.exploradoresAtendidos)} exploradores
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap tabular-nums">
                        <button
                          type="button"
                          onClick={() => setDetailHost(host)}
                          className="font-bold text-[#0F291E] hover:text-[#EA580C] hover:underline"
                        >
                          {assigned.length}{' '}
                          {assigned.length === 1 ? 'ruta' : 'rutas'}
                        </button>
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          {onSaveHostCredentials && (() => {
                            const acc = hostAccounts.find((a) => a.hostId === host.id);
                            return (
                              <button
                                type="button"
                                onClick={() => {
                                  setCredHost(host);
                                  setCredUsername(
                                    acc?.username ||
                                      host.nombre
                                        .toLowerCase()
                                        .normalize('NFD')
                                        .replace(/[\u0300-\u036f]/g, '')
                                        .replace(/[^a-z0-9]+/g, '')
                                        .slice(0, 20),
                                  );
                                  setCredPassword('');
                                  setCredError('');
                                  setPagesSnippet('');
                                }}
                                aria-label={`Configurar acceso de ${host.nombre}`}
                                title={
                                  acc
                                    ? `Usuario activo: ${acc.username}`
                                    : 'Asignar usuario y clave'
                                }
                                className={`p-2 rounded-lg transition-colors ${
                                  acc
                                    ? 'text-[#0F766E] bg-[#F0FDFA] hover:bg-[#CCFBF1]'
                                    : 'text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0F291E]'
                                }`}
                              >
                                <KeyRound className="w-4 h-4" />
                              </button>
                            );
                          })()}
                          <button
                            type="button"
                            onClick={() => setDetailHost(host)}
                            aria-label={`Ver detalle de ${host.nombre}`}
                            title="Ver rutas asignadas"
                            className="p-2 rounded-lg text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0F291E]"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingHost(host);
                              setFormOpen(true);
                            }}
                            aria-label={`Editar ${host.nombre}`}
                            title="Editar perfil"
                            className="p-2 rounded-lg text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0F291E]"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(host)}
                            aria-label={`Eliminar ${host.nombre}`}
                            title="Eliminar anfitrión"
                            className="p-2 rounded-lg text-[#475569] hover:bg-[#FEF2F2] hover:text-[#DC2626]"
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
            No encontramos anfitriones con ese filtro
          </h3>
          <p className="text-sm text-[#64748B] mt-1">
            Limpiá los filtros o creá un nuevo guía o agencia verificada.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setTipoFilter('Todos');
              setInsigniaFilter('Todas');
            }}
            className="mt-4 px-4 py-2 rounded-lg border border-[#CBD5E1] text-sm font-semibold text-[#0F291E] hover:bg-[#F6F5F1]"
          >
            Limpiar filtros
          </button>
        </div>
      )}

      {/* Modals & Drawer */}
      <HostFormModal
        isOpen={formOpen}
        initialHost={editingHost}
        onClose={() => setFormOpen(false)}
        onSave={onSaveHost}
      />

      <HostDetailDrawer
        host={detailHost}
        experiences={experiences}
        onClose={() => setDetailHost(null)}
        onEditHost={(host) => {
          setEditingHost(host);
          setFormOpen(true);
        }}
        onOpenExperience={onOpenExperience}
      />

      <DeleteHostModal
        host={deleteTarget}
        experiences={experiences}
        onClose={() => setDeleteTarget(null)}
        onConfirmDelete={async (host) => {
          setDeleteTarget(null);
          await onDeleteHost(host);
        }}
      />

      {/* Host Credentials Modal */}
      {credHost && onSaveHostCredentials && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F291E]/60 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="host-cred-title"
        >
          <div className="bg-white w-full max-w-md rounded-2xl border border-[#E5E3DC] p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#0F291E] text-white flex items-center justify-center shrink-0">
                <KeyRound className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <h3 id="host-cred-title" className="text-base font-extrabold text-[#111815]">
                  Acceso de {credHost.nombre}
                </h3>
                <p className="text-xs text-[#64748B]">
                  Al iniciar sesión en &ldquo;Publicá tu experiencia&rdquo;, solo verá sus propias rutas.
                </p>
              </div>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (credUsername.trim().length < 2) {
                  setCredError('Ingresá un usuario de al menos 2 caracteres.');
                  return;
                }
                if (credPassword.length < 6) {
                  setCredError('La clave debe tener al menos 6 caracteres.');
                  return;
                }
                setCredSaving(true);
                setCredError('');
                const result = await onSaveHostCredentials({
                  hostId: credHost.id,
                  username: credUsername.trim().toLowerCase(),
                  password: credPassword,
                  label: credHost.nombre,
                });
                setCredSaving(false);

                const snippetObj = {
                  username: credUsername.trim().toLowerCase(),
                  password: credPassword,
                  hostId: credHost.id,
                  label: credHost.nombre,
                };
                if (!result.ok) {
                  setCredError(result.error || 'No se pudo guardar el acceso.');
                  if (result.pagesOnly) {
                    setPagesSnippet(JSON.stringify([snippetObj]));
                  }
                  return;
                }
                setPagesSnippet(JSON.stringify([snippetObj]));
                setCredPassword('');
              }}
              className="space-y-3"
            >
              <div>
                <label htmlFor="cred-user" className="block text-xs font-bold text-[#0F291E] mb-1">
                  Usuario
                </label>
                <input
                  id="cred-user"
                  type="text"
                  value={credUsername}
                  onChange={(e) => {
                    setCredUsername(e.target.value);
                    setCredError('');
                  }}
                  placeholder="ej. alatorre"
                  className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#0F291E]"
                />
              </div>

              <div>
                <label htmlFor="cred-pass" className="block text-xs font-bold text-[#0F291E] mb-1">
                  Clave de acceso (mín. 6 caracteres)
                </label>
                <input
                  id="cred-pass"
                  type="password"
                  value={credPassword}
                  onChange={(e) => {
                    setCredPassword(e.target.value);
                    setCredError('');
                  }}
                  placeholder="••••••••"
                  className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#0F291E]"
                />
              </div>

              {credError && (
                <p className="text-xs text-[#DC2626] font-medium">{credError}</p>
              )}

              {pagesSnippet && (
                <div className="rounded-xl bg-[#F6F5F1] border border-[#E5E3DC] p-3 space-y-1.5">
                  <p className="text-[11px] font-bold text-[#0F291E]">
                    Para Cloudflare Pages (variable HOST_ACCOUNTS):
                  </p>
                  <code className="block text-[11px] break-all text-[#334155] bg-white p-2 rounded border border-[#E5E3DC]">
                    {pagesSnippet}
                  </code>
                </div>
              )}

              <div className="flex items-center justify-between gap-2 pt-2">
                <div>
                  {onRemoveHostCredentials &&
                    hostAccounts.some((a) => a.hostId === credHost.id && a.source === 'runtime') && (
                      <button
                        type="button"
                        onClick={async () => {
                          await onRemoveHostCredentials(credHost.id);
                          setCredHost(null);
                        }}
                        className="text-xs font-semibold text-[#DC2626] hover:underline"
                      >
                        Revocar acceso
                      </button>
                    )}
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setCredHost(null)}
                    className="px-4 py-2 rounded-lg border border-[#CBD5E1] text-sm font-semibold text-[#334155]"
                  >
                    Cerrar
                  </button>
                  <button
                    type="submit"
                    disabled={credSaving}
                    className="px-4 py-2 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] disabled:opacity-60 text-white text-sm font-bold"
                  >
                    {credSaving ? 'Guardando...' : 'Guardar acceso'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
