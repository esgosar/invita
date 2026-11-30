/**
 * Reads an image File selected by the user and resizes/compresses it cleanly
 * so local uploads persist reliably in localStorage without exceeding quota.
 */
export async function readAndResizeImageFile(
  file: File,
  maxDimension = 520,
): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Seleccioná un archivo de imagen válido (JPG, PNG o WebP).');
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('No se pudo leer la imagen seleccionada.'));
    };
    reader.onerror = () => reject(new Error('Error leyendo el archivo.'));
    reader.readAsDataURL(file);
  });

  // Load into an HTMLImageElement to downscale if larger than maxDimension
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Formato de imagen no soportado.'));
    image.src = dataUrl;
  });

  const { width, height } = img;
  if (width <= maxDimension && height <= maxDimension && dataUrl.length < 180_000) {
    return dataUrl;
  }

  const scale = Math.min(1, maxDimension / Math.max(width, height));
  const targetW = Math.max(1, Math.round(width * scale));
  const targetH = Math.max(1, Math.round(height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return dataUrl;

  ctx.drawImage(img, 0, 0, targetW, targetH);

  // Preserve transparency for PNG logos, compress photos to WebP/JPEG
  if (file.type === 'image/png') {
    return canvas.toDataURL('image/png');
  }
  return canvas.toDataURL('image/jpeg', 0.84);
}
