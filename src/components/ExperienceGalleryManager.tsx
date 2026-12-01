import React, { useRef, useState } from 'react';
import { ImagePlus, Plus, Star, Trash2, Upload } from 'lucide-react';
import { INVITA_IMAGE_PRESETS } from '../utils/cmsLogic';
import { readAndResizeImageFile } from '../utils/imageUpload';
import { ResilientImage } from './ResilientImage';

interface ExperienceGalleryManagerProps {
  coverUrl: string;
  galleryUrls: string[];
  onChangeCover: (nextCover: string) => void;
  onChangeGallery: (nextGallery: string[]) => void;
  coverError?: string;
}

export const ExperienceGalleryManager: React.FC<ExperienceGalleryManagerProps> = ({
  coverUrl,
  galleryUrls,
  onChangeCover,
  onChangeGallery,
  coverError,
}) => {
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingGallery, setUploadingGallery] = useState(false);
  const [galleryUrlInput, setGalleryUrlInput] = useState('');
  const [uploadError, setUploadError] = useState('');

  const coverFileInputRef = useRef<HTMLInputElement | null>(null);
  const galleryFileInputRef = useRef<HTMLInputElement | null>(null);

  const experiencePresets = INVITA_IMAGE_PRESETS.filter(
    (p) => p.category === 'experience',
  );

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCover(true);
    setUploadError('');
    try {
      const dataUrl = await readAndResizeImageFile(file, 960);
      onChangeCover(dataUrl);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'No se pudo procesar la foto de portada.',
      );
    } finally {
      setUploadingCover(false);
      e.target.value = '';
    }
  };

  const handleGalleryFilesUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploadingGallery(true);
    setUploadError('');
    try {
      const resizedUrls: string[] = [];
      for (const file of files) {
        const dataUrl = await readAndResizeImageFile(file, 960);
        resizedUrls.push(dataUrl);
      }
      const next = Array.from(
        new Set([...galleryUrls, ...resizedUrls].filter((u) => u && u !== coverUrl.trim())),
      );
      onChangeGallery(next);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'No se pudieron procesar las imágenes.',
      );
    } finally {
      setUploadingGallery(false);
      e.target.value = '';
    }
  };

  const addGalleryUrl = (rawUrl: string) => {
    const clean = rawUrl.trim();
    if (!clean) return;
    if (clean === coverUrl.trim() || galleryUrls.includes(clean)) {
      setGalleryUrlInput('');
      return;
    }
    onChangeGallery([...galleryUrls, clean]);
    setGalleryUrlInput('');
  };

  const removeGalleryUrl = (url: string) => {
    onChangeGallery(galleryUrls.filter((u) => u !== url));
  };

  const promoteToCover = (url: string) => {
    const oldCover = coverUrl.trim();
    const withoutNewCover = galleryUrls.filter((u) => u !== url);
    const nextGallery =
      oldCover && oldCover !== url && !withoutNewCover.includes(oldCover)
        ? [oldCover, ...withoutNewCover]
        : withoutNewCover;
    onChangeCover(url);
    onChangeGallery(nextGallery);
  };

  return (
    <div className="space-y-4">
      {/* Sección 1: Foto principal de portada */}
      <div
        className="rounded-xl border border-[#E5E3DC] bg-[#FAF9F6] p-3.5 space-y-2.5"
        data-testid="cover-photo-section"
      >
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="exp-imagen"
            className="text-xs font-bold text-[#0F291E] flex items-center gap-1.5"
          >
            <Star className="w-3.5 h-3.5 text-[#EA580C]" aria-hidden="true" />
            <span>Foto principal de portada</span>
          </label>
          <span className="text-[11px] text-[#64748B]">
            Se muestra en la tarjeta y primero en la galería
          </span>
        </div>

        <div className="flex items-center gap-3">
          <div className="w-20 h-16 rounded-lg overflow-hidden border border-[#E5E3DC] bg-white shrink-0">
            <ResilientImage
              src={coverUrl}
              alt="Vista previa de portada"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="flex-1 min-w-0 space-y-2">
            <div className="flex gap-2">
              <input
                id="exp-imagen"
                type="text"
                value={coverUrl}
                onChange={(e) => onChangeCover(e.target.value)}
                placeholder="/img/acatenango.webp o https://..."
                className="flex-1 min-w-0 h-9 px-3 rounded-lg border border-[#CBD5E1] bg-white text-xs sm:text-sm focus:outline-none focus:border-[#0F291E]"
              />
              <button
                type="button"
                onClick={() => coverFileInputRef.current?.click()}
                disabled={uploadingCover}
                className="inline-flex items-center gap-1 px-2.5 h-9 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F1F5F9] text-xs font-semibold text-[#0F291E] shrink-0"
              >
                <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{uploadingCover ? '...' : 'Subir portada'}</span>
              </button>
              <input
                ref={coverFileInputRef}
                type="file"
                accept="image/*"
                onChange={handleCoverUpload}
                aria-label="Seleccionar foto principal de portada"
                className="hidden"
              />
            </div>

            <div className="flex flex-wrap gap-1">
              {experiencePresets.slice(0, 6).map((preset) => (
                <button
                  key={preset.url}
                  type="button"
                  onClick={() => onChangeCover(preset.url)}
                  className={`px-2 py-0.5 rounded text-[11px] font-semibold border transition-colors ${
                    coverUrl === preset.url
                      ? 'bg-[#0F291E] text-white border-[#0F291E]'
                      : 'bg-white text-[#334155] border-[#E2E8F0] hover:border-[#0F291E]/40'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
        </div>
        {coverError && <p className="text-xs text-[#DC2626]">{coverError}</p>}
      </div>

      {/* Sección 2: Galería adicional de la experiencia */}
      <div
        className="rounded-xl border border-[#E5E3DC] bg-[#FAF9F6] p-3.5 space-y-3"
        data-testid="additional-gallery-section"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <ImagePlus className="w-4 h-4 text-[#0F291E]" aria-hidden="true" />
            <span className="text-xs font-bold text-[#0F291E]">
              Otras imágenes de la experiencia ({galleryUrls.length})
            </span>
          </div>
          <button
            type="button"
            onClick={() => galleryFileInputRef.current?.click()}
            disabled={uploadingGallery}
            className="inline-flex items-center gap-1.5 px-3 h-8 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F1F5F9] text-xs font-semibold text-[#0F291E]"
          >
            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{uploadingGallery ? 'Subiendo...' : 'Subir más fotos'}</span>
          </button>
          <input
            ref={galleryFileInputRef}
            type="file"
            accept="image/*"
            multiple
            onChange={handleGalleryFilesUpload}
            aria-label="Seleccionar imágenes adicionales para la galería"
            className="hidden"
          />
        </div>

        <div className="flex gap-2">
          <input
            id="exp-galeria-url"
            type="text"
            value={galleryUrlInput}
            onChange={(e) => setGalleryUrlInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addGalleryUrl(galleryUrlInput);
              }
            }}
            placeholder="Pegá la URL de otra foto (ej. /img/fuego2.webp)"
            aria-label="URL de imagen adicional"
            className="flex-1 min-w-0 h-9 px-3 rounded-lg border border-[#CBD5E1] bg-white text-xs sm:text-sm focus:outline-none focus:border-[#0F291E]"
          />
          <button
            type="button"
            onClick={() => addGalleryUrl(galleryUrlInput)}
            className="inline-flex items-center gap-1 px-3 h-9 rounded-lg bg-white border border-[#CBD5E1] text-xs font-semibold text-[#0F291E] hover:bg-[#F1F5F9] shrink-0"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Agregar foto</span>
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {experiencePresets.map((preset) => {
            const isAdded = galleryUrls.includes(preset.url);
            const isCover = coverUrl.trim() === preset.url;
            return (
              <button
                key={`extra-${preset.url}`}
                type="button"
                disabled={isCover}
                onClick={() =>
                  isAdded ? removeGalleryUrl(preset.url) : addGalleryUrl(preset.url)
                }
                className={`px-2 py-0.5 rounded text-[11px] font-semibold border transition-colors ${
                  isCover
                    ? 'bg-[#E2E8F0] text-[#94A3B8] border-[#E2E8F0] cursor-not-allowed'
                    : isAdded
                      ? 'bg-[#EA580C] text-white border-[#EA580C]'
                      : 'bg-white text-[#334155] border-[#CBD5E1] hover:border-[#0F291E]/50'
                }`}
              >
                {isCover ? `${preset.label} (Portada)` : isAdded ? `✓ ${preset.label}` : `+ ${preset.label}`}
              </button>
            );
          })}
        </div>

        {galleryUrls.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1">
            {galleryUrls.map((url, idx) => (
              <div
                key={`${url}-${idx}`}
                className="relative group rounded-xl overflow-hidden border border-[#E5E3DC] bg-white"
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-[#F1F5F9]">
                  <ResilientImage
                    src={url}
                    alt={`Foto adicional ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex items-center justify-between gap-1 px-2 py-1.5 bg-white border-t border-[#E5E3DC]">
                  <button
                    type="button"
                    onClick={() => promoteToCover(url)}
                    className="text-[11px] font-semibold text-[#0F291E] hover:text-[#EA580C] truncate"
                    title="Usar esta foto como portada"
                  >
                    Hacer portada
                  </button>
                  <button
                    type="button"
                    onClick={() => removeGalleryUrl(url)}
                    aria-label={`Eliminar foto adicional ${idx + 1}`}
                    className="text-[#64748B] hover:text-[#DC2626] p-0.5 shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-[11px] text-[#64748B]">
            Agregá fotos adicionales para mostrarlas en la galería de la página de la experiencia.
          </p>
        )}

        {uploadError && <p className="text-xs text-[#DC2626]">{uploadError}</p>}
      </div>
    </div>
  );
};
