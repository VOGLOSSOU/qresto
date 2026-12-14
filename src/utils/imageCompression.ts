const DEFAULT_MAX_WIDTH = 800;
const DEFAULT_QUALITY = 0.78;

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error("Impossible de lire l'image sélectionnée."));
      }
    };
    reader.onerror = () => reject(new Error("Échec du chargement de l'image."));
    reader.readAsDataURL(file);
  });
}

function canUseCanvas2d(): boolean {
  if (typeof document === 'undefined' || typeof Image === 'undefined') {
    return false;
  }
  if (typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent)) {
    return false;
  }
  try {
    const probeCanvas = document.createElement('canvas');
    return typeof probeCanvas.getContext === 'function' && probeCanvas.getContext('2d') !== null;
  } catch {
    return false;
  }
}

/**
 * Browser micro-wrapper that reads an image File and resizes/compresses it via Canvas
 * into a lightweight JPEG Data URL (max 800px wide) to protect localStorage quota.
 * Falls back cleanly to the raw Data URL in environments without Canvas 2D (e.g. jsdom).
 */
export async function compressImageFileToDataUrl(
  file: File,
  options: { maxWidth?: number; quality?: number } = {},
): Promise<string> {
  if (file.type && !file.type.startsWith('image/')) {
    throw new Error('Veuillez sélectionner une image valide (PNG, JPG ou WebP).');
  }

  const rawDataUrl = await readFileAsDataUrl(file);

  if (!canUseCanvas2d()) {
    return rawDataUrl;
  }

  const maxWidth = options.maxWidth ?? DEFAULT_MAX_WIDTH;
  const quality = options.quality ?? DEFAULT_QUALITY;

  try {
    return await new Promise<string>((resolve) => {
      const img = new Image();
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const targetWidth = Math.max(1, Math.round(img.width * scale));
        const targetHeight = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = targetWidth;
        canvas.height = targetHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(rawDataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => resolve(rawDataUrl);
      img.src = rawDataUrl;
    });
  } catch {
    return rawDataUrl;
  }
}
