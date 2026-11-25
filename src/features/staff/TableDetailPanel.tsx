import { Badge, Button, EmptyState, Modal } from '@/components/ui';
import {
  canCancelOrder,
  canMarkTablePaidAtCounter,
  canReleaseTable,
  canServeOrder,
  getTableStatusMeta,
  type TableOrdersSummary,
} from '@/domain/stateMachine';
import {
  calculateOrderTotalFcfa,
  getOrderStatusMeta,
} from '@/features/client/billCalculations';
import type { Order, RestaurantTable } from '@/types/domain';
import { formatFcfa, formatTime } from '@/utils/format';

export interface TableDetailPanelProps {
  table: RestaurantTable | null;
  orders: Order[];
  summary: TableOrdersSummary;
  servingOrderIds: ReadonlySet<string>;
  onClose: () => void;
  onServeOrder: (order: Order) => void;
  onRequestCancelOrder: (order: Order) => void;
  onRequestCounterCheckout: (table: RestaurantTable) => void;
  onRequestReleaseTable: (table: RestaurantTable) => void;
}

export function TableDetailPanel({
  table,
  orders,
  summary,
  servingOrderIds,
  onClose,
  onServeOrder,
  onRequestCancelOrder,
  onRequestCounterCheckout,
  onRequestReleaseTable,
}: TableDetailPanelProps) {
  if (!table) return null;

  const tableStatusMeta = getTableStatusMeta(table.status);
  const canPayAtCounter = canMarkTablePaidAtCounter(table.status, orders);
  const canRelease = canReleaseTable(table.status);

  const footer =
    canPayAtCounter || canRelease ? (
      <div className="flex flex-wrap items-center justify-end gap-sm">
        {canPayAtCounter && (
          <Button
            type="button"
            variant="primary"
            size="md"
            onClick={() => onRequestCounterCheckout(table)}
          >
            Marquer payée (caisse)
          </Button>
        )}
        {canRelease && (
          <Button
            type="button"
            variant="primary"
            size="md"
            onClick={() => onRequestReleaseTable(table)}
          >
            Libérer la table
          </Button>
        )}
      </div>
    ) : undefined;

  return (
    <Modal
      isOpen
      onClose={onClose}
      title={`Table ${table.tableNumber}`}
      maxWidthClassName="sm:max-w-2xl"
      footer={footer}
    >
      <div className="space-y-lg">
        <div className="flex flex-wrap items-center justify-between gap-md rounded-lg border border-divider bg-surface-grey/60 p-md">
          <div className="flex flex-wrap items-center gap-sm">
            <Badge variant={tableStatusMeta.variant}>{tableStatusMeta.label}</Badge>
            {summary.readyCount > 0 && (
              <Badge variant="status-ready">
                {summary.readyCount === 1
                  ? '1 tournée prête'
                  : `${summary.readyCount} tournées prêtes`}
              </Badge>
            )}
          </div>

          <div className="text-right">
            <span className="block text-body-small text-text-secondary">Total cumulé</span>
            <span
              data-testid="table-detail-total"
              className="text-headline-medium font-bold text-accent"
            >
              {formatFcfa(summary.billableTotalFcfa)}
            </span>
          </div>
        </div>

        {orders.length === 0 ? (
          <EmptyState
            title="Aucune tournée ouverte"
            description="Cette table n'a aucune commande en cours pour cette session."
          />
        ) : (
          <section aria-labelledby="table-detail-orders-heading" className="space-y-md">
            <h3
              id="table-detail-orders-heading"
              className="text-title-medium font-semibold text-text-primary"
            >
              Historique des tournées ({orders.length})
            </h3>

            <ul className="space-y-md">
              {orders.map((order) => {
                const orderStatusMeta = getOrderStatusMeta(order.status);
                const isCancelled = order.status === 'cancelled';
                const orderTotal = calculateOrderTotalFcfa(order);
                const servable = canServeOrder(order.status);
                const cancellable = canCancelOrder(order.status, table.status);
                const isServing = servingOrderIds.has(order.id);

                return (
                  <li
                    key={order.id}
                    className={[
                      'rounded-lg border border-divider bg-surface p-md shadow-sm',
                      isCancelled ? 'opacity-75' : '',
                    ].join(' ')}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-sm border-b border-divider pb-sm">
                      <div className="flex items-center gap-sm">
                        <span className="text-title-medium font-semibold text-text-primary">
                          {order.orderNumber}
                        </span>
                        <span className="text-body-small text-text-secondary">
                          {formatTime(order.createdAt)}
                        </span>
                      </div>
                      <Badge variant={orderStatusMeta.variant}>
                        {orderStatusMeta.label}
                      </Badge>
                    </div>

                    <ul className="mt-sm space-y-xs">
                      {order.items.map((item, idx) => (
                        <li
                          key={`${order.id}-${item.dishId}-${idx}`}
                          className={[
                            'flex items-baseline justify-between gap-md text-body-medium',
                            isCancelled
                              ? 'line-through text-text-secondary'
                              : 'text-text-primary',
                          ].join(' ')}
                        >
                          <span className="min-w-0 break-words">
                            {item.quantity} × {item.dishName}
                          </span>
                          <span className="shrink-0 font-medium">
                            {formatFcfa(item.unitPriceFcfa * item.quantity)}
                          </span>
                        </li>
                      ))}
                    </ul>

                    {order.kitchenNote && (
                      <p className="mt-sm rounded-md bg-surface-grey px-md py-xs text-body-small text-text-secondary">
                        Note cuisine : {order.kitchenNote}
                      </p>
                    )}

                    {isCancelled && order.cancellationReason && (
                      <p className="mt-sm text-body-small text-error">
                        Motif d&apos;annulation : {order.cancellationReason}
                      </p>
                    )}

                    <div className="mt-md flex flex-wrap items-center justify-between gap-sm border-t border-divider pt-sm">
                      <div className="text-body-small">
                        <span className="text-text-secondary">
                          {isCancelled ? 'Exclue de la note' : 'Sous-total'} :{' '}
                        </span>
                        <span
                          className={[
                            'font-semibold',
                            isCancelled
                              ? 'line-through text-text-secondary'
                              : 'text-text-primary',
                          ].join(' ')}
                        >
                          {formatFcfa(orderTotal)}
                        </span>
                      </div>

                      {(servable || cancellable) && (
                        <div className="flex flex-wrap items-center gap-sm">
                          {servable && (
                            <Button
                              type="button"
                              variant="primary"
                              size="sm"
                              isLoading={isServing}
                              onClick={() => onServeOrder(order)}
                            >
                              Marquer servie
                            </Button>
                          )}
                          {cancellable && (
                            <Button
                              type="button"
                              variant="danger"
                              size="sm"
                              disabled={isServing}
                              onClick={() => onRequestCancelOrder(order)}
                            >
                              Annuler / Refuser
                            </Button>
                          )}
                        </div>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </div>
    </Modal>
  );
}
