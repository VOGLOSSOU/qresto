import { beforeEach, describe, expect, it } from 'vitest';
import type { Receipt } from '@/types/domain';
import { clearReceipt, loadReceipt, saveReceipt } from './receiptStorage';

const sampleReceipt: Receipt = {
  reference: 'JQR-123456',
  restaurantName: 'Chez Awa',
  tableNumber: 4,
  items: [
    {
      dishId: 'dish-1',
      dishName: 'Riz au gras & Poulet braisé',
      unitPriceFcfa: 3500,
      quantity: 2,
    },
  ],
  subtotalFcfa: 7000,
  tipFcfa: 700,
  totalFcfa: 7700,
  channel: 'feexpay',
  operator: 'mtn_momo',
  paidAt: '2026-11-25T12:15:00.000Z',
};

describe('receiptStorage', () => {
  beforeEach(() => {
    window.sessionStorage.clear();
  });

  it('returns null when no receipt is stored for the table', () => {
    expect(loadReceipt('chez-awa', 4)).toBeNull();
  });

  it('persists and reloads a receipt scoped to (slug, tableNumber)', () => {
    saveReceipt('chez-awa', 4, sampleReceipt);

    expect(loadReceipt('chez-awa', 4)).toEqual(sampleReceipt);
    expect(loadReceipt('chez-awa', 5)).toBeNull();
    expect(loadReceipt('autre-resto', 4)).toBeNull();
  });

  it('clears a stored receipt cleanly', () => {
    saveReceipt('chez-awa', 4, sampleReceipt);
    clearReceipt('chez-awa', 4);
    expect(loadReceipt('chez-awa', 4)).toBeNull();
  });

  it('handles corrupted storage entries gracefully', () => {
    window.sessionStorage.setItem('juna-qresto:receipt:chez-awa:4', '{bad-json');
    expect(loadReceipt('chez-awa', 4)).toBeNull();
  });
});
