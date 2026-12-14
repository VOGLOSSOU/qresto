import { Badge, Button, type BadgeVariant, type ButtonVariant } from '@/components/ui';
import type { Order } from '@/types/domain';
import { formatElapsedTime, formatTime } from '@/utils/format';

export type ActiveKitchenStatus = Extract<Order['status'], 'pending' | 'preparing' | 'ready'>;

interface KitchenStatusMeta {
  label: string;
  badgeVariant: BadgeVariant;
  borderAccent: string;
  nextStatus: ActiveKitchenStatus | null;
  actionLabel: string | null;
  actionVariant: ButtonVariant;
}

export const KITCHEN_STATUS_META: Record<ActiveKitchenStatus, KitchenStatusMeta> = {
  pending: {
    label: 'Nouvelle',
    badgeVariant: 'status-pending',
    borderAccent: 'border-t-4 border-t-status-pending',
    nextStatus: 'preparing',
    actionLabel: 'Lancer la préparation',
    actionVariant: 'accent',
  },
  preparing: {
    label: 'En préparation',
    badgeVariant: 'status-preparing',
    borderAccent: 'border-t-4 border-t-status-preparing',
    nextStatus: 'ready',
    actionLabel: 'Commande prête',
    actionVariant: 'primary',
  },
  ready: {
    label: 'Prête',
    badgeVariant: 'status-ready',
    borderAccent: 'border-t-4 border-t-status-ready',
    nextStatus: null,
    actionLabel: null,
    actionVariant: 'primary',
  },
};

export function isActiveKitchenStatus(status: Order['status']): status is ActiveKitchenStatus {
  return status === 'pending' || status === 'preparing' || status === 'ready';
}

interface KitchenOrderCardProps {
  order: Order;
  nowMs: number;
  isNewHighlight?: boolean;
  isUpdating?: boolean;
  onAdvance?: (order: Order, nextStatus: ActiveKitchenStatus) => void;
}

export function KitchenOrderCard({
  order,
  nowMs,
  isNewHighlight = false,
  isUpdating = false,
  onAdvance,
}: KitchenOrderCardProps) {
  const statusMeta = isActiveKitchenStatus(order.status)
    ? KITCHEN_STATUS_META[order.status]
    : KITCHEN_STATUS_META.pending;

  const sentTime = formatTime(order.createdAt);
  const elapsedLabel = formatElapsedTime(order.createdAt, nowMs);

  return (
    <article
      className={[
        'flex flex-col gap-md rounded-lg border border-border bg-surface p-lg shadow-sm transition-shadow duration-200',
        statusMeta.borderAccent,
        isNewHighlight ? 'ring-2 ring-accent shadow-md' : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {/* Top row: Table badge + Order number + Status */}
      <div className="flex flex-wrap items-start justify-between gap-sm">
        <div className="flex flex-wrap items-center gap-sm">
          <span className="inline-flex items-center rounded-md bg-primary px-md py-xs text-title-large font-bold text-text-on-primary">
            Table {order.tableNumber}
          </span>
          <span className="text-title-medium font-bold tabular-nums text-text-primary">
            {order.orderNumber}
          </span>
        </div>

        <Badge variant={statusMeta.badgeVariant}>{statusMeta.label}</Badge>
      </div>

      {/* Arrival time and elapsed duration */}
      <div className="flex flex-wrap items-center justify-between gap-xs border-b border-divider pb-sm text-body-medium text-text-secondary">
        <span>
          Envoyée à{' '}
          <time dateTime={order.createdAt} className="font-semibold tabular-nums text-text-primary">
            {sentTime}
          </time>
        </span>
        <span className="font-semibold text-text-primary">{elapsedLabel}</span>
      </div>

      {/* Items and quantities */}
      <ul role="list" className="flex flex-col gap-sm">
        {order.items.map((item) => (
          <li
            key={`${order.id}-${item.dishId}`}
            className="flex items-baseline gap-md text-title-medium text-text-primary"
          >
            <span className="inline-flex min-w-[40px] shrink-0 justify-center rounded-sm bg-primary-surface px-sm py-[2px] text-title-medium font-bold tabular-nums text-primary">
              {item.quantity}×
            </span>
            <span className="font-semibold leading-snug">{item.dishName}</span>
          </li>
        ))}
      </ul>

      {/* Highlighted customer kitchen note */}
      {order.kitchenNote && (
        <div className="rounded-md border-l-4 border-status-preparing bg-[#FFF8E1] px-md py-sm text-body-medium text-[#5D3A00]">
          <p className="text-label-small font-bold uppercase tracking-wide text-[#8A5A00]">
            Note cuisine
          </p>
          <p className="mt-xs text-body-large font-semibold leading-snug text-text-primary">
            {order.kitchenNote}
          </p>
        </div>
      )}

      {/* Action footer */}
      {onAdvance && statusMeta.actionLabel && statusMeta.nextStatus ? (
        <div className="pt-xs">
          <Button
            variant={statusMeta.actionVariant}
            size="lg"
            fullWidth
            isLoading={isUpdating}
            aria-label={`${statusMeta.actionLabel} pour ${order.orderNumber}, Table ${order.tableNumber}`}
            onClick={() => onAdvance(order, statusMeta.nextStatus!)}
            className="min-h-[54px] text-headline-medium font-bold"
          >
            {statusMeta.actionLabel}
          </Button>
        </div>
      ) : (
        order.status === 'ready' && (
          <div className="rounded-md bg-primary-surface px-md py-sm text-center text-body-medium font-semibold text-primary">
            En attente de service par la salle
          </div>
        )
      )}
    </article>
  );
}
