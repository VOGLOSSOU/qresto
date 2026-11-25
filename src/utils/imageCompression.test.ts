import { describe, expect, it } from 'vitest';
import { compressImageFileToDataUrl } from './imageCompression';

describe('compressImageFileToDataUrl', () => {
  it('rejects non-image files with a clear French error', async () => {
    const textFile = new File(['hello'], 'menu.txt', { type: 'text/plain' });

    await expect(compressImageFileToDataUrl(textFile)).rejects.toThrow(
      'Veuillez sélectionner une image valide (PNG, JPG ou WebP).',
    );
  });

  it('reads an image File into a data URL without hanging when canvas 2D is unavailable', async () => {
    const pngBytes = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
    const imageFile = new File([pngBytes], 'plat.png', { type: 'image/png' });

    const result = await compressImageFileToDataUrl(imageFile);

    expect(result.startsWith('data:image/png;base64,')).toBe(true);
  });
});
