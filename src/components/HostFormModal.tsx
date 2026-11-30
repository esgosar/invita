import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { Host, HostInsignia, HostStatus, HostType } from '../types/cms';
import { INVITA_IMAGE_PRESETS, validateHostInput } from '../utils/cmsLogic';
import { ResilientImage } from './ResilientImage';

interface HostFormModalProps {
  isOpen: boolean;
  initialHost: Host | null;
  onClose: () => void;
  onSave: (payload: Omit<Host, 'id'> & { id?: string }) => Promise<void>;
}

const EMPTY_HOST = (): Omit<Host, 'id'> => ({
  tipo: 'Guía Individual',
  nombre: '',
  insignia: 'Verificado',
  especialidad: '',
  fotoUrl: '/img/jef1.webp',
  biografia: '',
  rating: 4.9,
  exploradoresAtendidos: 120,
  estado: 'Activo',
});

export const HostFormModal: React.FC<HostFormModalProps> = ({
  isOpen,
  initialHost,
  onClose,
  onSave,
}) => {
  const [form, setForm] = useState<Omit<Host, 'id'> & { id?: string }>(
    EMPTY_HOST(),
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setForm(initialHost ? { ...initialHost } : EMPTY_HOST());
    setErrors({});
  }, [isOpen, initialHost]);

  if (!isOpen) return null;

  const hostPresets = INVITA_IMAGE_PRESETS.filter((p) => p.category === 'host');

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
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl overflow-hidden bg-[#141917] shrink-0 border border-[#E5E3DC]">
              <ResilientImage
                src={form.fotoUrl}
                alt={form.nombre || 'Vista previa'}
                variant="avatar"
                isLogo={form.tipo === 'Agencia'}
                className="w-full h-full"
              />
            </div>
            <div className="flex-1">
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
                className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#0F291E]"
              />
              {errors.nombre && (
                <p className="mt-1 text-xs text-[#DC2626]">{errors.nombre}</p>
              )}
            </div>
          </div>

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

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="host-rating"
                className="block text-xs font-bold text-[#0F291E] mb-1"
              >
                Rating (1.0 - 5.0)
              </label>
              <input
                id="host-rating"
                type="number"
                step="0.1"
                min="1"
                max="5"
                value={form.rating}
                onChange={(e) => {
                  setForm({ ...form, rating: Number(e.target.value) });
                  setErrors({ ...errors, rating: '' });
                }}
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
              <input
                id="host-exploradores"
                type="number"
                min="0"
                value={form.exploradoresAtendidos}
                onChange={(e) => {
                  setForm({
                    ...form,
                    exploradoresAtendidos: Number(e.target.value),
                  });
                  setErrors({ ...errors, exploradoresAtendidos: '' });
                }}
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
              htmlFor="host-foto"
              className="block text-xs font-bold text-[#0F291E] mb-1"
            >
              URL de foto o avatar
            </label>
            <input
              id="host-foto"
              type="text"
              value={form.fotoUrl}
              onChange={(e) => {
                setForm({ ...form, fotoUrl: e.target.value });
                setErrors({ ...errors, fotoUrl: '' });
              }}
              className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#0F291E]"
            />
            {errors.fotoUrl && (
              <p className="mt-1 text-xs text-[#DC2626]">{errors.fotoUrl}</p>
            )}
            <div className="flex flex-wrap gap-1.5 mt-2">
              {hostPresets.map((preset) => (
                <button
                  key={preset.url}
                  type="button"
                  onClick={() => setForm({ ...form, fotoUrl: preset.url })}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors ${
                    form.fotoUrl === preset.url
                      ? 'bg-[#0F291E] text-white border-[#0F291E]'
                      : 'bg-[#F6F5F1] text-[#334155] border-[#E5E3DC]'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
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
              disabled={saving}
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
