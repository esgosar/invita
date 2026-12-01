import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Backpack,
  Bus,
  CalendarDays,
  Check,
  Clock,
  MapPin,
  Minus,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import type {
  ElementType,
  Experience,
  Host,
} from '../types/cms';
import {
  buildDurationLabel,
  describeExigencia,
  difficultyFromScore,
  ELEMENT_ORDER,
  ELEMENTS_META,
  findReusedImages,
  getExigenciaScore,
  getExperienceElements,
  isDurationLessThanOneDay,
  parseDurationText,
  normalizeCollaborationState,
  normalizeExperienceExtras,
  validateExperienceInput,
} from '../utils/cmsLogic';
import { ExperienceCard } from './ExperienceCard';
import { hasCuratedItinerary } from '../utils/experienceDetails';
import { DeparturePointsEditor } from './DeparturePointsEditor';
import { ExperienceGalleryManager } from './ExperienceGalleryManager';
import { LocationSearchMap, type MapMarker } from './LocationSearchMap';
import { MultiHostSelector } from './MultiHostSelector';
import { RepeatCalendarPicker } from './RepeatCalendarPicker';
import { SmartNumberInput } from './SmartNumberInput';
import { TimeSlotPickerMenu } from './TimeSlotPickerMenu';

interface ExperienceFormModalProps {
  isOpen: boolean;
  initialExperience: Experience | null;
  hosts: Host[];
  experiences: Experience[];
  lockedHostId?: string;
  onClose: () => void;
  onSave: (payload: Omit<Experience, 'id'> & { id?: string }) => Promise<void>;
}

const EMPTY_FORM = (): Omit<Experience, 'id'> => ({
  titulo: '',
  destino: '',
  destinoCoord: undefined,
  elemento: 'Fuego',
  elementos: ['Fuego'],
  incluyeTransporte: false,
  puntosSalida: [],
  precioGTQ: 550,
  fechaSalida: '2026-12-28',
  duracion: '1 día',
  duracionDias: 1,
  duracionHoras: 3,
  cuposTotales: 12,
  cuposDisponibles: 12,
  dificultad: 'Intermedio',
  exigencia: 50,
  edadMin: undefined,
  edadMax: undefined,
  llevar: ['Agua pura', 'Bloqueador solar'],
  imagenPrincipal: '',
  galeriaImagenes: [],
  seRepite: false,
  fechasRepeticion: [],
  esMenorAUnDia: false,
  horariosDisponibles: [],
  descripcion: '',
  incluye: ['Guías certificados'],
  anfitrionesIds: [],
  invitacionesPendientesIds: [],
});

/** Etiqueta con forma de pregunta, para que el formulario sea más conversacional. */
const Question: React.FC<{ htmlFor?: string; children: React.ReactNode; hint?: string }> = ({
  htmlFor,
  children,
  hint,
}) => (
  <div className="mb-1.5">
    {htmlFor ? (
      <label htmlFor={htmlFor} className="block text-sm font-bold text-[#0F291E]">
        {children}
      </label>
    ) : (
      <span className="block text-sm font-bold text-[#0F291E]">{children}</span>
    )}
    {hint && <p className="text-[11px] text-[#64748B] mt-0.5">{hint}</p>}
  </div>
);

const YesNo: React.FC<{
  value: boolean;
  onChange: (next: boolean) => void;
  label: string;
}> = ({ value, onChange, label }) => (
  <div className="inline-flex rounded-lg border border-[#CBD5E1] bg-[#FAF9F6] p-0.5" role="group" aria-label={label}>
    <button
      type="button"
      onClick={() => onChange(false)}
      aria-pressed={!value}
      className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
        !value ? 'bg-[#0F291E] text-white' : 'text-[#475569] hover:text-[#0F291E]'
      }`}
    >
      No
    </button>
    <button
      type="button"
      onClick={() => onChange(true)}
      aria-pressed={value}
      className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
        value ? 'bg-[#EA580C] text-white' : 'text-[#475569] hover:text-[#0F291E]'
      }`}
    >
      Sí
    </button>
  </div>
);

const Stepper: React.FC<{
  id: string;
  value: number;
  min: number;
  max: number;
  onChange: (next: number) => void;
  unit: (n: number) => string;
}> = ({ id, value, min, max, onChange, unit }) => {
  const clamp = (n: number) => Math.min(max, Math.max(min, Math.round(n)));
  return (
    <div className="inline-flex items-center gap-2">
      <button
        type="button"
        onClick={() => onChange(clamp(value - 1))}
        disabled={value <= min}
        aria-label="Restar uno"
        className="w-9 h-9 rounded-lg border border-[#CBD5E1] bg-white grid place-items-center text-[#0F291E] hover:bg-[#F1F5F9] disabled:opacity-40"
      >
        <Minus className="w-4 h-4" />
      </button>
      <input
        id={id}
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        value={value}
        onChange={(e) => {
          const n = Number(e.target.value);
          if (Number.isFinite(n)) onChange(clamp(n));
        }}
        className="w-16 h-9 text-center rounded-lg border border-[#CBD5E1] text-sm font-bold tabular-nums focus:outline-none focus:border-[#0F291E]"
      />
      <button
        type="button"
        onClick={() => onChange(clamp(value + 1))}
        disabled={value >= max}
        aria-label="Sumar uno"
        className="w-9 h-9 rounded-lg border border-[#CBD5E1] bg-white grid place-items-center text-[#0F291E] hover:bg-[#F1F5F9] disabled:opacity-40"
      >
        <Plus className="w-4 h-4" />
      </button>
      <span className="text-sm text-[#475569]">{unit(value)}</span>
    </div>
  );
};

const ListEditor: React.FC<{
  id: string;
  items: string[];
  onChange: (next: string[]) => void;
  placeholder: string;
}> = ({ id, items, onChange, placeholder }) => {
  const [draft, setDraft] = useState('');
  const add = () => {
    const t = draft.trim();
    if (!t) return;
    if (!items.some((i) => i.toLowerCase() === t.toLowerCase())) onChange([...items, t]);
    setDraft('');
  };
  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <input
          id={id}
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              add();
            }
          }}
          placeholder={placeholder}
          className="flex-1 min-w-0 h-9 px-3 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#0F291E]"
        />
        <button
          type="button"
          onClick={add}
          className="inline-flex items-center gap-1 px-3 h-9 rounded-lg bg-[#F6F5F1] border border-[#CBD5E1] text-xs font-semibold text-[#0F291E] hover:bg-[#EAE8E0]"
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          Agregar
        </button>
      </div>
      {items.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {items.map((item, idx) => (
            <li
              key={`${item}-${idx}`}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#F6F5F1] border border-[#E5E3DC] text-xs text-[#334155]"
            >
              <span>{item}</span>
              <button
                type="button"
                onClick={() => onChange(items.filter((_, i) => i !== idx))}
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
  );
};

/** Dónde está cada campo, para llevar al usuario a lo primero que falta. */
const ERROR_TARGET: Record<string, string> = {
  titulo: 'exp-titulo',
  elementos: 'exp-elementos',
  destino: 'exp-destino-search',
  puntosSalida: 'exp-salida-search',
  horaDestino: 'exp-hora-destino',
  precioGTQ: 'exp-precio',
  fechaSalida: 'exp-fecha',
  cuposTotales: 'exp-cupos-totales',
  cuposDisponibles: 'exp-cupos-disp',
  edad: 'exp-edad-min',
  duracion: 'exp-duracion-box',
  horariosDisponibles: 'exp-duracion-box',
  fechasRepeticion: 'exp-repite-box',
  imagenPrincipal: 'exp-fotos',
  descripcion: 'exp-descripcion',
  anfitrionesIds: 'exp-anfitriones',
};

export const ExperienceFormModal: React.FC<ExperienceFormModalProps> = ({
  isOpen,
  initialExperience,
  hosts,
  experiences,
  lockedHostId,
  onClose,
  onSave,
}) => {
  const [form, setForm] = useState<Omit<Experience, 'id'> & { id?: string }>(
    EMPTY_FORM(),
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [showAllErrors, setShowAllErrors] = useState(false);
  const [saveError, setSaveError] = useState('');
  const isEditing = Boolean(initialExperience?.id);
  const isDuplicate = Boolean(initialExperience && !initialExperience.id);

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
        elementos: getExperienceElements(initialExperience),
        puntosSalida: Array.isArray(initialExperience.puntosSalida)
          ? initialExperience.puntosSalida.map((p) => ({ ...p }))
          : [],
        incluyeTransporte: Boolean(initialExperience.incluyeTransporte),
        exigencia: getExigenciaScore(initialExperience),
        duracionDias:
          initialExperience.duracionDias ??
          parseDurationText(initialExperience.duracion).dias ??
          1,
        duracionHoras:
          initialExperience.duracionHoras ??
          parseDurationText(initialExperience.duracion).horas ??
          3,
        llevar: Array.isArray(initialExperience.llevar) ? [...initialExperience.llevar] : [],
        incluye: [...initialExperience.incluye],
        anfitrionesIds: normalized.anfitrionesIds,
        invitacionesPendientesIds: normalized.invitacionesPendientesIds,
      });
    } else {
      const fresh = EMPTY_FORM();
      if (lockedHostId) {
        fresh.anfitrionesIds = [lockedHostId];
      }
      setForm(fresh);
    }
    setErrors({});
    setShowAllErrors(false);
    setSaveError('');
  }, [isOpen, initialExperience, lockedHostId]);

  const currentId = form.id;
  const usedElsewhere = useMemo(() => {
    const set = new Set<string>();
    for (const exp of experiences) {
      if (currentId && exp.id === currentId) continue;
      if (exp.imagenPrincipal) set.add(exp.imagenPrincipal.trim());
      for (const u of exp.galeriaImagenes || []) set.add(u.trim());
    }
    return set;
  }, [experiences, currentId]);

  const destinationMarkers = useMemo<MapMarker[]>(
    () =>
      form.destinoCoord
        ? [
            {
              lat: form.destinoCoord.lat,
              lng: form.destinoCoord.lng,
              kind: 'destino',
              label: '★',
              title: form.destino,
            },
          ]
        : [],
    [form.destinoCoord, form.destino],
  );

  if (!isOpen) return null;

  const selectedElements = form.elementos && form.elementos.length > 0 ? form.elementos : [];

  const toggleElement = (el: ElementType) => {
    const next = selectedElements.includes(el)
      ? selectedElements.filter((x) => x !== el)
      : ELEMENT_ORDER.filter((x) => x === el || selectedElements.includes(x));
    setForm({ ...form, elementos: next, elemento: next[0] || form.elemento });
    setErrors({ ...errors, elementos: '' });
  };

  const exigencia = getExigenciaScore(form);
  const curatedItinerary = hasCuratedItinerary(form.id);
  const lessThanDay = Boolean(form.esMenorAUnDia);
  const duracionLabel = buildDurationLabel(lessThanDay, form.duracionDias, form.duracionHoras);

  const buildPayload = () => {
    const normalized = normalizeCollaborationState(
      form.anfitrionesIds,
      form.invitacionesPendientesIds || [],
      lockedHostId,
    );
    const extras = normalizeExperienceExtras(form);
    const incluyeTransporte = Boolean(form.incluyeTransporte);
    const { destacada: _d, idealParaGrupo: _g, ...rest } = form;
    void _d;
    void _g;
    const edadMin = Number.isFinite(form.edadMin) ? form.edadMin : undefined;
    const edadMax = Number.isFinite(form.edadMax) ? form.edadMax : undefined;
    return {
      ...rest,
      ...extras,
      elementos: selectedElements,
      elemento: selectedElements[0] || form.elemento,
      exigencia,
      dificultad: difficultyFromScore(exigencia),
      duracion: duracionLabel,
      duracionDias: lessThanDay ? undefined : form.duracionDias || 1,
      duracionHoras: lessThanDay ? form.duracionHoras || 1 : undefined,
      edadMin,
      edadMax,
      llevar: form.llevar || [],
      incluyeTransporte,
      puntosSalida: incluyeTransporte ? form.puntosSalida || [] : [],
      anfitrionesIds: normalized.anfitrionesIds,
      invitacionesPendientesIds: normalized.invitacionesPendientesIds,
    };
  };

  const validate = (payload: ReturnType<typeof buildPayload>) => {
    const validation = validateExperienceInput(payload);
    if (curatedItinerary) delete validation.horaDestino;
    const reused = findReusedImages(
      [payload.imagenPrincipal, ...(payload.galeriaImagenes || [])],
      experiences,
      form.id,
    );
    if (reused.length > 0 && !validation.imagenPrincipal) {
      // Mantener el orden del formulario: las fotos van antes que la descripción
      const ordered: Record<string, string> = {};
      for (const [k, v] of Object.entries(validation)) {
        if (k === 'descripcion' || k === 'anfitrionesIds') {
          ordered.imagenPrincipal =
            ordered.imagenPrincipal ||
            'Hay fotos marcadas como "Repetida". Reemplazalas por fotos originales.';
        }
        ordered[k] = v;
      }
      ordered.imagenPrincipal =
        ordered.imagenPrincipal ||
        'Hay fotos marcadas como "Repetida". Reemplazalas por fotos originales.';
      return ordered;
    }
    return validation;
  };

  const livePayload = buildPayload();
  const liveErrors = validate(livePayload);
  const firstMissing = Object.entries(liveErrors)[0];

  const goToField = (key: string) => {
    const el = document.getElementById(ERROR_TARGET[key] || '');
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
      window.setTimeout(() => el.focus({ preventScroll: true }), 350);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveError('');
    if (firstMissing) {
      setErrors(liveErrors);
      setShowAllErrors(true);
      goToField(firstMissing[0]);
      return;
    }
    setSaving(true);
    try {
      await onSave(livePayload);
      onClose();
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'No se pudo guardar. Intentá de nuevo.');
    } finally {
      setSaving(false);
    }
  };

  const previewExperience: Experience = {
    ...livePayload,
    id: form.id || 'preview',
    titulo: form.titulo.trim() || 'Título de tu nueva aventura en Guatemala',
    destino: form.destino.trim() || '¿Dónde será?',
    precioGTQ: Number(form.precioGTQ) || 0,
    cuposTotales: Number(form.cuposTotales) || 1,
    cuposDisponibles: Number(form.cuposDisponibles) || 0,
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
              {isEditing
                ? 'Editar experiencia'
                : isDuplicate
                  ? 'Nueva salida (copia)'
                  : 'Crear nueva experiencia'}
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
            <div className="lg:col-span-7 space-y-4">
              {/* Lo básico */}
              <section className="bg-white rounded-2xl border border-[#E5E3DC] p-5 space-y-5">
                <div>
                  <Question htmlFor="exp-titulo">¿Cómo se llama tu experiencia?</Question>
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

                <div>
                  <Question hint="Podés elegir varios.">
                    ¿Con qué elementos se vive?
                  </Question>
                  <div id="exp-elementos" tabIndex={-1} className="flex flex-wrap gap-2" role="group" aria-label="Elementos de la experiencia">
                    {ELEMENT_ORDER.map((el) => {
                      const active = selectedElements.includes(el);
                      const meta = ELEMENTS_META[el];
                      return (
                        <button
                          key={el}
                          type="button"
                          onClick={() => toggleElement(el)}
                          aria-pressed={active}
                          title={meta.tagline}
                          className={`inline-flex items-center gap-1.5 px-3 h-9 rounded-full border text-xs font-semibold transition-colors ${
                            active
                              ? 'text-white border-transparent'
                              : 'bg-white text-[#334155] border-[#CBD5E1] hover:border-[#0F291E]/50'
                          }`}
                          style={active ? { backgroundColor: meta.dotColor } : undefined}
                        >
                          {active ? (
                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          ) : (
                            <span
                              className="w-2 h-2 rounded-full"
                              style={{ backgroundColor: meta.dotColor }}
                              aria-hidden="true"
                            />
                          )}
                          {el}
                        </button>
                      );
                    })}
                  </div>
                  {errors.elementos && (
                    <p className="mt-1 text-xs text-[#DC2626]">{errors.elementos}</p>
                  )}
                </div>

                <div>
                  <Question
                    htmlFor="exp-dificultad"
                    hint="Mové la barra hasta donde creas. Así lo verán los clientes."
                  >
                    ¿Qué tan exigente es?
                  </Question>
                  <input
                    id="exp-dificultad"
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    value={exigencia}
                    onChange={(e) => setForm({ ...form, exigencia: Number(e.target.value) })}
                    aria-valuetext={`${describeExigencia(exigencia)}, ${(exigencia / 10).toFixed(1)} de 10`}
                    className="exig-range w-full cursor-pointer"
                  />
                  <div className="flex justify-between text-[11px] font-semibold text-[#64748B] mt-1.5">
                    <span>Tranquila</span>
                    <span>Muy exigente</span>
                  </div>
                  <p className="mt-1 text-sm">
                    <b className="text-[#0F291E]">{describeExigencia(exigencia)}</b>{' '}
                    <span className="text-[#64748B] tabular-nums">
                      · {(exigencia / 10).toFixed(1)}/10
                    </span>
                  </p>
                </div>
              </section>

              {/* Lugar */}
              <section className="bg-white rounded-2xl border border-[#E5E3DC] p-5 space-y-3">
                <Question hint="Buscalo por nombre, usá tu ubicación actual o tocá el mapa.">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-[#EA580C]" aria-hidden="true" />
                    ¿Dónde será?
                  </span>
                </Question>
                <LocationSearchMap
                  idPrefix="exp-destino"
                  markers={destinationMarkers}
                  onPick={(place) => {
                    setForm({
                      ...form,
                      destino: place.nombre,
                      destinoCoord: { lat: place.lat, lng: place.lng },
                    });
                    setErrors({ ...errors, destino: '' });
                  }}
                  searchPlaceholder="Ej. Volcán Acatenango, Panajachel, Semuc Champey…"
                />
                <div>
                  <label htmlFor="exp-destino" className="block text-xs font-semibold text-[#475569] mb-1">
                    ¿Cómo querés que aparezca el lugar?
                  </label>
                  <input
                    id="exp-destino"
                    type="text"
                    value={form.destino}
                    onChange={(e) => {
                      setForm({ ...form, destino: e.target.value });
                      setErrors({ ...errors, destino: '' });
                    }}
                    placeholder="Se llena solo al elegir en el mapa"
                    className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#0F291E]"
                  />
                  {errors.destino && (
                    <p className="mt-1 text-xs text-[#DC2626]">{errors.destino}</p>
                  )}
                </div>
              </section>

              {/* Transporte */}
              <section className="bg-white rounded-2xl border border-[#E5E3DC] p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0F291E]">
                    <Bus className="w-4 h-4 text-[#0F291E]" aria-hidden="true" />
                    ¿Se incluye transporte?
                  </span>
                  <YesNo
                    label="¿Se incluye transporte?"
                    value={Boolean(form.incluyeTransporte)}
                    onChange={(next) => {
                      setForm({ ...form, incluyeTransporte: next });
                      setErrors({ ...errors, puntosSalida: '' });
                    }}
                  />
                </div>
                {form.incluyeTransporte && (
                  <>
                    <p className="text-sm font-bold text-[#0F291E]">¿Desde dónde sale?</p>
                    <DeparturePointsEditor
                      points={form.puntosSalida || []}
                      destination={
                        form.destinoCoord
                          ? { ...form.destinoCoord, nombre: form.destino }
                          : null
                      }
                      onChange={(next) => {
                        setForm({ ...form, puntosSalida: next });
                        setErrors({ ...errors, puntosSalida: '' });
                      }}
                      error={errors.puntosSalida}
                    />
                  </>
                )}
              </section>

              {/* Horarios del recorrido */}
              {!curatedItinerary && (
              <section className="bg-white rounded-2xl border border-[#E5E3DC] p-5 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <Question
                      htmlFor="exp-hora-destino"
                      hint={
                        form.incluyeTransporte
                          ? 'Así se arma el itinerario que ve el cliente.'
                          : 'Hora de encuentro en el lugar.'
                      }
                    >
                      {form.incluyeTransporte
                        ? '¿A qué hora llegan al destino?'
                        : '¿A qué hora empieza?'}
                    </Question>
                    <input
                      id="exp-hora-destino"
                      type="time"
                      value={form.horaDestino || ''}
                      onChange={(e) => {
                        setForm({ ...form, horaDestino: e.target.value || undefined });
                        setErrors({ ...errors, horaDestino: '' });
                      }}
                      className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] text-sm tabular-nums focus:outline-none focus:border-[#0F291E]"
                    />
                    {errors.horaDestino && (
                      <p className="mt-1 text-xs text-[#DC2626]">{errors.horaDestino}</p>
                    )}
                  </div>
                  <div>
                    <Question htmlFor="exp-hora-fin" hint="Opcional.">
                      ¿A qué hora termina?
                    </Question>
                    <input
                      id="exp-hora-fin"
                      type="time"
                      value={form.horaFin || ''}
                      onChange={(e) => setForm({ ...form, horaFin: e.target.value || undefined })}
                      className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] text-sm tabular-nums focus:outline-none focus:border-[#0F291E]"
                    />
                  </div>
                </div>
              </section>
              )}

              {/* Precio, fecha y cupos */}
              <section className="bg-white rounded-2xl border border-[#E5E3DC] p-5 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <Question htmlFor="exp-precio" hint="Por persona, en quetzales.">
                      ¿Cuánto cobrarás?
                    </Question>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-[#64748B] pointer-events-none">
                        Q
                      </span>
                      <SmartNumberInput
                        id="exp-precio"
                        value={form.precioGTQ}
                        onChangeNumber={(nextVal) => {
                          setForm({ ...form, precioGTQ: nextVal });
                          setErrors({ ...errors, precioGTQ: '' });
                        }}
                        placeholder="550"
                        className="w-full h-10 pl-7 pr-3 rounded-lg border border-[#CBD5E1] text-sm tabular-nums focus:outline-none focus:border-[#0F291E]"
                      />
                    </div>
                    {errors.precioGTQ && (
                      <p className="mt-1 text-xs text-[#DC2626]">{errors.precioGTQ}</p>
                    )}
                  </div>

                  <div>
                    <Question htmlFor="exp-fecha" hint="La primera fecha de salida.">
                      ¿Cuándo sale?
                    </Question>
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
                      <p className="mt-1 text-xs text-[#DC2626]">{errors.fechaSalida}</p>
                    )}
                  </div>

                  <div>
                    <Question htmlFor="exp-cupos-totales">¿Cuántas personas pueden ir?</Question>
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
                      <p className="mt-1 text-xs text-[#DC2626]">{errors.cuposTotales}</p>
                    )}
                  </div>

                  <div>
                    <Question htmlFor="exp-cupos-disp">¿Cuántos lugares quedan libres?</Question>
                    <SmartNumberInput
                      id="exp-cupos-disp"
                      value={form.cuposDisponibles}
                      onChangeNumber={(nextVal) => {
                        setForm({ ...form, cuposDisponibles: nextVal });
                        setErrors({ ...errors, cuposDisponibles: '' });
                      }}
                      placeholder="12"
                      className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] text-sm tabular-nums focus:outline-none focus:border-[#0F291E]"
                    />
                    {errors.cuposDisponibles && (
                      <p className="mt-1 text-xs text-[#DC2626]">{errors.cuposDisponibles}</p>
                    )}
                  </div>
                </div>

                <div>
                  <Question hint="Dejá vacío el máximo si no hay límite.">
                    ¿Para qué edades es?
                  </Question>
                  <div className="flex items-center gap-2">
                    <label htmlFor="exp-edad-min" className="text-xs font-semibold text-[#475569]">
                      Desde
                    </label>
                    <SmartNumberInput
                      id="exp-edad-min"
                      value={form.edadMin ?? Number.NaN}
                      onChangeNumber={(n) => {
                        setForm({ ...form, edadMin: Number.isFinite(n) ? n : undefined });
                        setErrors({ ...errors, edad: '' });
                      }}
                      placeholder="0"
                      className="w-20 h-10 px-3 rounded-lg border border-[#CBD5E1] text-sm tabular-nums focus:outline-none focus:border-[#0F291E]"
                    />
                    <label htmlFor="exp-edad-max" className="text-xs font-semibold text-[#475569]">
                      hasta
                    </label>
                    <SmartNumberInput
                      id="exp-edad-max"
                      value={form.edadMax ?? Number.NaN}
                      onChangeNumber={(n) => {
                        setForm({ ...form, edadMax: Number.isFinite(n) ? n : undefined });
                        setErrors({ ...errors, edad: '' });
                      }}
                      placeholder="Sin límite"
                      className="w-24 h-10 px-3 rounded-lg border border-[#CBD5E1] text-sm tabular-nums focus:outline-none focus:border-[#0F291E]"
                    />
                    <span className="text-sm text-[#475569]">años</span>
                  </div>
                  {errors.edad && <p className="mt-1 text-xs text-[#DC2626]">{errors.edad}</p>}
                </div>

                <div
                  id="exp-duracion-box"
                  className="space-y-3 rounded-xl border border-[#E5E3DC] bg-[#FAF9F6] p-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 text-xs font-bold text-[#0F291E]">
                      <Clock className="w-4 h-4 text-[#EA580C]" aria-hidden="true" />
                      ¿Dura menos de un día?
                    </span>
                    <YesNo
                      label="¿Dura menos de un día?"
                      value={lessThanDay}
                      onChange={(next) => {
                        setForm({ ...form, esMenorAUnDia: next });
                        setErrors({ ...errors, horariosDisponibles: '', duracion: '' });
                      }}
                    />
                  </div>
                  {lessThanDay ? (
                    <>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label htmlFor="exp-horas" className="text-xs font-semibold text-[#475569]">
                          ¿Cuántas horas dura?
                        </label>
                        <Stepper
                          id="exp-horas"
                          value={form.duracionHoras || 1}
                          min={1}
                          max={23}
                          onChange={(n) => setForm({ ...form, duracionHoras: n })}
                          unit={(n) => (n === 1 ? 'hora' : 'horas')}
                        />
                      </div>
                      <TimeSlotPickerMenu
                        selectedSlots={form.horariosDisponibles || []}
                        onChange={(nextSlots) => {
                          setForm({ ...form, horariosDisponibles: nextSlots });
                          setErrors({ ...errors, horariosDisponibles: '' });
                        }}
                        error={errors.horariosDisponibles}
                      />
                    </>
                  ) : (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label htmlFor="exp-dias" className="text-xs font-semibold text-[#475569]">
                        ¿Cuántos días dura?
                      </label>
                      <Stepper
                        id="exp-dias"
                        value={form.duracionDias || 1}
                        min={1}
                        max={60}
                        onChange={(n) => setForm({ ...form, duracionDias: n })}
                        unit={(n) => (n === 1 ? 'día' : `días / ${n - 1} ${n - 1 === 1 ? 'noche' : 'noches'}`)}
                      />
                    </div>
                  )}
                </div>

                <div
                  id="exp-repite-box"
                  className="space-y-3 rounded-xl border border-[#E5E3DC] bg-[#FAF9F6] p-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 text-xs font-bold text-[#0F291E]">
                      <CalendarDays className="w-4 h-4 text-[#0F291E]" aria-hidden="true" />
                      ¿Se repite esta experiencia?
                    </span>
                    <YesNo
                      label="¿Se repite esta experiencia?"
                      value={Boolean(form.seRepite)}
                      onChange={(next) => {
                        if (!next) {
                          setForm({ ...form, seRepite: false });
                        } else {
                          const existingDates = form.fechasRepeticion || [];
                          const seededDates =
                            existingDates.length === 0 && form.fechaSalida
                              ? [form.fechaSalida]
                              : existingDates;
                          setForm({ ...form, seRepite: true, fechasRepeticion: seededDates });
                        }
                        setErrors({ ...errors, fechasRepeticion: '' });
                      }}
                    />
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
              </section>

              {/* Fotos */}
              <section id="exp-fotos" className="bg-white rounded-2xl border border-[#E5E3DC] p-5 space-y-3">
                <Question>¿Cómo se ve tu experiencia?</Question>
                <ExperienceGalleryManager
                  coverUrl={form.imagenPrincipal}
                  galleryUrls={form.galeriaImagenes || []}
                  usedElsewhere={usedElsewhere}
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
                  onChangeGallery={(nextGallery) => {
                    setForm({ ...form, galeriaImagenes: nextGallery });
                    setErrors({ ...errors, imagenPrincipal: '' });
                  }}
                  coverError={errors.imagenPrincipal}
                />
              </section>

              {/* Descripción e incluye */}
              <section className="bg-white rounded-2xl border border-[#E5E3DC] p-5 space-y-5">
                <div>
                  <Question
                    htmlFor="exp-descripcion"
                    hint="Qué se vive, qué se ve y por qué vale la pena."
                  >
                    ¿Cómo se la contarías a un amigo?
                  </Question>
                  <textarea
                    id="exp-descripcion"
                    rows={4}
                    value={form.descripcion}
                    onChange={(e) => {
                      setForm({ ...form, descripcion: e.target.value });
                      setErrors({ ...errors, descripcion: '' });
                    }}
                    placeholder="Contale a la mara qué incluye el recorrido, vistas y puntos clave..."
                    className="w-full p-3 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#0F291E]"
                  />
                  {errors.descripcion && (
                    <p className="mt-1 text-xs text-[#DC2626]">{errors.descripcion}</p>
                  )}
                </div>

                <div>
                  <Question htmlFor="exp-incluye">¿Qué incluye? ({form.incluye.length})</Question>
                  <ListEditor
                    id="exp-incluye"
                    items={form.incluye}
                    onChange={(next) => setForm({ ...form, incluye: next })}
                    placeholder="Ej. Equipo de camping, cena caliente..."
                  />
                </div>

                <div>
                  <Question
                    htmlFor="exp-llevar"
                    hint="Lo que cada explorador tiene que traer."
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Backpack className="w-4 h-4 text-[#EA580C]" aria-hidden="true" />
                      ¿Qué deben llevar? ({(form.llevar || []).length})
                    </span>
                  </Question>
                  <ListEditor
                    id="exp-llevar"
                    items={form.llevar || []}
                    onChange={(next) => setForm({ ...form, llevar: next })}
                    placeholder="Ej. Chumpa, linterna, zapatos de montaña..."
                  />
                </div>
              </section>

              {/* Anfitriones */}
              <section id="exp-anfitriones" className="bg-white rounded-2xl border border-[#E5E3DC] p-5 space-y-3">
                <Question hint="Podés invitar a otros guías o agencias a colaborar.">
                  ¿Quiénes la guían?
                </Question>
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
              </section>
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

          <div className="bg-white px-6 py-3.5 border-t border-[#E5E3DC] flex flex-wrap items-center justify-end gap-3 shrink-0">
            {saveError ? (
              <span
                role="alert"
                className="mr-auto inline-flex items-center gap-1.5 min-w-0 text-left text-xs font-semibold rounded-lg px-2.5 py-1.5 text-[#B91C1C] bg-[#FEF2F2]"
              >
                <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{saveError}</span>
              </span>
            ) : firstMissing ? (
              <button
                type="button"
                onClick={() => {
                  setShowAllErrors(true);
                  setErrors(liveErrors);
                  goToField(firstMissing[0]);
                }}
                className={`mr-auto inline-flex items-center gap-1.5 min-w-0 text-left text-xs font-semibold rounded-lg px-2.5 py-1.5 ${
                  showAllErrors
                    ? 'text-[#B91C1C] bg-[#FEF2F2]'
                    : 'text-[#92400E] bg-[#FFFBEB]'
                } hover:underline`}
                aria-live="polite"
              >
                <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  Falta: {firstMissing[1]}
                  {Object.keys(liveErrors).length > 1 && (
                    <span className="font-normal opacity-80">
                      {' '}(+{Object.keys(liveErrors).length - 1} más)
                    </span>
                  )}
                </span>
              </button>
            ) : (
              <span className="mr-auto inline-flex items-center gap-1.5 text-xs font-semibold text-[#047857]">
                <Check className="w-4 h-4" aria-hidden="true" />
                Todo listo para publicar
              </span>
            )}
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
                : isEditing
                  ? 'Guardar cambios'
                  : 'Publicar experiencia'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
