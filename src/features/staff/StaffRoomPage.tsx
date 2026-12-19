import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StaffShell } from '@/components/layout/StaffShell';
import {
  Button,
  EmptyState,
  Skeleton,
  useNetworkStatus,
  useRegisterRetry,
  useToast,
} from '@/components/ui';
import { appConfig } from '@/config/env';
import { useAuth } from '@/features/auth/AuthContext';
import {
  isPriorityTable,
  summarizeTableOrders,
  type TableOrdersSummary,
} from '@/domain/stateMachine';
import { services } from '@/services';
import type { CashPaymentMethod, Order, RestaurantTable, TableStatus } from '@/types/domain';
import { CancelOrderModal } from './CancelOrderModal';
import { CounterCheckoutModal } from './CounterCheckoutModal';
import { ReleaseTableModal } from './ReleaseTableModal';
import { TableCard } from './TableCard';
import { TableDetailPanel } from './TableDetailPanel';

type RoomFilter = 'all' | 'priority' | TableStatus;

interface TableWithOrders {
  table: RestaurantTable;
  orders: Order[];
  summary: TableOrdersSummary;
  priority: boolean;
}

const EMPTY_TABLE_SUMMARY: TableOrdersSummary = summarizeTableOrders([]);

const FILTER_OPTIONS: ReadonlyArray<{ id: RoomFilter; label: string }> = [
  { id: 'all', label: 'Toutes' },
  { id: 'priority', label: 'Prioritaires' },
  { id: 'bill_requested', label: 'Addition demandée' },
  { id: 'occupied', label: 'En cours' },
  { id: 'paid', label: 'Payée' },
  { id: 'free', label: 'Libre' },
];

export function StaffRoomPage() {
  const { session } = useAuth();
  const restaurantSlug = session?.restaurantSlug ?? appConfig.defaultRestaurantSlug;
  const { showToast } = useToast();
  const { reportServiceError, clearServiceError } = useNetworkStatus();

  const [rows, setRows] = useState<TableWithOrders[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState<RoomFilter>('all');
  const [selectedTableNumber, setSelectedTableNumber] = useState<number | null>(null);
  const [servingOrderIds, setServingOrderIds] = useState<Set<string>>(() => new Set());
  const [orderToCancel, setOrderToCancel] = useState<Order | null>(null);
  const [isCancellingOrder, setIsCancellingOrder] = useState(false);
  const [tableToCheckout, setTableToCheckout] = useState<RestaurantTable | null>(null);
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [tableToRelease, setTableToRelease] = useState<RestaurantTable | null>(null);
  const [isReleasingTable, setIsReleasingTable] = useState(false);

  const isMountedRef = useRef(true);
  const requestSeqRef = useRef(0);

  const loadRoomData = useCallback(async () => {
    const seq = ++requestSeqRef.current;
    try {
      // Un seul appel pour toutes les tables, jamais un par table occupée :
      // avec une dizaine de tables, rafraîchir à chaque événement temps réel
      // épuisait vite la limite de requêtes partagée par tous les appareils
      // du restaurant.
      const [tables, openOrders] = await Promise.all([
        services.table.getTables(restaurantSlug),
        services.order.getOrdersForOpenSessions(restaurantSlug),
      ]);
      if (!isMountedRef.current || seq !== requestSeqRef.current) return;

      const ordersBySession = new Map<string, Order[]>();
      for (const order of openOrders) {
        const existing = ordersBySession.get(order.sessionId);
        if (existing) {
          existing.push(order);
        } else {
          ordersBySession.set(order.sessionId, [order]);
        }
      }

      const combined: TableWithOrders[] = tables.map((table) => {
        const orders = table.activeSessionId ? ordersBySession.get(table.activeSessionId) ?? [] : [];
        const summary = summarizeTableOrders(orders);
        return {
          table,
          orders,
          summary,
          priority: isPriorityTable(table.status, summary.readyCount),
        };
      });

      setRows(combined);
      setLoadError(null);
      clearServiceError();
    } catch (err) {
      if (!isMountedRef.current || seq !== requestSeqRef.current) return;
      const message =
        err instanceof Error
          ? err.message
          : 'Impossible de charger le plan des tables.';
      setLoadError(message);
      reportServiceError(message, loadRoomData);
    } finally {
      if (isMountedRef.current && seq === requestSeqRef.current) {
        setIsLoading(false);
      }
    }
  }, [clearServiceError, reportServiceError, restaurantSlug]);

  useRegisterRetry(loadRoomData);

  useEffect(() => {
    isMountedRef.current = true;
    void loadRoomData();
    return () => {
      isMountedRef.current = false;
    };
  }, [loadRoomData]);

  useEffect(() => {
    const unsubscribe = services.realtime.subscribe((event) => {
      if (event.restaurantSlug !== restaurantSlug) return;
      if (
        event.type === 'table.updated' ||
        event.type === 'order.created' ||
        event.type === 'order.updated' ||
        event.type === 'payment.completed' ||
        event.type === 'connection.resynced'
      ) {
        void loadRoomData();
      }
    });
    return unsubscribe;
  }, [restaurantSlug, loadRoomData]);

  const filterCounts = useMemo(() => {
    const counts: Record<RoomFilter, number> = {
      all: rows.length,
      priority: 0,
      free: 0,
      occupied: 0,
      bill_requested: 0,
      paid: 0,
    };
    for (const row of rows) {
      counts[row.table.status] += 1;
      if (row.priority) counts.priority += 1;
    }
    return counts;
  }, [rows]);

  const filteredRows = useMemo(() => {
    if (activeFilter === 'all') return rows;
    if (activeFilter === 'priority') return rows.filter((row) => row.priority);
    return rows.filter((row) => row.table.status === activeFilter);
  }, [rows, activeFilter]);

  const selectedRow = useMemo(
    () =>
      selectedTableNumber === null
        ? null
        : rows.find((row) => row.table.tableNumber === selectedTableNumber) ?? null,
    [rows, selectedTableNumber],
  );

  const handleServeOrder = useCallback(
    async (order: Order) => {
      setServingOrderIds((prev) => {
        const next = new Set(prev);
        next.add(order.id);
        return next;
      });

      try {
        await services.order.updateOrderStatus(restaurantSlug, order.id, 'completed');
        if (!isMountedRef.current) return;
        showToast(`${order.orderNumber} marquée servie.`, 'success');
        await loadRoomData();
      } catch (err) {
        if (!isMountedRef.current) return;
        const message =
          err instanceof Error
            ? err.message
            : 'Impossible de marquer la tournée comme servie.';
        showToast(message, 'error');
        reportServiceError(message, () => handleServeOrder(order));
      } finally {
        if (isMountedRef.current) {
          setServingOrderIds((prev) => {
            const next = new Set(prev);
            next.delete(order.id);
            return next;
          });
        }
      }
    },
    [restaurantSlug, reportServiceError, showToast, loadRoomData],
  );

  const handleConfirmCancelOrder = useCallback(
    async (order: Order, reason?: string) => {
      setIsCancellingOrder(true);
      try {
        await services.order.cancelOrder(restaurantSlug, order.id, reason);
        if (!isMountedRef.current) return;
        setOrderToCancel(null);
        showToast(`${order.orderNumber} annulée et déduite de la note.`, 'success');
        await loadRoomData();
      } catch (err) {
        if (!isMountedRef.current) return;
        showToast(
          err instanceof Error
            ? err.message
            : "Impossible d'annuler cette tournée.",
          'error',
        );
      } finally {
        if (isMountedRef.current) {
          setIsCancellingOrder(false);
        }
      }
    },
    [restaurantSlug, showToast, loadRoomData],
  );

  const handleConfirmCounterCheckout = useCallback(
    async (tableNumber: number, method: CashPaymentMethod) => {
      setIsCheckingOut(true);
      try {
        await services.payment.markPaidAtCounter(restaurantSlug, tableNumber, { method });
        if (!isMountedRef.current) return;
        setTableToCheckout(null);
        const methodLabel = method === 'cash' ? 'Espèces' : 'Carte';
        showToast(
          `Table ${tableNumber} encaissée (${methodLabel}). Reçu envoyé au client.`,
          'success',
        );
        await loadRoomData();
      } catch (err) {
        if (!isMountedRef.current) return;
        showToast(
          err instanceof Error
            ? err.message
            : "Impossible d'enregistrer l'encaissement.",
          'error',
        );
      } finally {
        if (isMountedRef.current) {
          setIsCheckingOut(false);
        }
      }
    },
    [restaurantSlug, showToast, loadRoomData],
  );

  const handleConfirmReleaseTable = useCallback(
    async (tableNumber: number) => {
      setIsReleasingTable(true);
      try {
        await services.table.releaseTable(restaurantSlug, tableNumber);
        if (!isMountedRef.current) return;
        setTableToRelease(null);
        setSelectedTableNumber(null);
        showToast(`Table ${tableNumber} libérée et prête pour de nouveaux clients.`, 'success');
        await loadRoomData();
      } catch (err) {
        if (!isMountedRef.current) return;
        const message =
          err instanceof Error ? err.message : 'Impossible de libérer cette table.';
        showToast(message, 'error');
        reportServiceError(message, () => handleConfirmReleaseTable(tableNumber));
      } finally {
        if (isMountedRef.current) {
          setIsReleasingTable(false);
        }
      }
    },
    [restaurantSlug, reportServiceError, showToast, loadRoomData],
  );

  const checkoutRow = useMemo(
    () =>
      tableToCheckout === null
        ? null
        : rows.find((row) => row.table.tableNumber === tableToCheckout.tableNumber) ?? null,
    [rows, tableToCheckout],
  );

  const hasConfirmationOpen =
    orderToCancel !== null || tableToCheckout !== null || tableToRelease !== null;

  return (
    <StaffShell title="Espace Caisse / Serveur">
      {loadError && rows.length > 0 && (
        <div
          role="alert"
          className="mb-lg flex flex-wrap items-center justify-between gap-md rounded-lg border border-error/30 bg-[#FDECEA] px-lg py-md"
        >
          <p className="text-body-medium font-semibold text-error">{loadError}</p>
          <Button variant="outline" size="sm" onClick={() => void loadRoomData()}>
            Réessayer
          </Button>
        </div>
      )}

      {isLoading ? (
        <div
          className="grid grid-cols-1 gap-md sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
          aria-busy="true"
        >
          {Array.from({ length: 8 }, (_, index) => (
            <Skeleton key={index} className="h-[144px] w-full rounded-lg" />
          ))}
        </div>
      ) : loadError && rows.length === 0 ? (
        <div
          role="alert"
          className="flex flex-col items-center justify-center gap-md rounded-lg border border-error/30 bg-[#FDECEA] p-xl text-center"
        >
          <p className="text-body-large font-semibold text-error">{loadError}</p>
          <Button variant="primary" onClick={() => void loadRoomData()}>
            Réessayer
          </Button>
        </div>
      ) : rows.length === 0 ? (
        <EmptyState
          title="Aucune table configurée"
          description="Ajoutez vos tables depuis l'espace Administration pour démarrer le suivi en salle."
        />
      ) : (
        <div className="space-y-lg">
          <div
            role="group"
            aria-label="Filtrer par statut"
            className="flex flex-wrap items-center gap-sm"
          >
            {FILTER_OPTIONS.map((option) => {
              const isActive = activeFilter === option.id;
              const count = filterCounts[option.id];
              return (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setActiveFilter(option.id)}
                  className={[
                    'inline-flex min-h-[44px] items-center gap-xs rounded-full border px-md py-xs text-body-medium font-semibold transition-colors sm:min-h-[36px]',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2',
                    isActive
                      ? 'border-primary bg-primary text-text-on-primary'
                      : option.id === 'priority' && count > 0
                        ? 'border-accent bg-[#FFF6F2] text-accent-accessible hover:bg-accent/10'
                        : 'border-border bg-surface text-text-primary hover:bg-surface-grey',
                  ].join(' ')}
                >
                  <span>{option.label}</span>
                  <span
                    className={[
                      'rounded-full px-xs text-body-small',
                      isActive
                        ? 'bg-white/20 text-text-on-primary'
                        : 'bg-surface-grey text-text-secondary',
                    ].join(' ')}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {filteredRows.length === 0 ? (
            <EmptyState
              title="Aucune table dans ce filtre"
              description="Sélectionnez un autre statut ou revenez sur « Toutes » pour voir l'ensemble de la salle."
              action={
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setActiveFilter('all')}
                >
                  Afficher toutes les tables
                </Button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-md sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filteredRows.map((row) => (
                <TableCard
                  key={row.table.id}
                  table={row.table}
                  summary={row.summary}
                  isPriority={row.priority}
                  isSelected={selectedTableNumber === row.table.tableNumber}
                  onSelect={setSelectedTableNumber}
                />
              ))}
            </div>
          )}
        </div>
      )}

      <TableDetailPanel
        table={hasConfirmationOpen ? null : selectedRow?.table ?? null}
        orders={selectedRow?.orders ?? []}
        summary={selectedRow?.summary ?? EMPTY_TABLE_SUMMARY}
        servingOrderIds={servingOrderIds}
        onClose={() => setSelectedTableNumber(null)}
        onServeOrder={(order) => void handleServeOrder(order)}
        onRequestCancelOrder={(order) => setOrderToCancel(order)}
        onRequestCounterCheckout={(table) => setTableToCheckout(table)}
        onRequestReleaseTable={(table) => setTableToRelease(table)}
      />

      <CancelOrderModal
        order={orderToCancel}
        isSubmitting={isCancellingOrder}
        onClose={() => setOrderToCancel(null)}
        onConfirm={(order, reason) => void handleConfirmCancelOrder(order, reason)}
      />

      <CounterCheckoutModal
        table={checkoutRow?.table ?? tableToCheckout}
        totalFcfa={checkoutRow?.summary.billableTotalFcfa ?? 0}
        isSubmitting={isCheckingOut}
        onClose={() => setTableToCheckout(null)}
        onConfirm={(tableNumber, method) =>
          void handleConfirmCounterCheckout(tableNumber, method)
        }
      />

      <ReleaseTableModal
        table={tableToRelease}
        isSubmitting={isReleasingTable}
        onClose={() => setTableToRelease(null)}
        onConfirm={(tableNumber) => void handleConfirmReleaseTable(tableNumber)}
      />
    </StaffShell>
  );
}
