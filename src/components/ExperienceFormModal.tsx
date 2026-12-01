import React, { useEffect, useState } from 'react';
import { CalendarDays, Clock, Plus, Trash2, X } from 'lucide-react';
import type {
  DifficultyType,
  ElementType,
  Experience,
  Host,
} from '../types/cms';
import {
  ELEMENT_ORDER,
  isDurationLessThanOneDay,
  normalizeCollaborationState,
  normalizeExperienceExtras,
  validateExperienceInput,
} from '../utils/cmsLogic';
import { ExperienceCard } from './ExperienceCard';
import { ExperienceGalleryManager } from './ExperienceGalleryManager';
import { MultiHostSelector } from './MultiHostSelector';
import { RepeatCalendarPicker } from './RepeatCalendarPicker';
import { SmartNumberInput } from './SmartNumberInput';
import { TimeSlotPickerMenu } from './TimeSlotPickerMenu';

interface ExperienceFormModalProps {
  isOpen: boolean;
  initialExperience: Experience | null;
  hosts: Host[];
  lockedHostId?: string;
  onClose: () => void;
  onSave: (payload: Omit<Experience, 'id'> & { id?: string }) => Promise<void>;
}

const EMPTY_FORM = (): Omit<Experience, 'id'> => ({
  titulo: '',
  destino: 'Sacatepéquez',
  elemento: 'Fuego',
  precioGTQ: 550,
  fechaSalida: '2026-12-28',
  duracion: '2 días / 1 noche',
  cuposTotales: 12,
  cuposDisponibles: 12,
  dificultad: 'Intermedio',
  imagenPrincipal: '/img/acatenango.webp',
  galeriaImagenes: [],
  seRepite: false,
  fechasRepeticion: [],
  esMenorAUnDia: false,
  horariosDisponibles: [],
  descripcion: '',
  incluye: ['Transporte ida y vuelta', 'Guías certificados'],
  anfitrionesIds: [],
  invitacionesPendientesIds: [],
  destacada: true,
  idealParaGrupo: true,
});

export const ExperienceFormModal: React.FC<ExperienceFormModalProps> = ({
  isOpen,
  initialExperience,
  hosts,
  lockedHostId,
  onClose,
  onSave,
}) => {
  const [form, setForm] = useState<Omit<Experience, 'id'> & { id?: string }>(
    EMPTY_FORM(),
  );
  const [newIncludeItem, setNewIncludeItem] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [subDayOverridden, setSubDayOverridden] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (initialExperience) {
      const normalized = normalizeCollaborationState(
        initialExperience.anfitrionesIds,
        initialExperience.invitacionesPendientesIds || [],
        lockedHostId,
      );
      const inferredSubDay =
        initialExperience.esMenorAUnDia !== undefined
          ? initialExperience.esMenorAUnDia
          : isDurationLessThanOneDay(initialExperience.duracion);
      setForm({
        ...initialExperience,
        galeriaImagenes: Array.isArray(initialExperience.galeriaImagenes)
          ? [...initialExperience.galeriaImagenes]
          : [],
        seRepite: Boolean(initialExperience.seRepite),
        fechasRepeticion: Array.isArray(initialExperience.fechasRepeticion)
          ? [...initialExperience.fechasRepeticion]
          : [],
        esMenorAUnDia: inferredSubDay,
        horariosDisponibles: Array.isArray(initialExperience.horariosDisponibles)
          ? [...initialExperience.horariosDisponibles]
          : [],
        incluye: [...initialExperience.incluye],
        anfitrionesIds: normalized.anfitrionesIds,
        invitacionesPendientesIds: normalized.invitacionesPendientesIds,
      });
      setSubDayOverridden(initialExperience.esMenorAUnDia !== undefined);
    } else {
      const fresh = EMPTY_FORM();
      if (lockedHostId) {
        fresh.anfitrionesIds = [lockedHostId];
      }
      setForm(fresh);
      setSubDayOverridden(false);
    }
    setNewIncludeItem('');
    setErrors({});
  }, [isOpen, initialExperience, lockedHostId]);

  if (!isOpen) return null;

  const handleAddInclude = () => {
    const trimmed = newIncludeItem.trim();
    if (!trimmed) return;
    setForm((prev) => ({ ...prev, incluye: [...prev.incluye, trimmed] }));
    setNewIncludeItem('');
  };

  const handleRemoveInclude = (index: number) => {
    setForm((prev) => ({
      ...prev,
      incluye: prev.incluye.filter((_, idx) => idx !== index),
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = normalizeCollaborationState(
      form.anfitrionesIds,
      form.invitacionesPendientesIds || [],
      lockedHostId,
    );
    const extras = normalizeExperienceExtras(form);
    const payload = {
      ...form,
      ...extras,
      anfitrionesIds: normalized.anfitrionesIds,
      invitacionesPendientesIds: normalized.invitacionesPendientesIds,
    };
    const validation = validateExperienceInput(payload);
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }
    setSaving(true);
    try {
      await onSave(payload);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const previewExperience: Experience = {
    id: form.id || 'preview',
    titulo: form.titulo.trim() || 'Título de tu nueva aventura en Guatemala',
    destino: form.destino.trim() || 'Destino',
    elemento: form.elemento,
    precioGTQ: Number(form.precioGTQ) || 0,
    fechaSalida: form.fechaSalida,
    duracion: form.duracion.trim() || 'Por definir',
    cuposTotales: Number(form.cuposTotales) || 1,
    cuposDisponibles: Number(form.cuposDisponibles) || 0,
    dificultad: form.dificultad,
    imagenPrincipal: form.imagenPrincipal,
    galeriaImagenes: form.galeriaImagenes,
    seRepite: form.seRepite,
    fechasRepeticion: form.fechasRepeticion,
    esMenorAUnDia: form.esMenorAUnDia,
    horariosDisponibles: form.horariosDisponibles,
    descripcion: form.descripcion,
    incluye: form.incluye,
    anfitrionesIds: form.anfitrionesIds,
    destacada: form.destacada,
    idealParaGrupo: form.idealParaGrupo,
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F291E]/60 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="exp-form-title"
    >
      <div className="bg-[#F6F5F1] w-full max-w-5xl max-h-[92vh] rounded-2xl border border-[#E5E3DC] shadow-2xl overflow-hidden flex flex-col">
        <div className="bg-white px-6 py-4 border-b border-[#E5E3DC] flex items-center justify-between gap-4">
          <div>
            <h2 id="exp-form-title" className="text-lg font-extrabold text-[#0F291E]">
              {initialExperience ? 'Editar experiencia' : 'Crear nueva experiencia'}
            </h2>
            <p className="text-xs text-[#64748B]">
              Asigná uno o varios anfitriones (agencia + guías) y revisá la vista
              previa en tiempo real.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar editor de experiencia"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-[#475569] hover:bg-[#F6F5F1]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 flex flex-col min-h-0">
          <div className="flex-1 overflow-y-auto p-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Form Column */}
            <div className="lg:col-span-7 bg-white rounded-2xl border border-[#E5E3DC] p-5 space-y-4">
              <div>
                <label
                  htmlFor="exp-titulo"
                  className="block text-xs font-bold text-[#0F291E] mb-1"
                >
                  Título de la experiencia
                </label>
                <input
                  id="exp-titulo"
                  type="text"
                  value={form.titulo}
                  onChange={(e) => {
                    setForm({ ...form, titulo: e.target.value });
                    setErrors({ ...errors, titulo: '' });
                  }}
                  placeholder="Ej. Amanecer en la cumbre del Acatenango"
                  className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#0F291E]"
                />
                {errors.titulo && (
                  <p className="mt-1 text-xs text-[#DC2626]">{errors.titulo}</p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label
                    htmlFor="exp-destino"
                    className="block text-xs font-bold text-[#0F291E] mb-1"
                  >
                    Destino / Depto.
                  </label>
                  <input
                    id="exp-destino"
                    type="text"
                    value={form.destino}
                    onChange={(e) => {
                      setForm({ ...form, destino: e.target.value });
                      setErrors({ ...errors, destino: '' });
                    }}
                    placeholder="Sacatepéquez"
                    className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#0F291E]"
                  />
                  {errors.destino && (
                    <p className="mt-1 text-xs text-[#DC2626]">{errors.destino}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="exp-elemento"
                    className="block text-xs font-bold text-[#0F291E] mb-1"
                  >
                    Elemento
                  </label>
                  <select
                    id="exp-elemento"
                    value={form.elemento}
                    onChange={(e) =>
                      setForm({ ...form, elemento: e.target.value as ElementType })
                    }
                    className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] text-sm bg-white focus:outline-none focus:border-[#0F291E]"
                  >
                    {ELEMENT_ORDER.map((el) => (
                      <option key={el} value={el}>
                        {el}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="exp-dificultad"
                    className="block text-xs font-bold text-[#0F291E] mb-1"
                  >
                    Dificultad
                  </label>
                  <select
                    id="exp-dificultad"
                    value={form.dificultad}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        dificultad: e.target.value as DifficultyType,
                      })
                    }
                    className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] text-sm bg-white focus:outline-none focus:border-[#0F291E]"
                  >
                    <option value="Principiante">Principiante</option>
                    <option value="Intermedio">Intermedio</option>
                    <option value="Exigente">Exigente</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label
                    htmlFor="exp-precio"
                    className="block text-xs font-bold text-[#0F291E] mb-1"
                  >
                    Precio (GTQ)
                  </label>
                  <SmartNumberInput
                    id="exp-precio"
                    value={form.precioGTQ}
                    onChangeNumber={(nextVal) => {
                      setForm({ ...form, precioGTQ: nextVal });
                      setErrors({ ...errors, precioGTQ: '' });
                    }}
                    placeholder="550"
                    className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] text-sm tabular-nums focus:outline-none focus:border-[#0F291E]"
                  />
                  {errors.precioGTQ && (
                    <p className="mt-1 text-xs text-[#DC2626]">{errors.precioGTQ}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="exp-fecha"
                    className="block text-xs font-bold text-[#0F291E] mb-1"
                  >
                    Fecha salida
                  </label>
                  <input
                    id="exp-fecha"
                    type="date"
                    value={form.fechaSalida}
                    onChange={(e) => {
                      setForm({ ...form, fechaSalida: e.target.value });
                      setErrors({ ...errors, fechaSalida: '' });
                    }}
                    className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] text-sm tabular-nums focus:outline-none focus:border-[#0F291E]"
                  />
                  {errors.fechaSalida && (
                    <p className="mt-1 text-xs text-[#DC2626]">
                      {errors.fechaSalida}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="exp-cupos-totales"
                    className="block text-xs font-bold text-[#0F291E] mb-1"
                  >
                    Cupos totales
                  </label>
                  <SmartNumberInput
                    id="exp-cupos-totales"
                    value={form.cuposTotales}
                    onChangeNumber={(nextVal) => {
                      setForm({ ...form, cuposTotales: nextVal });
                      setErrors({ ...errors, cuposTotales: '' });
                    }}
                    placeholder="12"
                    className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] text-sm tabular-nums focus:outline-none focus:border-[#0F291E]"
                  />
                  {errors.cuposTotales && (
                    <p className="mt-1 text-xs text-[#DC2626]">
                      {errors.cuposTotales}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="exp-cupos-disp"
                    className="block text-xs font-bold text-[#0F291E] mb-1"
                  >
                    Cupos libres
                  </label>
                  <SmartNumberInput
                    id="exp-cupos-disp"
                    value={form.cuposDisponibles}
                    onChangeNumber={(nextVal) => {
                      setForm({
                        ...form,
                        cuposDisponibles: nextVal,
                      });
                      setErrors({ ...errors, cuposDisponibles: '' });
                    }}
                    placeholder="12"
                    className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] text-sm tabular-nums focus:outline-none focus:border-[#0F291E]"
                  />
                  {errors.cuposDisponibles && (
                    <p className="mt-1 text-xs text-[#DC2626]">
                      {errors.cuposDisponibles}
                    </p>
                  )}
                </div>
              </div>

              {/* Duración y horario de servicio (< 1 día) */}
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                  <div>
                    <label
                      htmlFor="exp-duracion"
                      className="block text-xs font-bold text-[#0F291E] mb-1"
                    >
                      Duración
                    </label>
                    <input
                      id="exp-duracion"
                      type="text"
                      value={form.duracion}
                      onChange={(e) => {
                        const nextDur = e.target.value;
                        const autoSubDay = !subDayOverridden
                          ? isDurationLessThanOneDay(nextDur)
                          : Boolean(form.esMenorAUnDia);
                        setForm({
                          ...form,
                          duracion: nextDur,
                          esMenorAUnDia: autoSubDay,
                        });
                        setErrors({ ...errors, duracion: '' });
                      }}
                      placeholder="Ej. 3 horas, 45 min o 2 días / 1 noche"
                      className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#0F291E]"
                    />
                    {errors.duracion && (
                      <p className="mt-1 text-xs text-[#DC2626]">{errors.duracion}</p>
                    )}
                  </div>

                  <label className="inline-flex items-center gap-2.5 h-10 px-3 rounded-lg border border-[#E5E3DC] bg-[#FAF9F6] text-xs font-semibold text-[#0F291E] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(form.esMenorAUnDia)}
                      onChange={(e) => {
                        setSubDayOverridden(true);
                        setForm({
                          ...form,
                          esMenorAUnDia: e.target.checked,
                        });
                        setErrors({ ...errors, horariosDisponibles: '' });
                      }}
                      className="w-4 h-4 accent-[#EA580C]"
                    />
                    <Clock className="w-3.5 h-3.5 text-[#EA580C] shrink-0" aria-hidden="true" />
                    <span>Dura menos de un día (elegir horarios)</span>
                  </label>
                </div>

                {form.esMenorAUnDia && (
                  <TimeSlotPickerMenu
                    selectedSlots={form.horariosDisponibles || []}
                    onChange={(nextSlots) => {
                      setForm({ ...form, horariosDisponibles: nextSlots });
                      setErrors({ ...errors, horariosDisponibles: '' });
                    }}
                    error={errors.horariosDisponibles}
                  />
                )}
              </div>

              {/* Pregunta: ¿Se repite esta experiencia? */}
              <div className="space-y-3 rounded-xl border border-[#E5E3DC] bg-white p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <CalendarDays className="w-4 h-4 text-[#0F291E]" aria-hidden="true" />
                    <span className="text-xs font-bold text-[#0F291E]">
                      ¿Se repite esta experiencia?
                    </span>
                  </div>
                  <div className="inline-flex rounded-lg border border-[#CBD5E1] bg-[#FAF9F6] p-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        setForm({ ...form, seRepite: false });
                        setErrors({ ...errors, fechasRepeticion: '' });
                      }}
                      aria-pressed={!form.seRepite}
                      className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
                        !form.seRepite
                          ? 'bg-[#0F291E] text-white'
                          : 'text-[#475569] hover:text-[#0F291E]'
                      }`}
                    >
                      No
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const existingDates = form.fechasRepeticion || [];
                        const seededDates =
                          existingDates.length === 0 && form.fechaSalida
                            ? [form.fechaSalida]
                            : existingDates;
                        setForm({
                          ...form,
                          seRepite: true,
                          fechasRepeticion: seededDates,
                        });
                        setErrors({ ...errors, fechasRepeticion: '' });
                      }}
                      aria-pressed={Boolean(form.seRepite)}
                      className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
                        form.seRepite
                          ? 'bg-[#EA580C] text-white'
                          : 'text-[#475569] hover:text-[#0F291E]'
                      }`}
                    >
                      Sí
                    </button>
                  </div>
                </div>

                {form.seRepite && (
                  <RepeatCalendarPicker
                    anchorDate={form.fechaSalida}
                    selectedDates={form.fechasRepeticion || []}
                    onChange={(nextDates) => {
                      setForm({ ...form, fechasRepeticion: nextDates });
                      setErrors({ ...errors, fechasRepeticion: '' });
                    }}
                    error={errors.fechasRepeticion}
                  />
                )}
              </div>

              {/* Portada principal + Galería adicional */}
              <ExperienceGalleryManager
                coverUrl={form.imagenPrincipal}
                galleryUrls={form.galeriaImagenes || []}
                onChangeCover={(nextCover) => {
                  setForm({
                    ...form,
                    imagenPrincipal: nextCover,
                    galeriaImagenes: (form.galeriaImagenes || []).filter(
                      (u) => u !== nextCover.trim(),
                    ),
                  });
                  setErrors({ ...errors, imagenPrincipal: '' });
                }}
                onChangeGallery={(nextGallery) =>
                  setForm({ ...form, galeriaImagenes: nextGallery })
                }
                coverError={errors.imagenPrincipal}
              />

              <div>
                <label
                  htmlFor="exp-descripcion"
                  className="block text-xs font-bold text-[#0F291E] mb-1"
                >
                  Descripción de la experiencia
                </label>
                <textarea
                  id="exp-descripcion"
                  rows={3}
                  value={form.descripcion}
                  onChange={(e) => {
                    setForm({ ...form, descripcion: e.target.value });
                    setErrors({ ...errors, descripcion: '' });
                  }}
                  placeholder="Contale a la mara qué incluye el recorrido, vistas y puntos clave..."
                  className="w-full p-3 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#0F291E]"
                />
                {errors.descripcion && (
                  <p className="mt-1 text-xs text-[#DC2626]">
                    {errors.descripcion}
                  </p>
                )}
              </div>

              {/* Qué incluye */}
              <div className="space-y-2">
                <span className="block text-xs font-bold text-[#0F291E]">
                  ¿Qué incluye? ({form.incluye.length})
                </span>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newIncludeItem}
                    onChange={(e) => setNewIncludeItem(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddInclude();
                      }
                    }}
                    placeholder="Ej. Equipo de camping, cena caliente..."
                    aria-label="Agregar elemento incluido"
                    className="flex-1 h-9 px-3 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#0F291E]"
                  />
                  <button
                    type="button"
                    onClick={handleAddInclude}
                    className="inline-flex items-center gap-1 px-3 h-9 rounded-lg bg-[#F6F5F1] border border-[#CBD5E1] text-xs font-semibold text-[#0F291E] hover:bg-[#EAE8E0]"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    Agregar
                  </button>
                </div>
                {form.incluye.length > 0 && (
                  <ul className="flex flex-wrap gap-2">
                    {form.incluye.map((item, idx) => (
                      <li
                        key={`${item}-${idx}`}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#F6F5F1] border border-[#E5E3DC] text-xs text-[#334155]"
                      >
                        <span>{item}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveInclude(idx)}
                          aria-label={`Eliminar ${item}`}
                          className="text-[#64748B] hover:text-[#DC2626]"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Multi-Select Host N:M with collaboration invitations */}
              <MultiHostSelector
                hosts={hosts}
                selectedIds={form.anfitrionesIds}
                pendingIds={form.invitacionesPendientesIds || []}
                lockedHostId={lockedHostId}
                onChange={(nextConfirmedIds, nextPendingIds) => {
                  const normalized = normalizeCollaborationState(
                    nextConfirmedIds,
                    nextPendingIds,
                    lockedHostId,
                  );
                  setForm({
                    ...form,
                    anfitrionesIds: normalized.anfitrionesIds,
                    invitacionesPendientesIds: normalized.invitacionesPendientesIds,
                  });
                  setErrors({ ...errors, anfitrionesIds: '' });
                }}
                error={errors.anfitrionesIds}
              />

              {/* Visibility Toggles */}
              <div className="pt-2 flex flex-wrap gap-6">
                <label className="inline-flex items-center gap-2 text-sm text-[#111815] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.destacada}
                    onChange={(e) =>
                      setForm({ ...form, destacada: e.target.checked })
                    }
                    className="w-4 h-4 accent-[#EA580C]"
                  />
                  <span className="font-medium">
                    Destacada (&ldquo;Salidas que se llenan rápido&rdquo;)
                  </span>
                </label>

                <label className="inline-flex items-center gap-2 text-sm text-[#111815] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.idealParaGrupo}
                    onChange={(e) =>
                      setForm({ ...form, idealParaGrupo: e.target.checked })
                    }
                    className="w-4 h-4 accent-[#0F291E]"
                  />
                  <span className="font-medium">
                    Ideal para grupo (&ldquo;Para ir con la mara&rdquo;)
                  </span>
                </label>
              </div>
            </div>

            {/* Live Preview Column */}
            <div className="lg:col-span-5 lg:sticky lg:top-0 space-y-3">
              <div className="bg-white rounded-2xl border border-[#E5E3DC] p-4">
                <p className="text-xs font-bold text-[#0F291E] mb-1">
                  Vista previa en la plataforma
                </p>
                <p className="text-xs text-[#64748B] mb-4">
                  Así se verá la tarjeta pública con los anfitriones apilados.
                </p>
                <ExperienceCard experience={previewExperience} hosts={hosts} />
              </div>
            </div>
          </div>
          </div>

          <div className="bg-white px-6 py-3.5 border-t border-[#E5E3DC] flex items-center justify-end gap-3 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-[#CBD5E1] bg-white text-sm font-semibold text-[#334155] hover:bg-[#F8FAFC]"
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
                : initialExperience
                  ? 'Guardar cambios'
                  : 'Publicar experiencia'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
