import React, { useRef, useState } from 'react';
import { AlertTriangle, ImagePlus, Star, Trash2, Upload } from 'lucide-react';
import { readAndResizeImageFile } from '../utils/imageUpload';
import { ResilientImage } from './ResilientImage';

interface ExperienceGalleryManagerProps {
  coverUrl: string;
  galleryUrls: string[];
  onChangeCover: (nextCover: string) => void;
  onChangeGallery: (nextGallery: string[]) => void;
  /** Imágenes que ya usa otra experiencia: no se pueden reutilizar. */
  usedElsewhere: Set<string>;
  coverError?: string;
}

const REUSED_MSG = 'Esa foto ya se usa en otra experiencia. Subí una foto original.';

export const ExperienceGalleryManager: React.FC<ExperienceGalleryManagerProps> = ({
  coverUrl,
  galleryUrls,
  onChangeCover,
  onChangeGallery,
  usedElsewhere,
  coverError,
}) => {
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingGallery, setUploadingGallery] = useState(false);
  const [uploadError, setUploadError] = useState('');

  const coverFileInputRef = useRef<HTMLInputElement | null>(null);
  const galleryFileInputRef = useRef<HTMLInputElement | null>(null);

  const cover = coverUrl.trim();
  const isReused = (url: string) => usedElsewhere.has(url.trim());

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCover(true);
    setUploadError('');
    try {
      const dataUrl = await readAndResizeImageFile(file, 960);
      if (isReused(dataUrl)) {
        setUploadError(REUSED_MSG);
      } else if (galleryUrls.includes(dataUrl)) {
        setUploadError('Esa foto ya está en la galería. Usá "Hacer portada" o subí otra.');
      } else {
        onChangeCover(dataUrl);
      }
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
      const accepted: string[] = [];
      let skippedReused = 0;
      let skippedRepeated = 0;
      for (const file of files) {
        const dataUrl = await readAndResizeImageFile(file, 960);
        if (isReused(dataUrl)) {
          skippedReused += 1;
        } else if (dataUrl === cover || galleryUrls.includes(dataUrl) || accepted.includes(dataUrl)) {
          skippedRepeated += 1;
        } else {
          accepted.push(dataUrl);
        }
      }
      if (accepted.length > 0) onChangeGallery([...galleryUrls, ...accepted]);
      const notes: string[] = [];
      if (skippedReused > 0) {
        notes.push(`${skippedReused} foto(s) ya se usan en otra experiencia`);
      }
      if (skippedRepeated > 0) {
        notes.push(`${skippedRepeated} foto(s) estaban repetidas`);
      }
      if (notes.length > 0) setUploadError(`No se agregaron: ${notes.join(' y ')}.`);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'No se pudieron procesar las imágenes.',
      );
    } finally {
      setUploadingGallery(false);
      e.target.value = '';
    }
  };

  const removeGalleryUrl = (url: string) => {
    onChangeGallery(galleryUrls.filter((u) => u !== url));
  };

  const promoteToCover = (url: string) => {
    const withoutNewCover = galleryUrls.filter((u) => u !== url);
    const nextGallery =
      cover && cover !== url && !withoutNewCover.includes(cover)
        ? [cover, ...withoutNewCover]
        : withoutNewCover;
    onChangeCover(url);
    onChangeGallery(nextGallery);
  };

  const ReusedBadge = () => (
    <span className="absolute top-1.5 left-1.5 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#DC2626] text-white text-[10px] font-bold">
      <AlertTriangle className="w-3 h-3" aria-hidden="true" />
      Repetida
    </span>
  );

  return (
    <div className="space-y-4">
      <p className="text-[11px] text-[#64748B]">
        Usá fotos originales tuyas. No se aceptan imágenes que ya aparezcan en otra experiencia.
      </p>

      {/* Foto principal de portada */}
      <div
        className="rounded-xl border border-[#E5E3DC] bg-[#FAF9F6] p-3.5 space-y-2.5"
        data-testid="cover-photo-section"
      >
        <div className="flex items-center gap-1.5">
          <Star className="w-3.5 h-3.5 text-[#EA580C]" aria-hidden="true" />
          <span className="text-xs font-bold text-[#0F291E]">
            ¿Qué foto querés de portada?
          </span>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative w-24 h-18 aspect-[4/3] rounded-lg overflow-hidden border border-[#E5E3DC] bg-white shrink-0">
            {cover ? (
              <>
                <ResilientImage
                  src={cover}
                  alt="Vista previa de portada"
                  className="w-full h-full object-cover"
                />
                {isReused(cover) && <ReusedBadge />}
              </>
            ) : (
              <div className="w-full h-full grid place-items-center text-[#94A3B8]">
                <ImagePlus className="w-6 h-6" aria-hidden="true" />
              </div>
            )}
          </div>
          <div className="flex-1 min-w-0 space-y-1.5">
            <button
              type="button"
              onClick={() => coverFileInputRef.current?.click()}
              disabled={uploadingCover}
              className="inline-flex items-center gap-1.5 px-3 h-9 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F1F5F9] text-xs font-semibold text-[#0F291E]"
            >
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {uploadingCover ? 'Procesando…' : cover ? 'Cambiar portada' : 'Subir portada'}
              </span>
            </button>
            <p className="text-[11px] text-[#64748B]">
              Se muestra en la tarjeta y primero en la galería.
            </p>
            <input
              ref={coverFileInputRef}
              type="file"
              accept="image/*"
              onChange={handleCoverUpload}
              aria-label="Seleccionar foto principal de portada"
              className="hidden"
            />
          </div>
        </div>
        {coverError && <p className="text-xs text-[#DC2626]">{coverError}</p>}
      </div>

      {/* Galería adicional */}
      <div
        className="rounded-xl border border-[#E5E3DC] bg-[#FAF9F6] p-3.5 space-y-3"
        data-testid="additional-gallery-section"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <ImagePlus className="w-4 h-4 text-[#0F291E]" aria-hidden="true" />
            <span className="text-xs font-bold text-[#0F291E]">
              ¿Qué más querés mostrar? ({galleryUrls.length})
            </span>
          </div>
          <button
            type="button"
            onClick={() => galleryFileInputRef.current?.click()}
            disabled={uploadingGallery}
            className="inline-flex items-center gap-1.5 px-3 h-8 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F1F5F9] text-xs font-semibold text-[#0F291E]"
          >
            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{uploadingGallery ? 'Subiendo…' : 'Subir fotos'}</span>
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

        {galleryUrls.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1">
            {galleryUrls.map((url, idx) => (
              <div
                key={`${idx}-${url.slice(-24)}`}
                className="relative rounded-xl overflow-hidden border border-[#E5E3DC] bg-white"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F1F5F9]">
                  <ResilientImage
                    src={url}
                    alt={`Foto adicional ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                  {isReused(url) && <ReusedBadge />}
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
            Subí más fotos para mostrarlas en la página de la experiencia.
          </p>
        )}

        {uploadError && <p className="text-xs text-[#DC2626]">{uploadError}</p>}
      </div>
    </div>
  );
};
