import { describe, expect, it } from 'vitest';
import type { Order } from '@/types/domain';
import {
  canCancelOrder,
  canMarkTablePaidAtCounter,
  canReleaseTable,
  canServeOrder,
  canTransitionOrderStatus,
  canTransitionTableStatus,
  getTableStatusMeta,
  isPriorityTable,
  summarizeTableOrders,
} from './stateMachine';

function makeOrder(overrides: Partial<Order> = {}): Order {
  return {
    id: 'order-1',
    sessionId: 'session-1',
    restaurantId: 'resto-chez-awa',
    tableNumber: 1,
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

describe('Order & Table state machine', () => {
  describe('canTransitionOrderStatus', () => {
    it('allows nominal kitchen and room progression', () => {
      expect(canTransitionOrderStatus('pending', 'preparing')).toBe(true);
      expect(canTransitionOrderStatus('preparing', 'ready')).toBe(true);
      expect(canTransitionOrderStatus('ready', 'completed')).toBe(true);
    });

    it('allows cancellation from pending, preparing, or ready', () => {
      expect(canTransitionOrderStatus('pending', 'cancelled')).toBe(true);
      expect(canTransitionOrderStatus('preparing', 'cancelled')).toBe(true);
      expect(canTransitionOrderStatus('ready', 'cancelled')).toBe(true);
    });

    it('forbids backward, skipped, or post-final transitions', () => {
      expect(canTransitionOrderStatus('pending', 'completed')).toBe(false);
      expect(canTransitionOrderStatus('preparing', 'pending')).toBe(false);
      expect(canTransitionOrderStatus('ready', 'preparing')).toBe(false);
      expect(canTransitionOrderStatus('completed', 'cancelled')).toBe(false);
      expect(canTransitionOrderStatus('completed', 'ready')).toBe(false);
      expect(canTransitionOrderStatus('cancelled', 'pending')).toBe(false);
      expect(canTransitionOrderStatus('cancelled', 'completed')).toBe(false);
    });
  });

  describe('canTransitionTableStatus', () => {
    it('allows valid TableSession lifecycle transitions', () => {
      expect(canTransitionTableStatus('free', 'occupied')).toBe(true);
      expect(canTransitionTableStatus('occupied', 'bill_requested')).toBe(true);
      expect(canTransitionTableStatus('bill_requested', 'occupied')).toBe(true);
      expect(canTransitionTableStatus('occupied', 'paid')).toBe(true);
      expect(canTransitionTableStatus('bill_requested', 'paid')).toBe(true);
      expect(canTransitionTableStatus('paid', 'free')).toBe(true);
    });

    it('forbids invalid TableSession lifecycle transitions', () => {
      expect(canTransitionTableStatus('free', 'bill_requested')).toBe(false);
      expect(canTransitionTableStatus('free', 'paid')).toBe(false);
      expect(canTransitionTableStatus('occupied', 'free')).toBe(false);
      expect(canTransitionTableStatus('bill_requested', 'free')).toBe(false);
      expect(canTransitionTableStatus('paid', 'occupied')).toBe(false);
      expect(canTransitionTableStatus('paid', 'bill_requested')).toBe(false);
    });
  });

  describe('canServeOrder', () => {
    it('returns true only when order status is ready', () => {
      expect(canServeOrder('ready')).toBe(true);
      expect(canServeOrder('pending')).toBe(false);
      expect(canServeOrder('preparing')).toBe(false);
      expect(canServeOrder('completed')).toBe(false);
      expect(canServeOrder('cancelled')).toBe(false);
    });
  });

  describe('canCancelOrder', () => {
    it('allows cancelling pending, preparing, or ready orders on unpaid tables', () => {
      expect(canCancelOrder('pending', 'occupied')).toBe(true);
      expect(canCancelOrder('preparing', 'occupied')).toBe(true);
      expect(canCancelOrder('ready', 'bill_requested')).toBe(true);
    });

    it('forbids cancelling completed, already cancelled, or any order on a paid table', () => {
      expect(canCancelOrder('completed', 'occupied')).toBe(false);
      expect(canCancelOrder('cancelled', 'occupied')).toBe(false);
      expect(canCancelOrder('pending', 'paid')).toBe(false);
      expect(canCancelOrder('preparing', 'paid')).toBe(false);
      expect(canCancelOrder('ready', 'paid')).toBe(false);
      expect(canCancelOrder('pending', 'free')).toBe(false);
    });
  });

  describe('canMarkTablePaidAtCounter', () => {
    it('allows counter payment for occupied or bill_requested tables with at least one non-cancelled order', () => {
      const activeOrder = makeOrder({ status: 'completed' });
      expect(canMarkTablePaidAtCounter('occupied', [activeOrder])).toBe(true);
      expect(canMarkTablePaidAtCounter('bill_requested', [activeOrder])).toBe(true);
    });

    it('forbids counter payment for free or paid tables, or when all orders are cancelled', () => {
      const activeOrder = makeOrder({ status: 'ready' });
      const cancelledOrder = makeOrder({ id: 'order-2', status: 'cancelled' });

      expect(canMarkTablePaidAtCounter('free', [activeOrder])).toBe(false);
      expect(canMarkTablePaidAtCounter('paid', [activeOrder])).toBe(false);
      expect(canMarkTablePaidAtCounter('occupied', [])).toBe(false);
      expect(canMarkTablePaidAtCounter('occupied', [cancelledOrder])).toBe(false);
      expect(canMarkTablePaidAtCounter('bill_requested', [cancelledOrder])).toBe(false);
    });
  });

  describe('canReleaseTable', () => {
    it('allows releasing only paid tables', () => {
      expect(canReleaseTable('paid')).toBe(true);
      expect(canReleaseTable('free')).toBe(false);
      expect(canReleaseTable('occupied')).toBe(false);
      expect(canReleaseTable('bill_requested')).toBe(false);
    });
  });

  describe('getTableStatusMeta & isPriorityTable', () => {
    it('returns canonical glossary labels for every table status', () => {
      expect(getTableStatusMeta('free').label).toBe('Libre');
      expect(getTableStatusMeta('occupied').label).toBe('En cours');
      expect(getTableStatusMeta('bill_requested').label).toBe('Addition demandée');
      expect(getTableStatusMeta('paid').label).toBe('Payée');
    });

    it('marks bill_requested tables and tables with ready orders as priority', () => {
      expect(isPriorityTable('bill_requested', 0)).toBe(true);
      expect(isPriorityTable('occupied', 1)).toBe(true);
      expect(isPriorityTable('occupied', 0)).toBe(false);
      expect(isPriorityTable('free', 0)).toBe(false);
      expect(isPriorityTable('paid', 0)).toBe(false);
    });
  });

  describe('summarizeTableOrders', () => {
    it('excludes cancelled orders from total and counts ready orders accurately', () => {
      const orders: Order[] = [
        makeOrder({
          id: 'o1',
          status: 'ready',
          items: [{ dishId: 'd1', dishName: 'Plat A', unitPriceFcfa: 3500, quantity: 2 }],
        }),
        makeOrder({
          id: 'o2',
          status: 'completed',
          items: [{ dishId: 'd2', dishName: 'Bissap', unitPriceFcfa: 1000, quantity: 1 }],
        }),
        makeOrder({
          id: 'o3',
          status: 'cancelled',
          items: [{ dishId: 'd3', dishName: 'Erreur', unitPriceFcfa: 4500, quantity: 1 }],
        }),
      ];

      expect(summarizeTableOrders(orders)).toEqual({
        billableTotalFcfa: 8000,
        readyCount: 1,
        activeOrderCount: 2,
        totalOrderCount: 3,
        hasBillableOrders: true,
      });
    });
  });
});
