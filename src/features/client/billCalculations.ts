import type { BadgeVariant } from '@/components/ui';
import type { MobileMoneyOperator, Order, OrderStatus, PaymentChannel } from '@/types/domain';

export type TipMode = 'none' | 'percent_5' | 'percent_10' | 'custom';

export interface TipSelection {
  mode: TipMode;
  customAmountFcfa: number;
}

export const INITIAL_TIP_SELECTION: TipSelection = {
  mode: 'none',
  customAmountFcfa: 0,
};

export function calculateOrderTotalFcfa(order: Order): number {
  return order.items.reduce((sum, item) => sum + item.unitPriceFcfa * item.quantity, 0);
}

export function calculateBillSubtotalFcfa(orders: Order[]): number {
  return orders
    .filter((order) => order.status !== 'cancelled')
    .reduce((sum, order) => sum + calculateOrderTotalFcfa(order), 0);
}

export function calculateTipFcfa(subtotalFcfa: number, selection: TipSelection): number {
  const safeSubtotal = Math.max(0, subtotalFcfa);
  switch (selection.mode) {
    case 'none':
      return 0;
    case 'percent_5':
      return Math.round(safeSubtotal * 0.05);
    case 'percent_10':
      return Math.round(safeSubtotal * 0.1);
    case 'custom':
      return Number.isFinite(selection.customAmountFcfa)
        ? Math.max(0, Math.round(selection.customAmountFcfa))
        : 0;
  }
}

export function calculateBillTotalFcfa(subtotalFcfa: number, tipFcfa: number): number {
  return Math.max(0, Math.round(subtotalFcfa)) + Math.max(0, Math.round(tipFcfa));
}

export function parseCustomTipFcfa(rawInput: string): number {
  const cleaned = rawInput.replace(/\s+/g, '');
  if (!/^\d+$/.test(cleaned)) {
    return 0;
  }
  const value = Number.parseInt(cleaned, 10);
  return Number.isSafeInteger(value) && value >= 0 ? value : 0;
}

export function getOrderStatusMeta(status: OrderStatus): {
  label: string;
  variant: BadgeVariant;
} {
  switch (status) {
    case 'pending':
      return { label: 'Nouvelle', variant: 'status-pending' };
    case 'preparing':
      return { label: 'En préparation', variant: 'status-preparing' };
    case 'ready':
      return { label: 'Prête', variant: 'status-ready' };
    case 'completed':
      return { label: 'Servie', variant: 'status-completed' };
    case 'cancelled':
      return { label: 'Annulée', variant: 'status-cancelled' };
  }
}

export const MOBILE_MONEY_OPERATORS: ReadonlyArray<{
  id: MobileMoneyOperator;
  label: string;
  helper: string;
}> = [
  { id: 'mtn_momo', label: 'MTN MoMo', helper: 'Bénin (+229)' },
  { id: 'moov_money', label: 'Moov Money', helper: 'Bénin (+229)' },
  { id: 'celtiis_cash', label: 'Celtiis Cash', helper: 'Bénin (+229)' },
];

export function getMobileMoneyOperatorLabel(operator: MobileMoneyOperator): string {
  return (
    MOBILE_MONEY_OPERATORS.find((item) => item.id === operator)?.label ?? 'Mobile Money'
  );
}

export function getPaymentChannelLabel(
  channel: PaymentChannel,
  operator?: MobileMoneyOperator,
): string {
  if (channel === 'feexpay') {
    if (operator) {
      return `Mobile Money (FeexPay - ${getMobileMoneyOperatorLabel(operator)})`;
    }
    return 'Mobile Money (FeexPay)';
  }
  if (channel === 'cash') {
    return 'Caisse (Espèces)';
  }
  return 'Caisse (TPE)';
}
