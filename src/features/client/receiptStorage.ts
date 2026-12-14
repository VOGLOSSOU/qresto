import type { Receipt } from '@/types/domain';

const RECEIPT_STORAGE_PREFIX = 'juna-qresto:receipt';

export function getReceiptStorageKey(slug: string, tableNumber: number): string {
  return `${RECEIPT_STORAGE_PREFIX}:${slug}:${tableNumber}`;
}

export function loadReceipt(slug: string, tableNumber: number): Receipt | null {
  try {
    const raw = window.sessionStorage.getItem(getReceiptStorageKey(slug, tableNumber));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<Receipt> | null;
    if (
      !parsed ||
      typeof parsed.reference !== 'string' ||
      typeof parsed.restaurantName !== 'string' ||
      typeof parsed.tableNumber !== 'number' ||
      !Array.isArray(parsed.items) ||
      typeof parsed.subtotalFcfa !== 'number' ||
      typeof parsed.tipFcfa !== 'number' ||
      typeof parsed.totalFcfa !== 'number' ||
      typeof parsed.channel !== 'string' ||
      typeof parsed.paidAt !== 'string'
    ) {
      return null;
    }
    return parsed as Receipt;
  } catch {
    return null;
  }
}

export function saveReceipt(slug: string, tableNumber: number, receipt: Receipt): void {
  try {
    window.sessionStorage.setItem(
      getReceiptStorageKey(slug, tableNumber),
      JSON.stringify(receipt),
    );
  } catch {
    // Ignore storage quota or privacy-mode errors gracefully
  }
}

export function clearReceipt(slug: string, tableNumber: number): void {
  try {
    window.sessionStorage.removeItem(getReceiptStorageKey(slug, tableNumber));
  } catch {
    // Ignore storage errors gracefully
  }
}
