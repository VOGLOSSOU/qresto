import { useMemo } from 'react';
import { generateQrMatrix, qrMatrixToSvgPath } from '@/utils/qrCode';

export interface TableQrCodeProps {
  value: string;
  size?: number;
  label: string;
  className?: string;
}

export function TableQrCode({
  value,
  size = 160,
  label,
  className = '',
}: TableQrCodeProps) {
  const { viewBoxSize, path } = useMemo(() => {
    const margin = 4;
    const matrix = generateQrMatrix(value);
    return {
      viewBoxSize: matrix.length + margin * 2,
      path: qrMatrixToSvgPath(matrix, margin),
    };
  }, [value]);

  return (
    <svg
      role="img"
      aria-label={label}
      data-qr-value={value}
      width={size}
      height={size}
      viewBox={`0 0 ${viewBoxSize} ${viewBoxSize}`}
      shapeRendering="crispEdges"
      className={`block bg-white ${className}`}
    >
      <rect width="100%" height="100%" fill="#FFFFFF" />
      <path d={path} fill="#1C1C1C" />
    </svg>
  );
}
