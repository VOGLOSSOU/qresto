import { useCallback, useEffect, useRef, useState } from 'react';
import { StaffShell } from '@/components/layout/StaffShell';
import {
  Badge,
  Button,
  EmptyState,
  Skeleton,
  useNetworkStatus,
  useRegisterRetry,
  useToast,
} from '@/components/ui';
import { appConfig } from '@/config/env';
import { useAuth } from '@/features/auth/AuthContext';
import { services } from '@/services';
import type { Order } from '@/types/domain';
import {
  kitchenAudio,
  loadKitchenSoundEnabled,
  saveKitchenSoundEnabled,
} from './kitchenAudio';
import {
  KITCHEN_STATUS_META,
  KitchenOrderCard,
  type ActiveKitchenStatus,
} from './KitchenOrderCard';

const ELAPSED_REFRESH_MS = 30_000;
const NEW_ORDER_HIGHLIGHT_MS = 6_000;

interface KitchenColumnConfig {
  status: ActiveKitchenStatus;
  title: string;
  emptyLabel: string;
}

const KITCHEN_COLUMNS: KitchenColumnConfig[] = [
  {
    status: 'pending',
    title: 'Nouvelles',
    emptyLabel: 'Aucune nouvelle commande.',
  },
  {
    status: 'preparing',
    title: 'En préparation',
    emptyLabel: 'Aucune commande en préparation.',
  },
  {
    status: 'ready',
    title: 'Prêtes - en attente de service',
    emptyLabel: 'Aucune commande en attente de service.',
  },
];

function sortByArrivalAsc(list: Order[]): Order[] {
  return [...list].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export function KitchenPage() {
  const { session } = useAuth();
  const restaurantSlug = session?.restaurantSlug ?? appConfig.defaultRestaurantSlug;
  const { showToast } = useToast();
  const { reportServiceError, clearServiceError } = useNetworkStatus();

  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [updatingOrderIds, setUpdatingOrderIds] = useState<Set<string>>(() => new Set());
  const [highlightedOrderIds, setHighlightedOrderIds] = useState<Set<string>>(() => new Set());
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => loadKitchenSoundEnabled());
  const [nowMs, setNowMs] = useState(() => Date.now());
  const isMountedRef = useRef(true);
  const soundEnabledRef = useRef(soundEnabled);
  const highlightTimersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  const highlightNewOrder = useCallback((orderId: string) => {
    const existing = highlightTimersRef.current.get(orderId);
    if (existing) clearTimeout(existing);

    setHighlightedOrderIds((prev) => {
      const next = new Set(prev);
      next.add(orderId);
      return next;
    });

    const timer = setTimeout(() => {
      highlightTimersRef.current.delete(orderId);
      if (!isMountedRef.current) return;
      setHighlightedOrderIds((prev) => {
        if (!prev.has(orderId)) return prev;
        const next = new Set(prev);
        next.delete(orderId);
        return next;
      });
    }, NEW_ORDER_HIGHLIGHT_MS);

    highlightTimersRef.current.set(orderId, timer);
  }, []);

  const handleToggleSound = useCallback(() => {
    kitchenAudio.unlock();
    setSoundEnabled((prev) => {
      const next = !prev;
      saveKitchenSoundEnabled(next);
      return next;
    });
  }, []);

  const loadActiveOrders = useCallback(async () => {
    try {
      const active = await services.order.getActiveOrders(restaurantSlug);
      if (!isMountedRef.current) return;
      setOrders(sortByArrivalAsc(active));
      setLoadError(null);
      clearServiceError();
    } catch (err) {
      if (!isMountedRef.current) return;
      const message =
        err instanceof Error
          ? err.message
          : 'Impossible de charger la file des commandes.';
      setLoadError(message);
      reportServiceError(message, loadActiveOrders);
    } finally {
      if (isMountedRef.current) {
        setIsLoading(false);
      }
    }
  }, [clearServiceError, reportServiceError, restaurantSlug]);

  useRegisterRetry(loadActiveOrders);

  useEffect(() => {
    isMountedRef.current = true;
    const timers = highlightTimersRef.current;
    void loadActiveOrders();
    return () => {
      isMountedRef.current = false;
      timers.forEach((timer) => clearTimeout(timer));
      timers.clear();
    };
  }, [loadActiveOrders]);

  useEffect(() => {
    const unsubscribe = services.realtime.subscribe((event) => {
      if (event.restaurantSlug !== restaurantSlug) return;
      if (event.type === 'order.created') {
        const payload = event.payload;
        const orderId = typeof payload?.orderId === 'string' ? payload.orderId : null;
        const tableNumber =
          typeof payload?.tableNumber === 'number' ? payload.tableNumber : null;

        if (orderId) {
          highlightNewOrder(orderId);
        }
        showToast(
          tableNumber !== null
            ? `Nouvelle commande - Table ${tableNumber}`
            : 'Nouvelle commande reçue',
          'info',
        );
        if (soundEnabledRef.current) {
          kitchenAudio.playNewOrderBeep();
        }
        void loadActiveOrders();
      } else if (event.type === 'order.updated' || event.type === 'connection.resynced') {
        void loadActiveOrders();
      }
    });
    return unsubscribe;
  }, [restaurantSlug, loadActiveOrders, highlightNewOrder, showToast]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setNowMs(Date.now());
    }, ELAPSED_REFRESH_MS);
    return () => window.clearInterval(interval);
  }, []);

  const handleAdvanceOrder = useCallback(
    async (order: Order, nextStatus: ActiveKitchenStatus) => {
      kitchenAudio.unlock();
      setUpdatingOrderIds((prev) => {
        const next = new Set(prev);
        next.add(order.id);
        return next;
      });

      try {
        const updated = await services.order.updateOrderStatus(
          restaurantSlug,
          order.id,
          nextStatus,
        );
        if (!isMountedRef.current) return;
        setOrders((prev) =>
          sortByArrivalAsc(
            prev.map((item) => (item.id === updated.id ? updated : item)),
          ),
        );
        clearServiceError();
      } catch (err) {
        if (!isMountedRef.current) return;
        const message =
          err instanceof Error
            ? err.message
            : 'Impossible de mettre à jour le statut de la commande.';
        showToast(message, 'error');
        reportServiceError(message, () => handleAdvanceOrder(order, nextStatus));
      } finally {
        if (isMountedRef.current) {
          setUpdatingOrderIds((prev) => {
            const next = new Set(prev);
            next.delete(order.id);
            return next;
          });
        }
      }
    },
    [clearServiceError, reportServiceError, restaurantSlug, showToast],
  );

  const soundToggleButton = (
    <Button
      variant={soundEnabled ? 'secondary' : 'outline'}
      size="sm"
      aria-pressed={soundEnabled}
      aria-label="Son"
      onClick={handleToggleSound}
      leftIcon={
        soundEnabled ? (
          <svg
            className="h-4 w-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M11 5L6 9H2v6h4l5 4V5z"
            />
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M15.54 8.46a5 5 0 010 7.07M19.07 4.93a10 10 0 010 14.14"
            />
          </svg>
        ) : (
          <svg
            className="h-4 w-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M11 5L6 9H2v6h4l5 4V5z"
            />
            <path strokeLinecap="round" strokeLinejoin="round" d="M23 9l-6 6M17 9l6 6" />
          </svg>
        )
      }
    >
      {soundEnabled ? 'Son activé' : 'Son coupé'}
    </Button>
  );

  return (
    <StaffShell title="Espace Cuisine" headerActions={soundToggleButton}>
      {loadError && orders.length > 0 && (
        <div
          role="alert"
          className="mb-lg flex flex-wrap items-center justify-between gap-md rounded-lg border border-error/30 bg-[#FDECEA] px-lg py-md"
        >
          <p className="text-body-medium font-semibold text-error">{loadError}</p>
          <Button variant="outline" size="sm" onClick={() => void loadActiveOrders()}>
            Réessayer
          </Button>
        </div>
      )}

      {isLoading ? (
        <div className="grid grid-cols-1 gap-lg lg:grid-cols-3" aria-busy="true">
          {KITCHEN_COLUMNS.map((col) => (
            <div
              key={col.status}
              className="flex flex-col gap-md rounded-lg border border-border bg-surface p-lg"
            >
              <Skeleton className="h-7 w-40" />
              <Skeleton className="h-44 w-full" />
            </div>
          ))}
        </div>
      ) : loadError && orders.length === 0 ? (
        <div
          role="alert"
          className="flex flex-col items-center justify-center gap-md rounded-lg border border-error/30 bg-[#FDECEA] p-xl text-center"
        >
          <p className="text-body-large font-semibold text-error">{loadError}</p>
          <Button variant="primary" onClick={() => void loadActiveOrders()}>
            Réessayer
          </Button>
        </div>
      ) : orders.length === 0 ? (
        <EmptyState
          title="Aucune commande en cours"
          description="Les nouvelles tournées envoyées depuis les tables apparaîtront ici automatiquement en temps réel."
        />
      ) : (
        <div className="grid grid-cols-1 gap-lg lg:grid-cols-3">
          {KITCHEN_COLUMNS.map((column) => {
            const columnOrders = orders.filter((order) => order.status === column.status);
            const badgeVariant = KITCHEN_STATUS_META[column.status].badgeVariant;
            const countLabel = `${columnOrders.length} ${columnOrders.length > 1 ? 'tournées' : 'tournée'}`;

            return (
              <section
                key={column.status}
                className="flex flex-col gap-md rounded-lg border border-border bg-surface-grey/50 p-md"
              >
                <div className="flex items-center justify-between gap-sm border-b border-border pb-sm">
                  <h2 className="text-title-large font-bold text-text-primary">
                    {column.title}
                  </h2>
                  <Badge variant={badgeVariant}>{countLabel}</Badge>
                </div>

                {columnOrders.length === 0 ? (
                  <p className="py-xl text-center text-body-medium text-text-secondary">
                    {column.emptyLabel}
                  </p>
                ) : (
                  <ol role="list" className="flex flex-col gap-md">
                    {columnOrders.map((order) => (
                      <li key={order.id}>
                        <KitchenOrderCard
                          order={order}
                          nowMs={nowMs}
                          isNewHighlight={highlightedOrderIds.has(order.id)}
                          isUpdating={updatingOrderIds.has(order.id)}
                          onAdvance={handleAdvanceOrder}
                        />
                      </li>
                    ))}
                  </ol>
                )}
              </section>
            );
          })}
        </div>
      )}
    </StaffShell>
  );
}
