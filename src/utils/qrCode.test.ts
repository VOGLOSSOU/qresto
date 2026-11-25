import { describe, expect, it } from 'vitest';
import {
  buildTableQrPath,
  buildTableQrUrl,
  generateQrMatrix,
  qrMatrixToSvgPath,
  renderQrToPngDataUrl,
} from './qrCode';

describe('qrCode utilities', () => {
  it('builds relative path and full URL for a restaurant table', () => {
    expect(buildTableQrPath('chez-awa', 12)).toBe('/r/chez-awa/t/12');
    expect(buildTableQrUrl('chez-awa', 12, 'https://qresto.juna.bj')).toBe(
      'https://qresto.juna.bj/r/chez-awa/t/12',
    );
    expect(buildTableQrUrl('chez-awa', 4, 'https://qresto.juna.bj/')).toBe(
      'https://qresto.juna.bj/r/chez-awa/t/4',
    );
  });

  it('generates a valid square QR matrix with finder patterns in three corners', () => {
    const matrix = generateQrMatrix('https://qresto.juna.bj/r/chez-awa/t/12');
    const size = matrix.length;

    expect(size).toBeGreaterThanOrEqual(21);
    expect((size - 21) % 4).toBe(0);
    expect(matrix.every((row) => row.length === size)).toBe(true);

    // Top-left 7x7 finder outer border and center 3x3 should be dark
    expect(matrix[0][0]).toBe(true);
    expect(matrix[0][6]).toBe(true);
    expect(matrix[6][0]).toBe(true);
    expect(matrix[3][3]).toBe(true);
    expect(matrix[1][1]).toBe(false);

    // Top-right and bottom-left finder centers
    expect(matrix[3][size - 4]).toBe(true);
    expect(matrix[size - 4][3]).toBe(true);
  });

  it('builds an SVG path and exports a valid PNG data URL', async () => {
    const url = 'https://qresto.juna.bj/r/chez-awa/t/7';
    const matrix = generateQrMatrix(url);
    const path = qrMatrixToSvgPath(matrix);
    expect(path.startsWith('M')).toBe(true);
    expect(path).toContain('h1v1h-1z');

    const pngDataUrl = await renderQrToPngDataUrl(url, { size: 256 });
    expect(pngDataUrl.startsWith('data:image/png;base64,')).toBe(true);

    // Verify PNG magic signature (89 50 4E 47 0D 0A 1A 0A)
    const base64 = pngDataUrl.slice('data:image/png;base64,'.length);
    const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
    expect(Array.from(bytes.slice(0, 8))).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);
  });
});
