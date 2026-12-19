import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  Badge,
  Button,
  EmptyState,
  Skeleton,
  useNetworkStatus,
  useRegisterRetry,
} from '@/components/ui';
import { appConfig } from '@/config/env';
import { useAuth } from '@/features/auth/AuthContext';
import { services } from '@/services';
import type { Order, Payment, Restaurant, RestaurantTable } from '@/types/domain';
import { formatFcfa, formatTime } from '@/utils/format';
import {
  computeDailyRevenueKpis,
  getRevenueChannelLabel,
  isOpenUnpaidTable,
} from './revenueCalculations';

function RevenueAdminSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Chargement des encaissements du jour"
      className="space-y-lg"
    >
      <Skeleton className="h-8 w-56" />
      <div className="grid grid-cols-1 gap-md sm:grid-cols-2 xl:grid-cols-4">
        <Skeleton variant="card" className="h-32 w-full" />
        <Skeleton variant="card" className="h-32 w-full" />
        <Skeleton variant="card" className="h-32 w-full" />
        <Skeleton variant="card" className="h-32 w-full" />
      </div>
      <Skeleton variant="card" className="h-64 w-full" />
    </div>
  );
}

export function AdminRevenueSection() {
  const { session } = useAuth();
  const restaurantSlug = session?.restaurantSlug ?? appConfig.defaultRestaurantSlug;
  const tableCaptionId = useId();
  const { reportServiceError, clearServiceError } = useNetworkStatus();

  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [tables, setTables] = useState<RestaurantTable[]>([]);
  const [ordersByTable, setOrdersByTable] = useState<Map<number, Order[]>>(
    () => new Map(),
  );
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const isMountedRef = useRef(true);
  const requestSeqRef = useRef(0);

  const loadRevenueData = useCallback(async () => {
    const seq = ++requestSeqRef.current;
    try {
      const [loadedRestaurant, loadedPayments, loadedTables] = await Promise.all([
        services.menu.getRestaurant(restaurantSlug),
        services.payment.getDailyPayments(restaurantSlug),
        services.table.getTables(restaurantSlug),
      ]);

      const unpaidTables = loadedTables.filter(isOpenUnpaidTable);
      const unpaidOrdersEntries = await Promise.all(
        unpaidTables.map(async (t) => {
          const tableOrders = await services.order.getOrdersForTable(
            restaurantSlug,
            t.tableNumber,
          );
          return [t.tableNumber, tableOrders] as const;
        }),
      );

      if (!isMountedRef.current || seq !== requestSeqRef.current) return;

      setRestaurant(loadedRestaurant);
      setPayments(loadedPayments);
      setTables(loadedTables);
      setOrdersByTable(new Map(unpaidOrdersEntries));
      setLoadError(null);
      clearServiceError();
    } catch (err) {
      if (!isMountedRef.current || seq !== requestSeqRef.current) return;
      const message =
        err instanceof Error
          ? err.message
          : 'Impossible de charger les encaissements du jour.';
      setLoadError(message);
      reportServiceError(message, loadRevenueData);
    } finally {
      if (isMountedRef.current && seq === requestSeqRef.current) {
        setIsLoading(false);
      }
    }
  }, [clearServiceError, reportServiceError, restaurantSlug]);

  useRegisterRetry(loadRevenueData);

  useEffect(() => {
    isMountedRef.current = true;
    void loadRevenueData();
    const unsubscribe = services.realtime.subscribe((event) => {
      if (event.restaurantSlug !== restaurantSlug) return;
      if (
        event.type === 'payment.completed' ||
        event.type === 'table.updated' ||
        event.type === 'order.created' ||
        event.type === 'order.updated' ||
        event.type === 'connection.resynced'
      ) {
        void loadRevenueData();
      }
    });
    return () => {
      isMountedRef.current = false;
      unsubscribe();
    };
  }, [loadRevenueData, restaurantSlug]);

  const kpis = useMemo(
    () => computeDailyRevenueKpis(payments, tables, ordersByTable),
    [payments, tables, ordersByTable],
  );

  if (isLoading) {
    return <RevenueAdminSkeleton />;
  }

  if (loadError) {
    return (
      <section className="space-y-lg">
        <h2 className="text-headline-medium text-text-primary">
          Encaissements du jour
        </h2>
        <EmptyState
          title="Erreur de chargement"
          description={loadError}
          action={
            <Button variant="primary" onClick={() => void loadRevenueData()}>
              Réessayer
            </Button>
          }
        />
      </section>
    );
  }

  return (
    <section className="space-y-xl">
      <div className="space-y-xs">
        <h2 className="text-headline-medium text-text-primary">
          Encaissements du jour
        </h2>
        <p className="text-body-medium text-text-secondary">
          Suivi en temps réel des règlements Mobile Money et Caisse pour{' '}
          <strong className="text-text-primary">
            {restaurant?.name ?? 'votre restaurant'}
          </strong>
          .
        </p>
      </div>

      {/* 4 real-time KPI cards */}
      <div
        aria-label="Indicateurs d'encaissement du jour"
        className="grid grid-cols-1 gap-md sm:grid-cols-2 xl:grid-cols-4"
      >
        <article
          data-testid="kpi-total-collected"
          className="flex flex-col justify-between gap-sm rounded-lg border border-border bg-surface p-lg shadow-sm"
        >
          <p className="text-label-small uppercase tracking-wider text-text-secondary">
            Total encaissé du jour
          </p>
          <p className="text-headline-medium font-bold text-primary">
            {formatFcfa(kpis.totalCollectedFcfa)}
          </p>
          <p className="text-body-small text-text-secondary">
            {kpis.totalPaymentsCount}{' '}
            {kpis.totalPaymentsCount > 1 ? 'encaissements' : 'encaissement'}
          </p>
        </article>

        <article
          data-testid="kpi-channel-split"
          className="flex flex-col justify-between gap-sm rounded-lg border border-border bg-surface p-lg shadow-sm"
        >
          <p className="text-label-small uppercase tracking-wider text-text-secondary">
            Mobile Money vs Caisse
          </p>
          <div className="space-y-xs">
            <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
              <span className="text-body-small text-text-secondary">
                Mobile Money
              </span>
              <span className="ml-auto whitespace-nowrap text-right text-body-medium font-semibold tabular-nums text-text-primary">
                {formatFcfa(kpis.feexPayTotalFcfa)}
              </span>
            </div>
            <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
              <span className="text-body-small text-text-secondary">
                Caisse
              </span>
              <span className="ml-auto whitespace-nowrap text-right text-body-medium font-semibold tabular-nums text-text-primary">
                {formatFcfa(kpis.counterTotalFcfa)}
              </span>
            </div>
          </div>
          <p className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5 text-body-small text-text-secondary">
            <span className="whitespace-nowrap">{kpis.feexPayCount} Mobile Money</span>
            <span className="ml-auto whitespace-nowrap text-right">
              {kpis.counterCount} Caisse
            </span>
          </p>
        </article>

        <article
          data-testid="kpi-occupied-tables"
          className="flex flex-col justify-between gap-sm rounded-lg border border-border bg-surface p-lg shadow-sm"
        >
          <p className="text-label-small uppercase tracking-wider text-text-secondary">
            Tables occupées
          </p>
          <div className="flex items-baseline gap-xs">
            <span className="text-headline-medium font-bold text-text-primary">
              {kpis.occupiedTablesCount}
            </span>
            <span className="text-body-medium text-text-secondary">
              / {kpis.totalTablesCount}{' '}
              {kpis.totalTablesCount > 1 ? 'tables' : 'table'}
            </span>
          </div>
          <p className="text-body-small text-text-secondary">
            {kpis.openUnpaidTablesCount}{' '}
            {kpis.openUnpaidTablesCount > 1
              ? 'notes ouvertes'
              : 'note ouverte'}
          </p>
        </article>

        <article
          data-testid="kpi-remaining-to-collect"
          className="flex flex-col justify-between gap-sm rounded-lg border border-border bg-surface p-lg shadow-sm"
        >
          <p className="text-label-small uppercase tracking-wider text-text-secondary">
            Restant à encaisser
          </p>
          <p className="text-headline-medium font-bold text-accent">
            {formatFcfa(kpis.remainingToCollectFcfa)}
          </p>
          <p className="text-body-small text-text-secondary">
            Cumul des tables ouvertes
          </p>
        </article>
      </div>

      {/* Detailed daily payments table */}
      <div className="space-y-md">
        <div className="flex flex-wrap items-center justify-between gap-sm">
          <h3 className="text-title-large font-semibold text-text-primary">
            Détail des encaissements
          </h3>
          {payments.length > 0 && (
            <Badge variant="neutral">
              {payments.length}{' '}
              {payments.length > 1 ? 'règlements' : 'règlement'}
            </Badge>
          )}
        </div>

        {payments.length === 0 ? (
          <EmptyState
            title="Aucun encaissement enregistré aujourd'hui"
            description="Les paiements Mobile Money et Caisse apparaîtront ici automatiquement en temps réel dès le premier règlement."
          />
        ) : (
          <div
            tabIndex={0}
            role="region"
            aria-labelledby={tableCaptionId}
            className="revenue-table-wrapper rounded-lg border border-border bg-surface shadow-sm"
          >
            <table className="revenue-table w-full text-left text-body-medium">
              <caption id={tableCaptionId} className="sr-only">
                Détail des encaissements du jour
              </caption>
              <thead className="bg-surface-grey text-label-small uppercase tracking-wider text-text-secondary">
                <tr>
                  <th scope="col" className="border-b border-border px-md py-sm">
                    Heure
                  </th>
                  <th scope="col" className="border-b border-border px-md py-sm">
                    Table
                  </th>
                  <th scope="col" className="border-b border-border px-md py-sm">
                    Canal
                  </th>
                  <th
                    scope="col"
                    className="border-b border-border px-md py-sm text-right"
                  >
                    Montant note
                  </th>
                  <th
                    scope="col"
                    className="border-b border-border px-md py-sm text-right"
                  >
                    Pourboire
                  </th>
                  <th
                    scope="col"
                    className="border-b border-border px-md py-sm text-right"
                  >
                    Total
                  </th>
                  <th scope="col" className="border-b border-border px-md py-sm">
                    Référence
                  </th>
                </tr>
              </thead>
              <tbody>
                {payments.map((payment) => {
                  const isFeexPay = payment.channel === 'feexpay';
                  return (
                    <tr
                      key={payment.id}
                      className="border-b border-divider last:border-b-0 hover:bg-surface-grey/50"
                    >
                      <th
                        scope="row"
                        className="whitespace-nowrap px-md py-md font-medium text-text-primary"
                      >
                        {formatTime(payment.paidAt)}
                      </th>
                      <td
                        data-label="Table"
                        className="whitespace-nowrap px-md py-md font-medium text-text-primary"
                      >
                        Table {payment.tableNumber}
                      </td>
                      <td data-label="Canal" className="whitespace-nowrap px-md py-md">
                        <Badge variant={isFeexPay ? 'info' : 'neutral'}>
                          {getRevenueChannelLabel(
                            payment.channel,
                            payment.operator,
                          )}
                        </Badge>
                      </td>
                      <td
                        data-label="Montant note"
                        className="whitespace-nowrap px-md py-md text-right text-text-primary"
                      >
                        {formatFcfa(payment.subtotalFcfa)}
                      </td>
                      <td
                        data-label="Pourboire"
                        className="whitespace-nowrap px-md py-md text-right text-text-secondary"
                      >
                        {formatFcfa(payment.tipFcfa)}
                      </td>
                      <td
                        data-label="Total"
                        className="whitespace-nowrap px-md py-md text-right font-semibold text-primary"
                      >
                        {formatFcfa(payment.totalFcfa)}
                      </td>
                      <td
                        data-label="Référence"
                        className="whitespace-nowrap px-md py-md font-mono text-body-small text-text-secondary"
                      >
                        {payment.reference}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
