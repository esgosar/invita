import React, { useRef, useState } from 'react';
import { Download, RotateCcw, Upload, X } from 'lucide-react';
import { parseBackupJson } from '../utils/cmsLogic';
import type { Experience, Host } from '../types/cms';

interface JsonBackupModalProps {
  isOpen: boolean;
  onClose: () => void;
  onExport: () => Promise<void>;
  onImport: (data: { hosts: Host[]; experiences: Experience[] }) => Promise<void>;
  onResetSeed: () => Promise<void>;
  hostsCount: number;
  experiencesCount: number;
}

export const JsonBackupModal: React.FC<JsonBackupModalProps> = ({
  isOpen,
  onClose,
  onExport,
  onImport,
  onResetSeed,
  hostsCount,
  experiencesCount,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [pasteText, setPasteText] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (!isOpen) return null;

  const processRawJson = async (rawText: string) => {
    setError('');
    const result = parseBackupJson(rawText);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setBusy(true);
    try {
      await onImport(result.data);
      setPasteText('');
      onClose();
    } finally {
      setBusy(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    await processRawJson(text);
    e.target.value = '';
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F291E]/60 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="backup-modal-title"
    >
      <div className="bg-white w-full max-w-xl rounded-2xl border border-[#E5E3DC] shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E5E3DC] flex items-center justify-between">
          <div>
            <h2 id="backup-modal-title" className="text-lg font-extrabold text-[#0F291E]">
              Respaldo y migración JSON
            </h2>
            <p className="text-xs text-[#64748B] tabular-nums">
              Base actual en localStorage: {hostsCount} anfitriones · {experiencesCount}{' '}
              experiencias
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar respaldo JSON"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-[#475569] hover:bg-[#F6F5F1]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Export */}
          <div className="p-4 rounded-xl bg-[#F6F5F1] border border-[#E5E3DC] flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-bold text-[#0F291E]">
                Exportar base completa a JSON
              </h3>
              <p className="text-xs text-[#64748B]">
                Descargá un respaldo estático listo para Git, Cloudflare D1 o Supabase.
              </p>
            </div>
            <button
              type="button"
              onClick={onExport}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0F291E] hover:bg-[#193E2E] text-white text-xs font-bold transition-colors whitespace-nowrap"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              Exportar JSON
            </button>
          </div>

          {/* Import */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#0F291E]">
                Importar respaldo JSON
              </h3>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0F291E] hover:bg-[#F6F5F1]"
              >
                <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                Subir archivo .json
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleFileUpload}
                className="hidden"
              />
            </div>

            <textarea
              rows={4}
              value={pasteText}
              onChange={(e) => {
                setPasteText(e.target.value);
                setError('');
              }}
              placeholder='O pegá aquí el contenido JSON con { "hosts": [...], "experiences": [...] }'
              aria-label="Contenido JSON para importar"
              className="w-full p-3 rounded-xl border border-[#CBD5E1] text-xs font-mono focus:outline-none focus:border-[#0F291E]"
            />

            {error && <p className="text-xs font-medium text-[#DC2626]">{error}</p>}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <button
                type="button"
                onClick={async () => {
                  setBusy(true);
                  try {
                    await onResetSeed();
                    onClose();
                  } finally {
                    setBusy(false);
                  }
                }}
                disabled={busy}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#64748B] hover:text-[#0F291E]"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Restaurar datos iniciales de Guatemala
              </button>

              <button
                type="button"
                disabled={busy || !pasteText.trim()}
                onClick={() => processRawJson(pasteText)}
                className="px-4 py-2 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] text-white text-xs font-bold transition-colors disabled:opacity-50"
              >
                Importar JSON pegado
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
