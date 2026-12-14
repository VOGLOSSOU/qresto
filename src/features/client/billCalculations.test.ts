import { describe, expect, it } from 'vitest';
import type { Order } from '@/types/domain';
import {
  calculateBillSubtotalFcfa,
  calculateBillTotalFcfa,
  calculateTipFcfa,
  getOrderStatusMeta,
  getPaymentChannelLabel,
  parseCustomTipFcfa,
} from './billCalculations';

function makeOrder(overrides: Partial<Order> = {}): Order {
  return {
    id: 'order-1',
    sessionId: 'session-1',
    restaurantId: 'rest-1',
    tableNumber: 4,
    orderNumber: 'CMD-001',
    items: [
      {
        dishId: 'dish-1',
        dishName: 'Riz au gras & Poulet braisé',
        unitPriceFcfa: 3500,
        quantity: 2,
      },
    ],
    status: 'pending',
    createdAt: '2026-11-25T12:00:00.000Z',
    updatedAt: '2026-11-25T12:00:00.000Z',
    ...overrides,
  };
}

describe('billCalculations', () => {
  describe('calculateBillSubtotalFcfa', () => {
    it('sums active rounds and excludes cancelled orders', () => {
      const orders: Order[] = [
        makeOrder({
          id: 'o-1',
          status: 'completed',
          items: [{ dishId: 'd-1', dishName: 'Riz', unitPriceFcfa: 3500, quantity: 1 }],
        }),
        makeOrder({
          id: 'o-2',
          status: 'preparing',
          items: [{ dishId: 'd-2', dishName: 'Bissap', unitPriceFcfa: 1000, quantity: 2 }],
        }),
        makeOrder({
          id: 'o-3',
          status: 'cancelled',
          items: [{ dishId: 'd-3', dishName: 'Poisson braisé', unitPriceFcfa: 5000, quantity: 1 }],
        }),
      ];

      expect(calculateBillSubtotalFcfa(orders)).toBe(5500);
    });

    it('returns 0 when all orders are cancelled or empty', () => {
      expect(calculateBillSubtotalFcfa([])).toBe(0);
      expect(calculateBillSubtotalFcfa([makeOrder({ status: 'cancelled' })])).toBe(0);
    });
  });

  describe('calculateTipFcfa & calculateBillTotalFcfa', () => {
    it('computes 0 for none, 5%, 10%, and custom FCFA amounts', () => {
      expect(calculateTipFcfa(7000, { mode: 'none', customAmountFcfa: 0 })).toBe(0);
      expect(calculateTipFcfa(7000, { mode: 'percent_5', customAmountFcfa: 0 })).toBe(350);
      expect(calculateTipFcfa(7000, { mode: 'percent_10', customAmountFcfa: 0 })).toBe(700);
      expect(calculateTipFcfa(7000, { mode: 'custom', customAmountFcfa: 1250 })).toBe(1250);
    });

    it('rounds fractional percentage tips and clamps negative custom tips to 0', () => {
      expect(calculateTipFcfa(333, { mode: 'percent_5', customAmountFcfa: 0 })).toBe(17);
      expect(calculateTipFcfa(5000, { mode: 'custom', customAmountFcfa: -500 })).toBe(0);
      expect(calculateBillTotalFcfa(5500, 550)).toBe(6050);
    });
  });

  describe('parseCustomTipFcfa', () => {
    it('parses integer FCFA values ignoring spaces and rejects invalid input as 0', () => {
      expect(parseCustomTipFcfa('1 500')).toBe(1500);
      expect(parseCustomTipFcfa('500')).toBe(500);
      expect(parseCustomTipFcfa('')).toBe(0);
      expect(parseCustomTipFcfa('-200')).toBe(0);
      expect(parseCustomTipFcfa('abc')).toBe(0);
    });
  });

  describe('domain label helpers', () => {
    it('maps every OrderStatus to its canonical Juna label and badge variant', () => {
      expect(getOrderStatusMeta('pending')).toEqual({
        label: 'Nouvelle',
        variant: 'status-pending',
      });
      expect(getOrderStatusMeta('preparing')).toEqual({
        label: 'En préparation',
        variant: 'status-preparing',
      });
      expect(getOrderStatusMeta('ready')).toEqual({
        label: 'Prête',
        variant: 'status-ready',
      });
      expect(getOrderStatusMeta('completed')).toEqual({
        label: 'Servie',
        variant: 'status-completed',
      });
      expect(getOrderStatusMeta('cancelled')).toEqual({
        label: 'Annulée',
        variant: 'status-cancelled',
      });
    });

    it('formats payment channel labels for FeexPay operators and counter methods', () => {
      expect(getPaymentChannelLabel('feexpay', 'mtn_momo')).toBe(
        'Mobile Money (MTN MoMo)',
      );
      expect(getPaymentChannelLabel('feexpay', 'moov_money')).toBe(
        'Mobile Money (Moov Money)',
      );
      expect(getPaymentChannelLabel('feexpay', 'celtiis_cash')).toBe(
        'Mobile Money (Celtiis Cash)',
      );
      expect(getPaymentChannelLabel('feexpay')).toBe('Mobile Money');
      expect(getPaymentChannelLabel('cash')).toBe('Caisse (Espèces)');
      expect(getPaymentChannelLabel('tpe')).toBe('Caisse (Carte)');
    });
  });
});
