import type { BadgeVariant } from '@/components/ui';
import type { Order, OrderStatus, TableStatus } from '@/types/domain';

const ALLOWED_ORDER_TRANSITIONS: Record<OrderStatus, ReadonlyArray<OrderStatus>> = {
  pending: ['preparing', 'cancelled'],
  preparing: ['ready', 'cancelled'],
  ready: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
};

const ALLOWED_TABLE_TRANSITIONS: Record<TableStatus, ReadonlyArray<TableStatus>> = {
  free: ['occupied'],
  occupied: ['bill_requested', 'paid'],
  bill_requested: ['occupied', 'paid'],
  paid: ['free'],
};

export function canTransitionOrderStatus(from: OrderStatus, to: OrderStatus): boolean {
  return ALLOWED_ORDER_TRANSITIONS[from].includes(to);
}

export function canTransitionTableStatus(from: TableStatus, to: TableStatus): boolean {
  return ALLOWED_TABLE_TRANSITIONS[from].includes(to);
}

export function canServeOrder(status: OrderStatus): boolean {
  return status === 'ready';
}

export function canCancelOrder(orderStatus: OrderStatus, tableStatus: TableStatus): boolean {
  if (tableStatus !== 'occupied' && tableStatus !== 'bill_requested') {
    return false;
  }
  return orderStatus === 'pending' || orderStatus === 'preparing' || orderStatus === 'ready';
}

export function canMarkTablePaidAtCounter(
  tableStatus: TableStatus,
  orders: ReadonlyArray<Order>,
): boolean {
  if (tableStatus !== 'occupied' && tableStatus !== 'bill_requested') {
    return false;
  }
  return orders.some((order) => order.status !== 'cancelled');
}

export function canReleaseTable(tableStatus: TableStatus): boolean {
  return tableStatus === 'paid';
}

export function getTableStatusMeta(status: TableStatus): {
  label: string;
  variant: BadgeVariant;
} {
  switch (status) {
    case 'free':
      return { label: 'Libre', variant: 'neutral' };
    case 'occupied':
      return { label: 'En cours', variant: 'info' };
    case 'bill_requested':
      return { label: 'Addition demandée', variant: 'warning' };
    case 'paid':
      return { label: 'Payée', variant: 'success' };
  }
}

export function isPriorityTable(tableStatus: TableStatus, readyCount: number): boolean {
  return tableStatus === 'bill_requested' || readyCount > 0;
}

export interface TableOrdersSummary {
  billableTotalFcfa: number;
  readyCount: number;
  activeOrderCount: number;
  totalOrderCount: number;
  hasBillableOrders: boolean;
}

export function summarizeTableOrders(orders: ReadonlyArray<Order>): TableOrdersSummary {
  let billableTotalFcfa = 0;
  let readyCount = 0;
  let activeOrderCount = 0;

  for (const order of orders) {
    if (order.status === 'cancelled') continue;
    activeOrderCount += 1;
    if (order.status === 'ready') {
      readyCount += 1;
    }
    for (const item of order.items) {
      billableTotalFcfa += item.unitPriceFcfa * item.quantity;
    }
  }

  return {
    billableTotalFcfa,
    readyCount,
    activeOrderCount,
    totalOrderCount: orders.length,
    hasBillableOrders: activeOrderCount > 0,
  };
}
