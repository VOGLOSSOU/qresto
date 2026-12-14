declare module 'qrcode' {
  export type QRCodeErrorCorrectionLevel = 'L' | 'M' | 'Q' | 'H';

  export interface QRCodeBitMatrix {
    readonly size: number;
    readonly data: Uint8Array;
    get(row: number, col: number): number;
  }

  export interface QRCodeData {
    readonly modules: QRCodeBitMatrix;
    readonly version: number;
  }

  export interface QRCodeOptions {
    errorCorrectionLevel?: QRCodeErrorCorrectionLevel;
  }

  export interface QRCodeToDataURLOptions extends QRCodeOptions {
    width?: number;
    margin?: number;
    color?: {
      dark?: string;
      light?: string;
    };
  }

  export function create(text: string, options?: QRCodeOptions): QRCodeData;
  export function toDataURL(
    text: string,
    options?: QRCodeToDataURLOptions,
  ): Promise<string>;
}
