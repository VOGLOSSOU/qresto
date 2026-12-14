import {
  calculateBillSubtotalFcfa,
  getMobileMoneyOperatorLabel,
} from '@/features/client/billCalculations';
import type {
  MobileMoneyOperator,
  Order,
  Payment,
  PaymentChannel,
  RestaurantTable,
} from '@/types/domain';

export interface DailyRevenueKpis {
  totalCollectedFcfa: number;
  totalPaymentsCount: number;
  feexPayTotalFcfa: number;
  feexPayCount: number;
  counterTotalFcfa: number;
  counterCount: number;
  occupiedTablesCount: number;
  totalTablesCount: number;
  openUnpaidTablesCount: number;
  remainingToCollectFcfa: number;
}

export function isOpenUnpaidTable(table: RestaurantTable): boolean {
  return table.status === 'occupied' || table.status === 'bill_requested';
}

export function computeDailyRevenueKpis(
  payments: readonly Payment[],
  tables: readonly RestaurantTable[],
  ordersByTable: ReadonlyMap<number, readonly Order[]>,
): DailyRevenueKpis {
  let totalCollectedFcfa = 0;
  let feexPayTotalFcfa = 0;
  let feexPayCount = 0;
  let counterTotalFcfa = 0;
  let counterCount = 0;

  for (const payment of payments) {
    totalCollectedFcfa += payment.totalFcfa;
    if (payment.channel === 'feexpay') {
      feexPayTotalFcfa += payment.totalFcfa;
      feexPayCount += 1;
    } else {
      counterTotalFcfa += payment.totalFcfa;
      counterCount += 1;
    }
  }

  let occupiedTablesCount = 0;
  let openUnpaidTablesCount = 0;
  let remainingToCollectFcfa = 0;

  for (const table of tables) {
    if (table.status !== 'free') {
      occupiedTablesCount += 1;
    }
    if (isOpenUnpaidTable(table)) {
      openUnpaidTablesCount += 1;
      const tableOrders = ordersByTable.get(table.tableNumber);
      if (tableOrders && tableOrders.length > 0) {
        remainingToCollectFcfa += calculateBillSubtotalFcfa([...tableOrders]);
      }
    }
  }

  return {
    totalCollectedFcfa,
    totalPaymentsCount: payments.length,
    feexPayTotalFcfa,
    feexPayCount,
    counterTotalFcfa,
    counterCount,
    occupiedTablesCount,
    totalTablesCount: tables.length,
    openUnpaidTablesCount,
    remainingToCollectFcfa,
  };
}

export function getRevenueChannelLabel(
  channel: PaymentChannel,
  operator?: MobileMoneyOperator,
): string {
  if (channel === 'feexpay') {
    if (operator) {
      return `Mobile Money (${getMobileMoneyOperatorLabel(operator)})`;
    }
    return 'Mobile Money';
  }
  if (channel === 'cash') {
    return 'Caisse - Espèces';
  }
  return 'Caisse - Carte';
}
