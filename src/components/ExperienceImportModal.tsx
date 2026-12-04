import React, { useMemo, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, FileUp, Loader2, X } from 'lucide-react';
import type { Experience, Host } from '../types/cms';
import { formatGTQ } from '../utils/cmsLogic';
import { ResilientImage } from './ResilientImage';

interface ExperienceImportModalProps {
  hosts: Host[];
  experiences: Experience[];
  onImport: (exp: Experience) => Promise<void>;
  onDone: () => Promise<void> | void;
  onClose: () => void;
}

type ItemState = 'pendiente' | 'subiendo' | 'ok' | 'omitida' | 'error';

/** Lee un archivo de experiencias: { experiencias: [...] } o { experiences: [...] } o un arreglo. */
function parseFile(text: string): { list: Experience[]; anfitrionId?: string; origen?: string } {
  const data = JSON.parse(text);
  const list = Array.isArray(data) ? data : data.experiencias || data.experiences;
  if (!Array.isArray(list) || list.length === 0) {
    throw new Error('El archivo no tiene experiencias.');
  }
  const valid = list.filter((e) => e && typeof e === 'object' && e.id && e.titulo);
  if (valid.length === 0) throw new Error('Ninguna experiencia del archivo tiene id y título.');
  return { list: valid, anfitrionId: data.anfitrionId, origen: data.origen };
}

/**
 * Agrega experiencias desde un archivo sin borrar las que ya existen.
 * Cada una se sube por separado, con sus fotos.
 */
export const ExperienceImportModal: React.FC<ExperienceImportModalProps> = ({
  hosts,
  experiences,
  onImport,
  onDone,
  onClose,
}) => {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [items, setItems] = useState<Experience[]>([]);
  const [origen, setOrigen] = useState('');
  const [hostId, setHostId] = useState('');
  const [replace, setReplace] = useState(false);
  const [error, setError] = useState('');
  const [running, setRunning] = useState(false);
  const [finished, setFinished] = useState(false);
  const [total, setTotal] = useState(0);
  const [states, setStates] = useState<Record<string, { s: ItemState; msg?: string }>>({});

  const existingIds = useMemo(() => new Set(experiences.map((e) => e.id)), [experiences]);
  const toImport = items.filter((e) => replace || !existingIds.has(e.id));
  const done = Object.values(states).filter((x) => x.s === 'ok').length;
  const failed = Object.values(states).filter((x) => x.s === 'error').length;

  const handleFile = async (file: File) => {
    setError('');
    setStates({});
    setFinished(false);
    try {
      const parsed = parseFile(await file.text());
      setItems(parsed.list);
      setOrigen(parsed.origen || file.name);
      const suggested =
        hosts.find((h) => h.id === parsed.anfitrionId)?.id ||
        hosts.find((h) => parsed.list[0].anfitrionesIds?.includes(h.id))?.id ||
        '';
      setHostId(suggested);
    } catch (err) {
      setItems([]);
      setError(err instanceof Error ? err.message : 'No se pudo leer el archivo.');
    }
  };

  const run = async () => {
    if (!hostId) {
      setError('Elegí a qué anfitrión pertenecen estas experiencias.');
      return;
    }
    setRunning(true);
    setError('');
    setTotal(toImport.length);
    const next: Record<string, { s: ItemState; msg?: string }> = {};
    for (const e of items) next[e.id] = { s: toImport.includes(e) ? 'pendiente' : 'omitida' };
    setStates({ ...next });
    for (const e of toImport) {
      next[e.id] = { s: 'subiendo' };
      setStates({ ...next });
      try {
        const { _fechasSugeridas: _omit, ...clean } = e as Experience & { _fechasSugeridas?: boolean };
        void _omit;
        await onImport({
          ...clean,
          anfitrionesIds: [hostId],
          invitacionesPendientesIds: [],
        });
        next[e.id] = { s: 'ok' };
      } catch (err) {
        next[e.id] = { s: 'error', msg: err instanceof Error ? err.message : 'Error' };
      }
      setStates({ ...next });
    }
    setRunning(false);
    setFinished(true);
    await onDone();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F291E]/60 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-title"
    >
      <div className="bg-white w-full max-w-2xl max-h-[92vh] rounded-2xl border border-[#E5E3DC] shadow-2xl flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E5E3DC] flex items-start justify-between gap-3">
          <div>
            <h2 id="import-title" className="text-lg font-extrabold text-[#0F291E]">
              Agregar experiencias desde un archivo
            </h2>
            <p className="text-xs text-[#64748B]">
              Se suman a las que ya tenés: no se borra nada. Cada una se sube con sus fotos.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={running}
            aria-label="Cerrar"
            className="w-9 h-9 rounded-lg grid place-items-center text-[#475569] hover:bg-[#F1F5F9] disabled:opacity-40"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={running}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#CBD5E1] bg-white text-sm font-semibold text-[#0F291E] hover:bg-[#F1F5F9]"
            >
              <FileUp className="w-4 h-4" aria-hidden="true" />
              {items.length > 0 ? 'Elegir otro archivo' : 'Elegir archivo (.json)'}
            </button>
            {origen && <span className="text-xs text-[#64748B] truncate">Origen: {origen}</span>}
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFile(f);
                e.target.value = '';
              }}
            />
          </div>

          {items.length > 0 && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-[#E5E3DC] bg-[#FAF9F6] p-3.5">
                <label className="text-xs font-bold text-[#0F291E]">
                  ¿De qué anfitrión son?
                  <select
                    value={hostId}
                    onChange={(e) => setHostId(e.target.value)}
                    disabled={running}
                    className="mt-1 w-full h-10 px-3 rounded-lg border border-[#CBD5E1] bg-white text-sm font-normal"
                  >
                    <option value="">Elegí un anfitrión…</option>
                    {hosts.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.nombre}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex items-start gap-2 text-xs text-[#334155] sm:pt-5">
                  <input
                    type="checkbox"
                    checked={replace}
                    onChange={(e) => setReplace(e.target.checked)}
                    disabled={running}
                    className="mt-0.5 w-4 h-4 accent-[#EA580C]"
                  />
                  <span>
                    Actualizar las que ya existen ({items.filter((e) => existingIds.has(e.id)).length}).
                    Si no, se saltan.
                  </span>
                </label>
              </div>

              <ul className="divide-y divide-[#F0EFEA] rounded-xl border border-[#E5E3DC]">
                {items.map((e) => {
                  const st = states[e.id];
                  const exists = existingIds.has(e.id);
                  const fotos = (e.imagenPrincipal ? 1 : 0) + (e.galeriaImagenes || []).length;
                  return (
                    <li key={e.id} className="flex items-center gap-3 px-3 py-2">
                      <span className="w-12 h-10 rounded-md overflow-hidden bg-[#141917] shrink-0">
                        <ResilientImage src={e.imagenPrincipal} alt="" className="w-full h-full" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold text-[#111815] truncate">{e.titulo}</span>
                        <span className="block text-[11px] text-[#64748B] truncate">
                          {e.destino} · desde {formatGTQ(e.precioGTQ)} · {fotos} foto{fotos === 1 ? '' : 's'}
                          {(e.modalidadesDetalle || []).length > 0
                            ? ` · ${(e.modalidadesDetalle || []).length} modalidades`
                            : ''}
                          {exists ? ' · ya existe' : ''}
                        </span>
                        {st?.s === 'error' && (
                          <span className="block text-[11px] text-[#DC2626]">{st.msg}</span>
                        )}
                      </span>
                      <span className="shrink-0 text-[11px] font-semibold">
                        {st?.s === 'subiendo' && <Loader2 className="w-4 h-4 animate-spin text-[#EA580C]" />}
                        {st?.s === 'ok' && <CheckCircle2 className="w-4 h-4 text-[#0F766E]" />}
                        {st?.s === 'error' && <AlertTriangle className="w-4 h-4 text-[#DC2626]" />}
                        {st?.s === 'omitida' && <span className="text-[#94A3B8]">Saltada</span>}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </>
          )}

          {error && (
            <p role="alert" className="text-sm text-[#DC2626]">
              {error}
            </p>
          )}
        </div>

        <div className="px-6 py-3.5 border-t border-[#E5E3DC] flex flex-wrap items-center justify-end gap-3">
          {(running || finished) && (
            <span className="mr-auto text-xs font-semibold text-[#334155]">
              {done} de {total} subidas{failed > 0 ? ` · ${failed} con error` : ''}
            </span>
          )}
          <button
            type="button"
            onClick={onClose}
            disabled={running}
            className="px-4 py-2 rounded-lg border border-[#CBD5E1] text-sm font-semibold text-[#334155] disabled:opacity-40"
          >
            {finished ? 'Cerrar' : 'Cancelar'}
          </button>
          {!finished && (
            <button
              type="button"
              onClick={run}
              disabled={running || toImport.length === 0}
              className="px-5 py-2 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] text-white text-sm font-bold disabled:opacity-50"
            >
              {running
                ? 'Subiendo…'
                : `Agregar ${toImport.length} experiencia${toImport.length === 1 ? '' : 's'}`}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
