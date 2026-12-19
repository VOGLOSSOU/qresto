import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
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
import { getTableStatusMeta } from '@/domain/stateMachine';
import { useAuth } from '@/features/auth/AuthContext';
import { services } from '@/services';
import type { Restaurant, RestaurantTable } from '@/types/domain';
import {
  buildTableQrPath,
  buildTableQrUrl,
  downloadTableQrPng,
} from '@/utils/qrCode';
import { DeleteTableModal } from './DeleteTableModal';
import { TableFormModal } from './TableFormModal';
import { TableQrCode } from './TableQrCode';

function TablesAdminSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Chargement des tables et codes QR"
      className="space-y-lg"
    >
      <div className="flex items-center justify-between gap-md">
        <Skeleton className="h-8 w-44" />
        <Skeleton className="h-11 w-40" />
      </div>
      <div className="grid grid-cols-1 gap-lg sm:grid-cols-2 xl:grid-cols-3">
        <Skeleton variant="card" className="h-80 w-full" />
        <Skeleton variant="card" className="h-80 w-full" />
        <Skeleton variant="card" className="h-80 w-full" />
      </div>
    </div>
  );
}

export function AdminTablesSection() {
  const { session } = useAuth();
  const restaurantSlug = session?.restaurantSlug ?? appConfig.defaultRestaurantSlug;
  const { showToast } = useToast();
  const { reportServiceError, clearServiceError } = useNetworkStatus();

  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [tables, setTables] = useState<RestaurantTable[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingTable, setEditingTable] = useState<RestaurantTable | null>(null);
  const [isSavingTable, setIsSavingTable] = useState(false);

  const [tableToDelete, setTableToDelete] = useState<RestaurantTable | null>(null);
  const [isDeletingTable, setIsDeletingTable] = useState(false);

  const isMountedRef = useRef(true);
  const requestSeqRef = useRef(0);

  const loadTablesData = useCallback(async () => {
    const seq = ++requestSeqRef.current;
    try {
      const [loadedRestaurant, loadedTables] = await Promise.all([
        services.menu.getRestaurant(restaurantSlug),
        services.table.getTables(restaurantSlug),
      ]);
      if (!isMountedRef.current || seq !== requestSeqRef.current) return;
      setRestaurant(loadedRestaurant);
      setTables(loadedTables);
      setLoadError(null);
      clearServiceError();
    } catch (err) {
      if (!isMountedRef.current || seq !== requestSeqRef.current) return;
      const message =
        err instanceof Error
          ? err.message
          : 'Impossible de charger les tables du restaurant.';
      setLoadError(message);
      reportServiceError(message, loadTablesData);
    } finally {
      if (isMountedRef.current && seq === requestSeqRef.current) {
        setIsLoading(false);
      }
    }
  }, [clearServiceError, reportServiceError, restaurantSlug]);

  useRegisterRetry(loadTablesData);

  useEffect(() => {
    isMountedRef.current = true;
    void loadTablesData();
    const unsubscribe = services.realtime.subscribe((event) => {
      if (event.restaurantSlug !== restaurantSlug) return;
      if (
        event.type === 'table.updated' ||
        event.type === 'order.created' ||
        event.type === 'payment.completed' ||
        event.type === 'connection.resynced'
      ) {
        void loadTablesData();
      }
    });
    return () => {
      isMountedRef.current = false;
      unsubscribe();
    };
  }, [loadTablesData, restaurantSlug]);

  const summary = useMemo(() => {
    const freeCount = tables.filter((t) => t.status === 'free').length;
    return {
      total: tables.length,
      free: freeCount,
      active: tables.length - freeCount,
    };
  }, [tables]);

  const handleOpenCreate = () => {
    setEditingTable(null);
    setIsFormModalOpen(true);
  };

  const handleOpenEdit = (table: RestaurantTable) => {
    setEditingTable(table);
    setIsFormModalOpen(true);
  };

  const handleSubmitTable = async (tableNumber: number) => {
    setIsSavingTable(true);
    try {
      if (editingTable) {
        await services.table.updateTableNumber(
          restaurantSlug,
          editingTable.id,
          tableNumber,
        );
        showToast(
          `Table ${editingTable.tableNumber} renumérotée en Table ${tableNumber}.`,
          'success',
        );
      } else {
        await services.table.createTable(restaurantSlug, tableNumber);
        showToast(`Table ${tableNumber} ajoutée.`, 'success');
      }
      setIsFormModalOpen(false);
      setEditingTable(null);
      await loadTablesData();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Impossible d'enregistrer la table.",
        'error',
      );
    } finally {
      setIsSavingTable(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!tableToDelete) return;
    setIsDeletingTable(true);
    try {
      await services.table.deleteTable(restaurantSlug, tableToDelete.tableNumber);
      showToast(`Table ${tableToDelete.tableNumber} supprimée.`, 'success');
      setTableToDelete(null);
      await loadTablesData();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Impossible de supprimer la table.',
        'error',
      );
    } finally {
      setIsDeletingTable(false);
    }
  };

  const handleDownloadPng = async (tableNumber: number) => {
    try {
      await downloadTableQrPng(restaurantSlug, tableNumber);
      showToast(`Code QR de la Table ${tableNumber} téléchargé (PNG).`, 'success');
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : 'Impossible de télécharger le code QR.',
        'error',
      );
    }
  };

  if (isLoading) {
    return <TablesAdminSkeleton />;
  }

  if (loadError) {
    return (
      <section className="space-y-lg">
        <h2 className="text-headline-medium text-text-primary">Tables &amp; QR</h2>
        <EmptyState
          title="Erreur de chargement"
          description={loadError}
          action={
            <Button variant="primary" onClick={() => void loadTablesData()}>
              Réessayer
            </Button>
          }
        />
      </section>
    );
  }

  return (
    <section className="space-y-xl">
      <div className="flex flex-col gap-md sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-xs">
          <h2 className="text-headline-medium text-text-primary">Tables &amp; QR</h2>
          <p className="text-body-medium text-text-secondary">
            Ajoutez ou renumérotez les tables de{' '}
            <strong className="text-text-primary">
              {restaurant?.name ?? 'votre restaurant'}
            </strong>
            , téléchargez leurs codes QR individuels ou imprimez vos chevalets en lot.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-sm">
          {tables.length > 0 && (
            <Link
              to="/admin/tables/impression"
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-border bg-surface px-lg py-sm text-label-large text-text-primary transition-colors duration-200 hover:bg-surface-grey"
            >
              Imprimer en lot
            </Link>
          )}
          <Button variant="primary" onClick={handleOpenCreate}>
            Ajouter une table
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-sm">
        <Badge variant="neutral">
          {summary.total} {summary.total > 1 ? 'tables' : 'table'}
        </Badge>
        <Badge variant="success">
          {summary.free} {summary.free > 1 ? 'libres' : 'libre'}
        </Badge>
        {summary.active > 0 && (
          <Badge variant="info">
            {summary.active} {summary.active > 1 ? 'actives' : 'active'}
          </Badge>
        )}
      </div>

      {tables.length === 0 ? (
        <EmptyState
          title="Aucune table configurée"
          description="Ajoutez votre première table pour générer automatiquement son code QR client."
          action={
            <Button variant="primary" onClick={handleOpenCreate}>
              Ajouter une table
            </Button>
          }
        />
      ) : (
        <ul
          aria-label="Liste des tables"
          className="grid grid-cols-1 gap-lg sm:grid-cols-2 xl:grid-cols-3"
        >
          {tables.map((table) => {
            const statusMeta = getTableStatusMeta(table.status);
            const qrPath = buildTableQrPath(restaurantSlug, table.tableNumber);
            const qrUrl = buildTableQrUrl(restaurantSlug, table.tableNumber);
            const isFree = table.status === 'free';

            return (
              <li
                key={table.id}
                data-table-number={table.tableNumber}
                className="flex flex-col justify-between gap-md rounded-lg border border-border bg-surface p-lg shadow-sm"
              >
                <div className="space-y-md">
                  <div className="flex items-center justify-between gap-sm">
                    <h3 className="text-title-large font-semibold text-text-primary">
                      Table {table.tableNumber}
                    </h3>
                    <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                  </div>

                  <div className="flex justify-center rounded-lg border border-divider bg-white p-md">
                    <TableQrCode
                      value={qrUrl}
                      size={160}
                      label={`Code QR de la table ${table.tableNumber}`}
                    />
                  </div>

                  <div className="space-y-xs">
                    <p className="text-label-small uppercase tracking-wider text-text-secondary">
                      Lien client
                    </p>
                    <a
                      href={qrPath}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Prévisualiser la table ${table.tableNumber} dans un nouvel onglet`}
                      title={qrUrl}
                      className="inline-flex min-h-[44px] max-w-full items-center gap-xs text-body-small font-medium text-primary underline-offset-2 hover:underline break-all"
                    >
                      <span>{qrPath}</span>
                      <span aria-hidden="true">↗</span>
                    </a>
                  </div>
                </div>

                <div className="space-y-sm border-t border-divider pt-md">
                  <Button
                    variant="outline"
                    size="sm"
                    fullWidth
                    aria-label={`Télécharger le QR de la table ${table.tableNumber} en PNG`}
                    onClick={() => void handleDownloadPng(table.tableNumber)}
                  >
                    Télécharger PNG
                  </Button>

                  <div className="grid grid-cols-2 gap-sm">
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={!isFree}
                      title={
                        isFree
                          ? undefined
                          : 'Libérez la table avant de modifier son numéro'
                      }
                      aria-label={`Renuméroter la table ${table.tableNumber}`}
                      onClick={() => handleOpenEdit(table)}
                    >
                      Renuméroter
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-error hover:bg-error/10"
                      aria-label={`Supprimer la table ${table.tableNumber}`}
                      onClick={() => setTableToDelete(table)}
                    >
                      Supprimer
                    </Button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <TableFormModal
        isOpen={isFormModalOpen}
        onClose={() => {
          if (isSavingTable) return;
          setIsFormModalOpen(false);
          setEditingTable(null);
        }}
        existingTables={tables}
        editingTable={editingTable}
        isSubmitting={isSavingTable}
        onSubmit={handleSubmitTable}
      />

      <DeleteTableModal
        table={tableToDelete}
        isDeleting={isDeletingTable}
        onClose={() => {
          if (isDeletingTable) return;
          setTableToDelete(null);
        }}
        onConfirm={handleConfirmDelete}
      />
    </section>
  );
}
