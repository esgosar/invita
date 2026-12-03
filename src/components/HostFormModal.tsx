import React, { useEffect, useRef, useState } from 'react';
import { Camera, Check, KeyRound, Languages, Plus, Upload, Users, X } from 'lucide-react';
import type { Host, HostInsignia, HostStatus, HostType } from '../types/cms';
import {
  LANGUAGE_OPTIONS,
  validateHostInput,
} from '../utils/cmsLogic';
import { readAndResizeImageFile } from '../utils/imageUpload';
import { ResilientImage } from './ResilientImage';
import { SmartNumberInput } from './SmartNumberInput';

interface HostFormModalProps {
  isOpen: boolean;
  initialHost: Host | null;
  /** Todos los anfitriones (para elegir el staff de una agencia). */
  hosts?: Host[];
  /** Usuarios con los que entra este anfitrión. */
  accessUsernames?: string[];
  onManageAccess?: (host: Host) => void;
  onClose: () => void;
  onSave: (payload: Omit<Host, 'id'> & { id?: string }) => Promise<void>;
}

const EMPTY_HOST = (): Omit<Host, 'id'> => ({
  tipo: 'Guía Individual',
  nombre: '',
  insignia: 'Verificado',
  especialidad: '',
  fotoUrl: '',
  biografia: '',
  rating: 4.9,
  exploradoresAtendidos: 120,
  estado: 'Activo',
  instagramUrl: '',
  facebookUrl: '',
  tiktokUrl: '',
  whatsappNumber: '',
  websiteUrl: '',
  idiomas: ['Español'],
});

export const HostFormModal: React.FC<HostFormModalProps> = ({
  isOpen,
  initialHost,
  hosts = [],
  accessUsernames = [],
  onManageAccess,
  onClose,
  onSave,
}) => {
  const [form, setForm] = useState<Omit<Host, 'id'> & { id?: string }>(
    EMPTY_HOST(),
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadNotice, setUploadNotice] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [customLang, setCustomLang] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setForm(
      initialHost
        ? {
            ...EMPTY_HOST(),
            ...initialHost,
            idiomas: Array.isArray(initialHost.idiomas) ? [...initialHost.idiomas] : ['Español'],
          }
        : EMPTY_HOST(),
    );
    setErrors({});
    setUploadNotice('');
    setCustomLang('');
  }, [isOpen, initialHost]);

  if (!isOpen) return null;


  const handlePhotoFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    setUploadNotice('');
    try {
      const dataUrl = await readAndResizeImageFile(file, 520);
      setForm((prev) => ({ ...prev, fotoUrl: dataUrl }));
      setErrors((prev) => ({ ...prev, fotoUrl: '' }));
      setUploadNotice(`Foto cargada: ${file.name}`);
    } catch (err) {
      setErrors((prev) => ({
        ...prev,
        fotoUrl:
          err instanceof Error
            ? err.message
            : 'No se pudo procesar la imagen.',
      }));
    } finally {
      setUploadingPhoto(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateHostInput(form);
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }
    setSaving(true);
    try {
      await onSave(form);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F291E]/60 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="host-form-title"
    >
      <div className="bg-white w-full max-w-xl max-h-[92vh] rounded-2xl border border-[#E5E3DC] shadow-2xl overflow-hidden flex flex-col">
        <div className="px-6 py-4 border-b border-[#E5E3DC] flex items-center justify-between">
          <div>
            <h2 id="host-form-title" className="text-lg font-extrabold text-[#0F291E]">
              {initialHost ? 'Editar perfil de anfitrión' : 'Nuevo anfitrión'}
            </h2>
            <p className="text-xs text-[#64748B]">
              Configurá un guía individual o agencia verificada en INVITÁ.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar formulario de anfitrión"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-[#475569] hover:bg-[#F6F5F1]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto p-6 space-y-4">
          {/* Foto + Nombre */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 p-3.5 rounded-xl bg-[#F6F5F1]/80 border border-[#E5E3DC]">
            <div className="flex items-center gap-3">
              <div className="relative w-20 h-20 rounded-2xl overflow-hidden bg-[#141917] shrink-0 border border-[#CBD5E1]">
                <ResilientImage
                  src={form.fotoUrl}
                  alt={form.nombre || 'Vista previa'}
                  variant="avatar"
                  isLogo={form.tipo === 'Agencia'}
                  className="w-full h-full"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  aria-label="Subir foto del anfitrión"
                  title="Subir foto desde tu dispositivo"
                  className="absolute inset-0 bg-black/45 opacity-0 hover:opacity-100 focus:opacity-100 transition-opacity flex items-center justify-center text-white"
                >
                  <Camera className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>
              <div className="sm:hidden">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingPhoto}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#CBD5E1] text-xs font-bold text-[#0F291E] hover:bg-[#F8FAFC]"
                >
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{uploadingPhoto ? 'Cargando...' : 'Subir foto'}</span>
                </button>
              </div>
            </div>

            <div className="flex-1 space-y-2">
              <div>
                <label
                  htmlFor="host-nombre"
                  className="block text-xs font-bold text-[#0F291E] mb-1"
                >
                  Nombre del guía o agencia
                </label>
                <input
                  id="host-nombre"
                  type="text"
                  value={form.nombre}
                  onChange={(e) => {
                    setForm({ ...form, nombre: e.target.value });
                    setErrors({ ...errors, nombre: '' });
                  }}
                  placeholder="Ej. A La Torre GT o Sofía"
                  className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] bg-white text-sm focus:outline-none focus:border-[#0F291E]"
                />
                {errors.nombre && (
                  <p className="mt-1 text-xs text-[#DC2626]">{errors.nombre}</p>
                )}
              </div>

              <div className="hidden sm:flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingPhoto}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#CBD5E1] text-xs font-bold text-[#0F291E] hover:bg-[#F8FAFC] transition-colors"
                >
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{uploadingPhoto ? 'Procesando foto...' : 'Subir foto o logo'}</span>
                </button>
                {uploadNotice && (
                  <span className="text-[11px] font-medium text-[#0F766E] truncate">
                    {uploadNotice}
                  </span>
                )}
              </div>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoFileChange}
              aria-label="Seleccionar archivo de imagen para anfitrión"
              className="hidden"
            />
          </div>

          {errors.fotoUrl && <p className="-mt-2 text-xs text-[#DC2626]">{errors.fotoUrl}</p>}
          <p className="-mt-2 text-[11px] text-[#64748B]">
            Usá una foto o logo propio: subilo desde tu dispositivo.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label
                htmlFor="host-tipo"
                className="block text-xs font-bold text-[#0F291E] mb-1"
              >
                Tipo de perfil
              </label>
              <select
                id="host-tipo"
                value={form.tipo}
                onChange={(e) =>
                  setForm({ ...form, tipo: e.target.value as HostType })
                }
                className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] text-sm bg-white focus:outline-none focus:border-[#0F291E]"
              >
                <option value="Guía Individual">Guía Individual</option>
                <option value="Agencia">Agencia</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="host-insignia"
                className="block text-xs font-bold text-[#0F291E] mb-1"
              >
                Insignia
              </label>
              <select
                id="host-insignia"
                value={form.insignia}
                onChange={(e) =>
                  setForm({ ...form, insignia: e.target.value as HostInsignia })
                }
                className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] text-sm bg-white focus:outline-none focus:border-[#0F291E]"
              >
                <option value="Pionero">Pionero</option>
                <option value="Élite">Élite</option>
                <option value="Verificado">Verificado</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="host-estado"
                className="block text-xs font-bold text-[#0F291E] mb-1"
              >
                Estado
              </label>
              <select
                id="host-estado"
                value={form.estado}
                onChange={(e) =>
                  setForm({ ...form, estado: e.target.value as HostStatus })
                }
                className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] text-sm bg-white focus:outline-none focus:border-[#0F291E]"
              >
                <option value="Activo">Activo</option>
                <option value="Pendiente de verificación">
                  Pendiente de verificación
                </option>
                <option value="Inactivo">Inactivo</option>
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="host-especialidad"
              className="block text-xs font-bold text-[#0F291E] mb-1"
            >
              Especialidad principal
            </label>
            <input
              id="host-especialidad"
              type="text"
              value={form.especialidad}
              onChange={(e) => {
                setForm({ ...form, especialidad: e.target.value });
                setErrors({ ...errors, especialidad: '' });
              }}
              placeholder="Ej. Ascensos nocturnos, Rutas ocultas, Bosque nuboso"
              className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#0F291E]"
            />
            {errors.especialidad && (
              <p className="mt-1 text-xs text-[#DC2626]">
                {errors.especialidad}
              </p>
            )}
          </div>

          {form.id && onManageAccess && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E5E3DC] bg-[#FAF9F6] p-3">
              <div className="min-w-0">
                <span className="flex items-center gap-1.5 text-xs font-bold text-[#0F291E]">
                  <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
                  Usuario de acceso
                </span>
                <p className="text-xs text-[#475569] mt-0.5 truncate">
                  {accessUsernames.length > 0
                    ? accessUsernames.map((u) => `@${u}`).join(', ')
                    : 'Sin usuario: todavía no puede entrar al panel.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onManageAccess(form as Host)}
                className="px-3 py-1.5 rounded-lg border border-[#CBD5E1] bg-white text-xs font-bold text-[#0F291E] hover:bg-[#F1F5F9]"
              >
                {accessUsernames.length > 0 ? 'Cambiar usuario' : 'Asignar usuario'}
              </button>
            </div>
          )}

          {form.tipo === 'Agencia' && (
            <div className="rounded-xl border border-[#E5E3DC] p-3 space-y-2">
              <span className="flex items-center gap-1.5 text-xs font-bold text-[#0F291E]">
                <Users className="w-3.5 h-3.5" aria-hidden="true" />
                Staff de la agencia ({(form.staffIds || []).length})
              </span>
              {(() => {
                const guides = hosts.filter((h) => h.tipo === 'Guía Individual' && h.id !== form.id);
                if (guides.length === 0) {
                  return (
                    <p className="text-xs text-[#64748B]">
                      Todavía no hay guías individuales. Creá primero sus perfiles y después asocialos aquí.
                    </p>
                  );
                }
                return (
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {guides.map((g) => {
                      const active = (form.staffIds || []).includes(g.id);
                      const otherAgency = hosts.find(
                        (h) => h.id !== form.id && h.tipo === 'Agencia' && (h.staffIds || []).includes(g.id),
                      );
                      return (
                        <li key={g.id}>
                          <button
                            type="button"
                            aria-pressed={active}
                            onClick={() =>
                              setForm({
                                ...form,
                                staffIds: active
                                  ? (form.staffIds || []).filter((id) => id !== g.id)
                                  : [...(form.staffIds || []), g.id],
                              })
                            }
                            className={`w-full flex items-center gap-2 rounded-lg border px-2 py-1.5 text-left transition-colors ${
                              active
                                ? 'border-[#0F291E] bg-[#0F291E] text-white'
                                : 'border-[#E5E3DC] bg-white hover:border-[#0F291E]/40'
                            }`}
                          >
                            <span className="w-8 h-8 rounded-full overflow-hidden bg-[#141917] shrink-0">
                              <ResilientImage src={g.fotoUrl} alt="" variant="avatar" className="w-full h-full" />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block text-sm font-semibold truncate">{g.nombre}</span>
                              <span className={`block text-[11px] truncate ${active ? 'text-white/75' : 'text-[#64748B]'}`}>
                                {otherAgency && !active ? `En el staff de ${otherAgency.nombre}` : g.especialidad}
                              </span>
                            </span>
                            {active && <Check className="w-4 h-4 shrink-0" aria-hidden="true" />}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                );
              })()}
            </div>
          )}

          <div>
            <span className="flex items-center gap-1.5 text-xs font-bold text-[#0F291E] mb-1">
              <Languages className="w-3.5 h-3.5" aria-hidden="true" />
              ¿Qué idiomas habla? ({(form.idiomas || []).length})
            </span>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Idiomas que habla">
              {Array.from(new Set([...LANGUAGE_OPTIONS, ...(form.idiomas || [])])).map((lang) => {
                const active = (form.idiomas || []).includes(lang);
                return (
                  <button
                    key={lang}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      setForm({
                        ...form,
                        idiomas: active
                          ? (form.idiomas || []).filter((l) => l !== lang)
                          : [...(form.idiomas || []), lang],
                      })
                    }
                    className={`inline-flex items-center gap-1 px-2.5 h-8 rounded-full border text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-[#0F291E] text-white border-[#0F291E]'
                        : 'bg-white text-[#334155] border-[#CBD5E1] hover:border-[#0F291E]/50'
                    }`}
                  >
                    {active && <Check className="w-3 h-3" aria-hidden="true" />}
                    {lang}
                  </button>
                );
              })}
            </div>
            <div className="flex gap-2 mt-2">
              <input
                type="text"
                value={customLang}
                onChange={(e) => setCustomLang(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    const t = customLang.trim();
                    if (t && !(form.idiomas || []).includes(t)) {
                      setForm({ ...form, idiomas: [...(form.idiomas || []), t] });
                    }
                    setCustomLang('');
                  }
                }}
                placeholder="¿Otro idioma? Escribilo y presioná Enter"
                aria-label="Agregar otro idioma"
                className="flex-1 min-w-0 h-9 px-3 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#0F291E]"
              />
              <button
                type="button"
                onClick={() => {
                  const t = customLang.trim();
                  if (t && !(form.idiomas || []).includes(t)) {
                    setForm({ ...form, idiomas: [...(form.idiomas || []), t] });
                  }
                  setCustomLang('');
                }}
                className="inline-flex items-center gap-1 px-3 h-9 rounded-lg bg-[#F6F5F1] border border-[#CBD5E1] text-xs font-semibold text-[#0F291E] hover:bg-[#EAE8E0]"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                Agregar
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="host-rating"
                className="block text-xs font-bold text-[#0F291E] mb-1"
              >
                Rating (1.0 - 5.0)
              </label>
              <SmartNumberInput
                id="host-rating"
                allowDecimal
                value={form.rating}
                onChangeNumber={(nextVal) => {
                  setForm({ ...form, rating: nextVal });
                  setErrors({ ...errors, rating: '' });
                }}
                placeholder="4.9"
                className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] text-sm tabular-nums focus:outline-none focus:border-[#0F291E]"
              />
              {errors.rating && (
                <p className="mt-1 text-xs text-[#DC2626]">{errors.rating}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="host-exploradores"
                className="block text-xs font-bold text-[#0F291E] mb-1"
              >
                Exploradores atendidos
              </label>
              <SmartNumberInput
                id="host-exploradores"
                value={form.exploradoresAtendidos}
                onChangeNumber={(nextVal) => {
                  setForm({
                    ...form,
                    exploradoresAtendidos: nextVal,
                  });
                  setErrors({ ...errors, exploradoresAtendidos: '' });
                }}
                placeholder="250"
                className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] text-sm tabular-nums focus:outline-none focus:border-[#0F291E]"
              />
              {errors.exploradoresAtendidos && (
                <p className="mt-1 text-xs text-[#DC2626]">
                  {errors.exploradoresAtendidos}
                </p>
              )}
            </div>
          </div>

          <div>
            <label
              htmlFor="host-bio"
              className="block text-xs font-bold text-[#0F291E] mb-1"
            >
              Biografía
            </label>
            <textarea
              id="host-bio"
              rows={3}
              value={form.biografia}
              onChange={(e) => {
                setForm({ ...form, biografia: e.target.value });
                setErrors({ ...errors, biografia: '' });
              }}
              placeholder="Trayectoria, certificaciones y estilo de conducción en ruta..."
              className="w-full p-3 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#0F291E]"
            />
            {errors.biografia && (
              <p className="mt-1 text-xs text-[#DC2626]">{errors.biografia}</p>
            )}
          </div>

          {/* Redes sociales */}
          <div className="pt-3 border-t border-[#E5E3DC] space-y-3">
            <div>
              <h3 className="text-xs font-bold text-[#0F291E]">
                Redes sociales y contacto público
              </h3>
              <p className="text-[11px] text-[#64748B]">
                Estos enlaces se mostrarán en el sitio público y en el detalle de
                las experiencias de este anfitrión.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="host-instagram"
                  className="block text-xs font-bold text-[#0F291E] mb-1"
                >
                  Instagram (URL o @usuario)
                </label>
                <input
                  id="host-instagram"
                  type="text"
                  value={form.instagramUrl || ''}
                  onChange={(e) =>
                    setForm({ ...form, instagramUrl: e.target.value })
                  }
                  placeholder="https://instagram.com/usuario"
                  className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#0F291E]"
                />
              </div>

              <div>
                <label
                  htmlFor="host-facebook"
                  className="block text-xs font-bold text-[#0F291E] mb-1"
                >
                  Facebook (URL o usuario)
                </label>
                <input
                  id="host-facebook"
                  type="text"
                  value={form.facebookUrl || ''}
                  onChange={(e) =>
                    setForm({ ...form, facebookUrl: e.target.value })
                  }
                  placeholder="https://facebook.com/pagina"
                  className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#0F291E]"
                />
              </div>

              <div>
                <label
                  htmlFor="host-tiktok"
                  className="block text-xs font-bold text-[#0F291E] mb-1"
                >
                  TikTok (URL o @usuario)
                </label>
                <input
                  id="host-tiktok"
                  type="text"
                  value={form.tiktokUrl || ''}
                  onChange={(e) =>
                    setForm({ ...form, tiktokUrl: e.target.value })
                  }
                  placeholder="https://tiktok.com/@usuario"
                  className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#0F291E]"
                />
              </div>

              <div>
                <label
                  htmlFor="host-whatsapp"
                  className="block text-xs font-bold text-[#0F291E] mb-1"
                >
                  WhatsApp (ej. +502 5555 1234)
                </label>
                <input
                  id="host-whatsapp"
                  type="text"
                  value={form.whatsappNumber || ''}
                  onChange={(e) =>
                    setForm({ ...form, whatsappNumber: e.target.value })
                  }
                  placeholder="+502 5555 1234"
                  className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#0F291E]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="host-website"
                className="block text-xs font-bold text-[#0F291E] mb-1"
              >
                Sitio web
              </label>
              <input
                id="host-website"
                type="text"
                value={form.websiteUrl || ''}
                onChange={(e) =>
                  setForm({ ...form, websiteUrl: e.target.value })
                }
                placeholder="https://misitio.com"
                className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#0F291E]"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-[#E5E3DC]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-[#CBD5E1] text-sm font-semibold text-[#334155]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving || uploadingPhoto}
              className="px-5 py-2 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] text-white text-sm font-bold transition-colors disabled:opacity-60"
            >
              {saving
                ? 'Guardando...'
                : initialHost
                  ? 'Guardar cambios'
                  : 'Crear anfitrión'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
