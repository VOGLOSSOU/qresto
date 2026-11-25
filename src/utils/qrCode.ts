import QRCode from 'qrcode';

export function buildTableQrPath(slug: string, tableNumber: number): string {
  return `/r/${encodeURIComponent(slug)}/t/${tableNumber}`;
}

export function buildTableQrUrl(
  slug: string,
  tableNumber: number,
  origin?: string,
): string {
  const rawOrigin =
    origin ?? (typeof window !== 'undefined' ? window.location.origin : '');
  const normalizedOrigin = rawOrigin.replace(/\/+$/, '');
  return `${normalizedOrigin}${buildTableQrPath(slug, tableNumber)}`;
}

export function generateQrMatrix(text: string): boolean[][] {
  const { modules } = QRCode.create(text, { errorCorrectionLevel: 'M' });
  const size = modules.size;
  const matrix: boolean[][] = [];
  for (let row = 0; row < size; row += 1) {
    const line: boolean[] = [];
    for (let col = 0; col < size; col += 1) {
      line.push(Boolean(modules.get(row, col)));
    }
    matrix.push(line);
  }
  return matrix;
}

export interface QrRenderOptions {
  /** Pixel size for PNG export (default 512). */
  size?: number;
  /** Quiet zone in modules around the QR matrix (default 4 per ISO standard). */
  margin?: number;
}

export function qrMatrixToSvgPath(matrix: boolean[][], margin = 4): string {
  const commands: string[] = [];
  for (let r = 0; r < matrix.length; r += 1) {
    for (let c = 0; c < matrix[r].length; c += 1) {
      if (matrix[r][c]) {
        commands.push(`M${c + margin},${r + margin}h1v1h-1z`);
      }
    }
  }
  return commands.join('');
}

export async function renderQrToPngDataUrl(
  text: string,
  options: QrRenderOptions = {},
): Promise<string> {
  const { size = 512, margin = 4 } = options;
  return QRCode.toDataURL(text, {
    width: size,
    margin,
    errorCorrectionLevel: 'M',
    color: {
      dark: '#1C1C1C',
      light: '#FFFFFF',
    },
  });
}

export async function downloadTableQrPng(
  slug: string,
  tableNumber: number,
  origin?: string,
): Promise<{ filename: string; dataUrl: string; url: string }> {
  const url = buildTableQrUrl(slug, tableNumber, origin);
  const dataUrl = await renderQrToPngDataUrl(url, { size: 512 });
  const filename = `juna-qresto-${slug}-table-${tableNumber}.png`;

  if (typeof document !== 'undefined') {
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = filename;
    link.rel = 'noopener';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  return { filename, dataUrl, url };
}
