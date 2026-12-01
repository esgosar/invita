import React, { useMemo, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import type { DeparturePoint, GeoPoint } from '../types/cms';
import { LocationSearchMap, type MapMarker, type PickedPlace } from './LocationSearchMap';

interface DeparturePointsEditorProps {
  points: DeparturePoint[];
  destination?: (GeoPoint & { nombre: string }) | null;
  onChange: (next: DeparturePoint[]) => void;
  error?: string;
}

function newId(): string {
  return `salida-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export const DeparturePointsEditor: React.FC<DeparturePointsEditorProps> = ({
  points,
  destination,
  onChange,
  error,
}) => {
  const [candidate, setCandidate] = useState<PickedPlace | null>(null);
  const [candidateHora, setCandidateHora] = useState('');

  const markers = useMemo<MapMarker[]>(() => {
    const list: MapMarker[] = points.map((p, idx) => ({
      lat: p.lat,
      lng: p.lng,
      kind: 'salida',
      label: String(idx + 1),
      title: `${idx + 1}. ${p.nombre}`,
    }));
    if (destination) {
      list.push({
        lat: destination.lat,
        lng: destination.lng,
        kind: 'destino',
        label: '★',
        title: destination.nombre,
      });
    }
    if (candidate) {
      list.push({
        lat: candidate.lat,
        lng: candidate.lng,
        kind: 'candidato',
        label: String(points.length + 1),
        title: candidate.nombre,
      });
    }
    return list;
  }, [points, destination, candidate]);

  const addCandidate = () => {
    if (!candidate) return;
    const nombre = candidate.nombre.trim() || `Punto de salida ${points.length + 1}`;
    onChange([
      ...points,
      {
        id: newId(),
        nombre,
        lat: candidate.lat,
        lng: candidate.lng,
        hora: candidateHora || undefined,
      },
    ]);
    setCandidate(null);
    setCandidateHora('');
  };

  return (
    <div className="space-y-3">
      <p className="text-[11px] text-[#64748B]">
        Agregalos en el orden en que pasará el transporte (el primero será la salida&nbsp;1)
        e indicá a qué hora sale de cada uno.
      </p>

      {points.length > 0 && (
        <ol className="space-y-1.5">
          {points.map((p, idx) => (
            <li
              key={p.id}
              className="flex items-center gap-2.5 rounded-lg border border-[#E5E3DC] bg-white px-2.5 py-2"
            >
              <span className="w-6 h-6 rounded-full bg-[#EA580C] text-white text-[11px] font-bold grid place-items-center shrink-0 tabular-nums">
                {idx + 1}
              </span>
              <input
                type="text"
                value={p.nombre}
                onChange={(e) =>
                  onChange(
                    points.map((pt) =>
                      pt.id === p.id ? { ...pt, nombre: e.target.value } : pt,
                    ),
                  )
                }
                aria-label={`Nombre del punto de salida ${idx + 1}`}
                className="flex-1 min-w-0 h-8 px-2 rounded-md border border-transparent hover:border-[#E5E3DC] focus:border-[#0F291E] text-sm focus:outline-none"
              />
              <input
                type="time"
                value={p.hora || ''}
                onChange={(e) =>
                  onChange(
                    points.map((pt) =>
                      pt.id === p.id ? { ...pt, hora: e.target.value || undefined } : pt,
                    ),
                  )
                }
                aria-label={`Hora de salida del punto ${idx + 1}`}
                title="¿A qué hora sale de aquí?"
                className={`w-[124px] shrink-0 h-8 px-2 rounded-md border text-sm tabular-nums focus:outline-none focus:border-[#0F291E] ${
                  p.hora ? 'border-[#E5E3DC]' : 'border-[#F59E0B] bg-[#FFFBEB]'
                }`}
              />
              <button
                type="button"
                onClick={() => onChange(points.filter((pt) => pt.id !== p.id))}
                aria-label={`Quitar punto de salida ${idx + 1}`}
                className="p-1.5 rounded-md text-[#64748B] hover:text-[#DC2626] hover:bg-[#FEF2F2]"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </li>
          ))}
        </ol>
      )}

      <LocationSearchMap
        idPrefix="exp-salida"
        markers={markers}
        onPick={setCandidate}
        showRoute
        searchPlaceholder={`¿Dónde será la salida ${points.length + 1}?`}
      />

      {candidate && (
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 rounded-lg border border-dashed border-[#EA580C] bg-[#FFF7ED] p-2.5">
          <span className="w-6 h-6 rounded-full border-2 border-dashed border-[#EA580C] text-[#0F291E] text-[11px] font-bold grid place-items-center shrink-0 tabular-nums">
            {points.length + 1}
          </span>
          <input
            type="text"
            value={candidate.nombre}
            onChange={(e) => setCandidate({ ...candidate, nombre: e.target.value })}
            aria-label="Nombre del nuevo punto de salida"
            className="flex-1 min-w-0 h-9 px-2.5 rounded-md border border-[#FED7AA] bg-white text-sm focus:outline-none focus:border-[#EA580C]"
          />
          <input
            type="time"
            value={candidateHora}
            onChange={(e) => setCandidateHora(e.target.value)}
            aria-label="Hora de salida del nuevo punto"
            title="¿A qué hora sale de aquí?"
            className="w-[124px] shrink-0 h-9 px-2 rounded-md border border-[#FED7AA] bg-white text-sm tabular-nums focus:outline-none focus:border-[#EA580C]"
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={addCandidate}
              className="inline-flex items-center justify-center gap-1 px-3 h-9 rounded-md bg-[#EA580C] text-white text-xs font-bold hover:bg-[#C2410C] flex-1 sm:flex-none"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              Agregar como salida {points.length + 1}
            </button>
            <button
              type="button"
              onClick={() => setCandidate(null)}
              aria-label="Descartar punto"
              className="inline-flex items-center justify-center w-9 h-9 rounded-md border border-[#FED7AA] bg-white text-[#64748B] hover:text-[#DC2626]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {error && <p className="text-xs text-[#DC2626]">{error}</p>}
    </div>
  );
};
