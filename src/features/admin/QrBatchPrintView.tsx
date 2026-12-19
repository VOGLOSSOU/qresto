import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Button,
  EmptyState,
  JunaLogo,
  Skeleton,
  useNetworkStatus,
  useRegisterRetry,
} from '@/components/ui';
import { appConfig } from '@/config/env';
import { useAuth } from '@/features/auth/AuthContext';
import { services } from '@/services';
import type { Restaurant, RestaurantTable } from '@/types/domain';
import { buildTableQrPath, buildTableQrUrl } from '@/utils/qrCode';
import { TableQrCode } from './TableQrCode';

export function QrBatchPrintView() {
  const { session } = useAuth();
  const restaurantSlug = session?.restaurantSlug ?? appConfig.defaultRestaurantSlug;
  const { reportServiceError, clearServiceError } = useNetworkStatus();

  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [tables, setTables] = useState<RestaurantTable[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [hasInitializedSelection, setHasInitializedSelection] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const isMountedRef = useRef(true);

  const loadPrintData = useCallback(async () => {
    try {
      const [loadedRestaurant, loadedTables] = await Promise.all([
        services.menu.getRestaurant(restaurantSlug),
        services.table.getTables(restaurantSlug),
      ]);
      if (!isMountedRef.current) return;
      setRestaurant(loadedRestaurant);
      setTables(loadedTables);
      setLoadError(null);
      clearServiceError();
    } catch (err) {
      if (!isMountedRef.current) return;
      const message =
        err instanceof Error
          ? err.message
          : 'Impossible de charger les tables pour impression.';
      setLoadError(message);
      reportServiceError(message, loadPrintData);
    } finally {
      if (isMountedRef.current) {
        setIsLoading(false);
      }
    }
  }, [clearServiceError, reportServiceError, restaurantSlug]);

  useRegisterRetry(loadPrintData);

  useEffect(() => {
    isMountedRef.current = true;
    void loadPrintData();
    const unsubscribe = services.realtime.subscribe((event) => {
      if (event.restaurantSlug !== restaurantSlug) return;
      if (event.type === 'table.updated' || event.type === 'connection.resynced') {
        void loadPrintData();
      }
    });
    return () => {
      isMountedRef.current = false;
      unsubscribe();
    };
  }, [loadPrintData, restaurantSlug]);

  // Select all tables by default once the first successful load finishes
  useEffect(() => {
    if (isLoading || loadError || hasInitializedSelection || tables.length === 0) return;
    setSelectedIds(new Set(tables.map((t) => t.id)));
    setHasInitializedSelection(true);
  }, [isLoading, loadError, hasInitializedSelection, tables]);

  const selectedTables = useMemo(
    () => tables.filter((table) => selectedIds.has(table.id)),
    [tables, selectedIds],
  );

  const handleToggleTable = (tableId: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(tableId)) {
        next.delete(tableId);
      } else {
        next.add(tableId);
      }
      return next;
    });
  };

  const handleSelectAll = () => {
    setSelectedIds(new Set(tables.map((table) => table.id)));
  };

  const handleDeselectAll = () => {
    setSelectedIds(new Set());
  };

  const handlePrint = () => {
    window.print();
  };

  if (isLoading) {
    return (
      <div
        aria-busy="true"
        aria-label="Chargement de la vue d'impression"
        className="space-y-lg"
      >
        <Skeleton className="h-8 w-64" />
        <div className="grid grid-cols-1 gap-lg md:grid-cols-2">
          <Skeleton variant="card" className="h-72 w-full" />
          <Skeleton variant="card" className="h-72 w-full" />
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <section className="space-y-lg">
        <h2 className="text-headline-medium text-text-primary">
          Impression en lot des chevalets QR
        </h2>
        <EmptyState
          title="Erreur de chargement"
          description={loadError}
          action={
            <Button variant="primary" onClick={() => void loadPrintData()}>
              Réessayer
            </Button>
          }
        />
      </section>
    );
  }

  const restaurantName = restaurant?.name ?? 'Chez Awa';

  return (
    <section className="space-y-xl">
      <div className="no-print space-y-lg rounded-lg border border-border bg-surface p-xl shadow-sm">
        <div className="flex flex-col gap-md sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-xs">
            <Link
              to="/admin/tables"
              className="inline-flex min-h-[44px] items-center gap-xs text-body-small font-medium text-primary hover:underline"
            >
              <span aria-hidden="true">←</span>
              <span>Retour aux tables</span>
            </Link>
            <h2 className="text-headline-medium text-text-primary">
              Impression en lot des chevalets QR
            </h2>
            <p className="text-body-medium text-text-secondary">
              Sélectionnez les tables à imprimer. Chaque chevalet est mis en page aux
              couleurs Juna pour une impression directe ou un export PDF.
            </p>
          </div>

          <Button
            variant="primary"
            size="lg"
            disabled={selectedTables.length === 0}
            onClick={handlePrint}
          >
            Imprimer les chevalets ({selectedTables.length})
          </Button>
        </div>

        {tables.length > 0 && (
          <div className="space-y-md border-t border-divider pt-lg">
            <div className="flex flex-wrap items-center justify-between gap-sm">
              <p className="text-label-large text-text-primary">
                Tables sélectionnées : {selectedTables.length} / {tables.length}
              </p>
              <div className="flex flex-wrap gap-sm">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleSelectAll}
                  disabled={selectedTables.length === tables.length}
                >
                  Tout sélectionner
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleDeselectAll}
                  disabled={selectedTables.length === 0}
                >
                  Tout désélectionner
                </Button>
              </div>
            </div>

            <fieldset>
              <legend className="sr-only">Choisir les tables à imprimer</legend>
              <div className="flex flex-wrap gap-sm">
                {tables.map((table) => {
                  const isChecked = selectedIds.has(table.id);
                  const checkboxId = `print-table-${table.id}`;
                  return (
                    <label
                      key={table.id}
                      htmlFor={checkboxId}
                      className={[
                        'inline-flex min-h-[44px] cursor-pointer items-center gap-sm rounded-lg border px-md py-xs text-body-medium font-medium transition-colors',
                        isChecked
                          ? 'border-primary bg-primary-surface text-primary'
                          : 'border-border bg-surface text-text-secondary hover:bg-surface-grey',
                      ].join(' ')}
                    >
                      <input
                        id={checkboxId}
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => handleToggleTable(table.id)}
                        className="h-4 w-4 accent-primary"
                      />
                      <span>Table {table.tableNumber}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          </div>
        )}
      </div>

      {selectedTables.length === 0 ? (
        <div className="no-print">
          <EmptyState
            title="Aucune table sélectionnée"
            description="Cochez au moins une table ci-dessus pour prévisualiser et imprimer vos chevalets QR."
            action={
              tables.length > 0 ? (
                <Button variant="primary" onClick={handleSelectAll}>
                  Tout sélectionner
                </Button>
              ) : undefined
            }
          />
        </div>
      ) : (
        <div
          aria-label="Aperçu des chevalets à imprimer"
          className="qr-print-grid grid grid-cols-1 gap-xl md:grid-cols-2"
        >
          {selectedTables.map((table) => {
            const qrPath = buildTableQrPath(restaurantSlug, table.tableNumber);
            const qrUrl = buildTableQrUrl(restaurantSlug, table.tableNumber);

            return (
              <article
                key={table.id}
                data-print-table-number={table.tableNumber}
                className="qr-stand-card flex flex-col items-center justify-between gap-lg rounded-xl border-2 border-primary/30 bg-surface p-xl text-center shadow-sm"
              >
                <div className="w-full border-b border-divider pb-md">
                  <JunaLogo
                    size={40}
                    showWordmark
                    subtitle={restaurantName}
                    className="justify-center"
                  />
                </div>

                <div className="space-y-xs">
                  <span className="inline-block rounded-pill bg-primary px-lg py-xs text-title-large font-bold text-white">
                    Table {table.tableNumber}
                  </span>
                </div>

                <div className="rounded-lg border border-divider bg-white p-md">
                  <TableQrCode
                    value={qrUrl}
                    size={192}
                    label={`Code QR de la table ${table.tableNumber}`}
                  />
                </div>

                <div className="space-y-xs">
                  <p className="text-title-medium font-semibold text-text-primary">
                    Scannez pour consulter le menu et commander
                  </p>
                  <p className="text-body-small text-text-secondary">{qrPath}</p>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
