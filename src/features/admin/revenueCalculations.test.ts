import { describe, expect, it } from 'vitest';
import type { Order, Payment, RestaurantTable } from '@/types/domain';
import {
  computeDailyRevenueKpis,
  getRevenueChannelLabel,
} from './revenueCalculations';

const SAMPLE_TABLES: RestaurantTable[] = [
  { id: 't1', restaurantId: 'r1', tableNumber: 1, status: 'occupied', activeSessionId: 's1' },
  { id: 't2', restaurantId: 'r1', tableNumber: 2, status: 'bill_requested', activeSessionId: 's2' },
  { id: 't3', restaurantId: 'r1', tableNumber: 3, status: 'paid', activeSessionId: 's3' },
  { id: 't4', restaurantId: 'r1', tableNumber: 4, status: 'free', activeSessionId: null },
];

const SAMPLE_PAYMENTS: Payment[] = [
  {
    id: 'pay-1',
    sessionId: 's3',
    restaurantId: 'r1',
    tableNumber: 3,
    reference: 'JQR-100001',
    channel: 'feexpay',
    operator: 'mtn_momo',
    phoneNumber: '+2290197000001',
    subtotalFcfa: 7000,
    tipFcfa: 700,
    totalFcfa: 7700,
    paidAt: '2026-11-25T12:10:00.000Z',
  },
  {
    id: 'pay-2',
    sessionId: 's-old-1',
    restaurantId: 'r1',
    tableNumber: 5,
    reference: 'JQR-100002',
    channel: 'cash',
    subtotalFcfa: 4500,
    tipFcfa: 0,
    totalFcfa: 4500,
    paidAt: '2026-11-25T12:30:00.000Z',
  },
  {
    id: 'pay-3',
    sessionId: 's-old-2',
    restaurantId: 'r1',
    tableNumber: 6,
    reference: 'JQR-100003',
    channel: 'tpe',
    subtotalFcfa: 8000,
    tipFcfa: 500,
    totalFcfa: 8500,
    paidAt: '2026-11-25T13:05:00.000Z',
  },
];

function makeOrder(
  id: string,
  tableNumber: number,
  status: Order['status'],
  unitPriceFcfa: number,
  quantity = 1,
): Order {
  return {
    id,
    sessionId: `s${tableNumber}`,
    restaurantId: 'r1',
    tableNumber,
    orderNumber: `CMD-${id}`,
    items: [
      {
        dishId: 'd1',
        dishName: 'Plat test',
        unitPriceFcfa,
        quantity,
      },
    ],
    status,
    createdAt: '2026-11-25T12:00:00.000Z',
    updatedAt: '2026-11-25T12:00:00.000Z',
  };
}

describe('computeDailyRevenueKpis', () => {
  it('returns zeroed KPIs when there are no payments and all tables are free', () => {
    const freeTables: RestaurantTable[] = [
      { id: 't1', restaurantId: 'r1', tableNumber: 1, status: 'free', activeSessionId: null },
      { id: 't2', restaurantId: 'r1', tableNumber: 2, status: 'free', activeSessionId: null },
    ];

    const kpis = computeDailyRevenueKpis([], freeTables, new Map());

    expect(kpis).toEqual({
      totalCollectedFcfa: 0,
      totalPaymentsCount: 0,
      feexPayTotalFcfa: 0,
      feexPayCount: 0,
      counterTotalFcfa: 0,
      counterCount: 0,
      occupiedTablesCount: 0,
      totalTablesCount: 2,
      openUnpaidTablesCount: 0,
      remainingToCollectFcfa: 0,
    });
  });

  it('aggregates FeexPay vs Counter totals, counts occupied tables, and sums unpaid open bills excluding cancelled orders and paid tables', () => {
    const ordersByTable = new Map<number, Order[]>([
      [
        1,
        [
          makeOrder('1', 1, 'preparing', 3500, 2), // 7 000 FCFA
          makeOrder('2', 1, 'cancelled', 4000, 1), // excluded
        ],
      ],
      [
        2,
        [
          makeOrder('3', 2, 'completed', 4500, 1), // 4 500 FCFA
        ],
      ],
      [
        3,
        [
          makeOrder('4', 3, 'completed', 7000, 1), // table is already paid -> excluded from remaining
        ],
      ],
    ]);

    const kpis = computeDailyRevenueKpis(SAMPLE_PAYMENTS, SAMPLE_TABLES, ordersByTable);

    expect(kpis).toEqual({
      totalCollectedFcfa: 20700, // 7700 + 4500 + 8500
      totalPaymentsCount: 3,
      feexPayTotalFcfa: 7700,
      feexPayCount: 1,
      counterTotalFcfa: 13000, // 4500 + 8500
      counterCount: 2,
      occupiedTablesCount: 3, // occupied + bill_requested + paid
      totalTablesCount: 4,
      openUnpaidTablesCount: 2, // occupied + bill_requested
      remainingToCollectFcfa: 11500, // 7000 + 4500
    });
  });
});

describe('getRevenueChannelLabel', () => {
  it('formats Mobile Money, Caisse - Espèces, and Caisse - Carte labels clearly', () => {
    expect(getRevenueChannelLabel('feexpay', 'mtn_momo')).toBe(
      'Mobile Money (MTN MoMo)',
    );
    expect(getRevenueChannelLabel('feexpay')).toBe('Mobile Money');
    expect(getRevenueChannelLabel('cash')).toBe('Caisse - Espèces');
    expect(getRevenueChannelLabel('tpe')).toBe('Caisse - Carte');
  });
});
