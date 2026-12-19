import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
import { getRoleLabel } from '@/features/auth/roles';
import { services } from '@/services';
import type { Restaurant, StaffAccount } from '@/types/domain';
import { DeactivateStaffModal } from './DeactivateStaffModal';
import { StaffFormModal } from './StaffFormModal';
import type { NormalizedStaffFormValues } from './staffValidation';

function StaffAdminSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Chargement des comptes du personnel"
      className="space-y-lg"
    >
      <div className="flex items-center justify-between gap-md">
        <Skeleton className="h-8 w-52" />
        <Skeleton className="h-11 w-44" />
      </div>
      <div className="space-y-md">
        <Skeleton variant="card" className="h-24 w-full" />
        <Skeleton variant="card" className="h-24 w-full" />
        <Skeleton variant="card" className="h-24 w-full" />
      </div>
    </div>
  );
}

export function AdminStaffSection() {
  const { session } = useAuth();
  const restaurantSlug = session?.restaurantSlug ?? appConfig.defaultRestaurantSlug;
  const { showToast } = useToast();
  const { reportServiceError, clearServiceError } = useNetworkStatus();

  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [accounts, setAccounts] = useState<StaffAccount[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<StaffAccount | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const [accountToDeactivate, setAccountToDeactivate] = useState<StaffAccount | null>(null);
  const [isTogglingId, setIsTogglingId] = useState<string | null>(null);

  const isMountedRef = useRef(true);
  const requestSeqRef = useRef(0);

  const loadStaffData = useCallback(async () => {
    const seq = ++requestSeqRef.current;
    try {
      const [loadedRestaurant, loadedAccounts] = await Promise.all([
        services.menu.getRestaurant(restaurantSlug),
        services.staff.getStaffAccounts(restaurantSlug),
      ]);
      if (!isMountedRef.current || seq !== requestSeqRef.current) return;
      setRestaurant(loadedRestaurant);
      setAccounts(loadedAccounts);
      setLoadError(null);
      clearServiceError();
    } catch (err) {
      if (!isMountedRef.current || seq !== requestSeqRef.current) return;
      const message =
        err instanceof Error
          ? err.message
          : 'Impossible de charger les comptes du personnel.';
      setLoadError(message);
      reportServiceError(message, loadStaffData);
    } finally {
      if (isMountedRef.current && seq === requestSeqRef.current) {
        setIsLoading(false);
      }
    }
  }, [clearServiceError, reportServiceError, restaurantSlug]);

  useRegisterRetry(loadStaffData);

  useEffect(() => {
    isMountedRef.current = true;
    void loadStaffData();
    const unsubscribe = services.realtime.subscribe((event) => {
      if (event.restaurantSlug !== restaurantSlug) return;
      if (event.type === 'staff.updated' || event.type === 'connection.resynced') {
        void loadStaffData();
      }
    });
    return () => {
      isMountedRef.current = false;
      unsubscribe();
    };
  }, [loadStaffData, restaurantSlug]);

  const summary = useMemo(() => {
    const teamAccounts = accounts.filter((account) => account.role !== 'admin');
    const activeCount = teamAccounts.filter((account) => account.active).length;
    return {
      total: teamAccounts.length,
      active: activeCount,
      inactive: teamAccounts.length - activeCount,
    };
  }, [accounts]);

  const sortedAccounts = useMemo(() => {
    const roleOrder: Record<StaffAccount['role'], number> = {
      kitchen: 0,
      staff: 1,
      admin: 2,
    };
    return [...accounts].sort((a, b) => {
      if (roleOrder[a.role] !== roleOrder[b.role]) {
        return roleOrder[a.role] - roleOrder[b.role];
      }
      return a.name.localeCompare(b.name, 'fr');
    });
  }, [accounts]);

  const handleOpenCreate = () => {
    setEditingAccount(null);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (account: StaffAccount) => {
    setEditingAccount(account);
    setIsFormOpen(true);
  };

  const handleSubmitForm = async (values: NormalizedStaffFormValues) => {
    setIsSaving(true);
    try {
      if (editingAccount) {
        await services.staff.updateStaffAccount(restaurantSlug, editingAccount.id, {
          name: values.name,
          email: values.email,
          role: values.role,
          ...(values.password ? { password: values.password } : {}),
        });
        showToast(`Compte mis à jour pour ${values.name}.`, 'success');
      } else {
        await services.staff.createStaffAccount(restaurantSlug, {
          name: values.name,
          email: values.email,
          password: values.password ?? '',
          role: values.role,
        });
        showToast(`Compte créé pour ${values.name}.`, 'success');
      }
      setIsFormOpen(false);
      setEditingAccount(null);
      await loadStaffData();
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : "Impossible d'enregistrer ce compte personnel.",
        'error',
      );
    } finally {
      if (isMountedRef.current) {
        setIsSaving(false);
      }
    }
  };

  const toggleAccountActive = async (
    account: StaffAccount,
    mode: 'deactivate' | 'reactivate',
  ) => {
    setIsTogglingId(account.id);
    try {
      await services.staff.toggleStaffActive(restaurantSlug, account.id);
      if (mode === 'deactivate') {
        showToast(`Compte désactivé pour ${account.name}.`, 'success');
        setAccountToDeactivate(null);
      } else {
        showToast(`Compte réactivé pour ${account.name}.`, 'success');
      }
      await loadStaffData();
    } catch (err) {
      const fallbackMessage =
        mode === 'deactivate'
          ? 'Impossible de désactiver ce compte.'
          : 'Impossible de réactiver ce compte.';
      showToast(err instanceof Error ? err.message : fallbackMessage, 'error');
    } finally {
      if (isMountedRef.current) {
        setIsTogglingId(null);
      }
    }
  };

  const handleConfirmDeactivate = async () => {
    if (!accountToDeactivate) return;
    await toggleAccountActive(accountToDeactivate, 'deactivate');
  };

  const handleReactivate = async (account: StaffAccount) => {
    await toggleAccountActive(account, 'reactivate');
  };

  if (isLoading) {
    return <StaffAdminSkeleton />;
  }

  if (loadError) {
    return (
      <section className="space-y-lg">
        <h2 className="text-headline-medium text-text-primary">Gestion du personnel</h2>
        <EmptyState
          title="Erreur de chargement"
          description={loadError}
          action={
            <Button variant="primary" onClick={() => void loadStaffData()}>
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
          <h2 className="text-headline-medium text-text-primary">
            Gestion du personnel
          </h2>
          <p className="text-body-medium text-text-secondary">
            Créez, modifiez ou désactivez les comptes Cuisine et Caisse / Serveur de{' '}
            <strong className="text-text-primary">
              {restaurant?.name ?? 'votre restaurant'}
            </strong>
            .
          </p>
        </div>

        <Button variant="primary" onClick={handleOpenCreate}>
          Ajouter un compte
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-sm">
        <Badge variant="neutral">
          {summary.total} {summary.total > 1 ? 'comptes équipe' : 'compte équipe'}
        </Badge>
        <Badge variant="success">
          {summary.active} {summary.active > 1 ? 'actifs' : 'actif'}
        </Badge>
        {summary.inactive > 0 && (
          <Badge variant="error">
            {summary.inactive} {summary.inactive > 1 ? 'désactivés' : 'désactivé'}
          </Badge>
        )}
      </div>

      {sortedAccounts.length === 0 ? (
        <EmptyState
          title="Aucun compte personnel"
          description="Ajoutez un compte Cuisine ou Caisse / Serveur pour permettre à votre équipe de se connecter sur /login."
          action={
            <Button variant="primary" onClick={handleOpenCreate}>
              Ajouter un compte
            </Button>
          }
        />
      ) : (
        <ul
          aria-label="Liste des comptes du personnel"
          className="space-y-md"
        >
          {sortedAccounts.map((account) => {
            const isAdmin = account.role === 'admin';
            const isBusy = isTogglingId === account.id;
            return (
              <li
                key={account.id}
                className="flex flex-col gap-md rounded-lg border border-border bg-surface p-lg shadow-sm sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 space-y-xs">
                  <div className="flex flex-wrap items-center gap-sm">
                    <h3 className="text-title-medium font-semibold text-text-primary">
                      {account.name}
                    </h3>
                    <Badge variant={isAdmin ? 'neutral' : 'info'}>
                      {getRoleLabel(account.role)}
                    </Badge>
                    <Badge variant={account.active ? 'success' : 'error'}>
                      {account.active ? 'Actif' : 'Désactivé'}
                    </Badge>
                  </div>
                  <p className="truncate text-body-medium text-text-secondary">
                    {account.email}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-sm">
                  {isAdmin ? (
                    <span className="text-body-small text-text-secondary">
                      Compte propriétaire protégé
                    </span>
                  ) : (
                    <>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        aria-label={`Modifier le compte de ${account.name}`}
                        disabled={isBusy}
                        onClick={() => handleOpenEdit(account)}
                      >
                        Modifier
                      </Button>

                      {account.active ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="text-error hover:bg-error/10"
                          aria-label={`Désactiver le compte de ${account.name}`}
                          isLoading={isBusy}
                          onClick={() => setAccountToDeactivate(account)}
                        >
                          Désactiver
                        </Button>
                      ) : (
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          aria-label={`Réactiver le compte de ${account.name}`}
                          isLoading={isBusy}
                          onClick={() => void handleReactivate(account)}
                        >
                          Réactiver
                        </Button>
                      )}
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <StaffFormModal
        isOpen={isFormOpen}
        onClose={() => {
          if (isSaving) return;
          setIsFormOpen(false);
          setEditingAccount(null);
        }}
        existingAccounts={accounts}
        editingAccount={editingAccount}
        isSubmitting={isSaving}
        onSubmit={handleSubmitForm}
      />

      <DeactivateStaffModal
        account={accountToDeactivate}
        isSubmitting={
          accountToDeactivate !== null && isTogglingId === accountToDeactivate.id
        }
        onClose={() => {
          if (isTogglingId !== null) return;
          setAccountToDeactivate(null);
        }}
        onConfirm={handleConfirmDeactivate}
      />
    </section>
  );
}
