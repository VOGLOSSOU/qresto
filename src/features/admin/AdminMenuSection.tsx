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
import { services } from '@/services';
import type { Category, Dish } from '@/types/domain';
import { formatFcfa } from '@/utils/format';
import { CategoryFormModal } from './CategoryFormModal';
import { DeleteCategoryModal } from './DeleteCategoryModal';
import { DeleteDishModal } from './DeleteDishModal';
import { DishFormModal, type DishFormSubmitPayload } from './DishFormModal';

function MenuAdminSkeleton() {
  return (
    <div aria-busy="true" aria-label="Chargement de la gestion du menu" className="space-y-xl">
      <div className="rounded-lg border border-border bg-surface p-xl shadow-sm space-y-md">
        <Skeleton className="h-6 w-40" />
        <Skeleton variant="card" className="h-14 w-full" />
        <Skeleton variant="card" className="h-14 w-full" />
        <Skeleton variant="card" className="h-14 w-full" />
      </div>
      <div className="rounded-lg border border-border bg-surface p-xl shadow-sm space-y-md">
        <Skeleton className="h-6 w-32" />
        <Skeleton variant="card" className="h-24 w-full" />
        <Skeleton variant="card" className="h-24 w-full" />
      </div>
    </div>
  );
}

export function AdminMenuSection() {
  const { session } = useAuth();
  const restaurantSlug = session?.restaurantSlug ?? appConfig.defaultRestaurantSlug;
  const { showToast } = useToast();
  const { reportServiceError, clearServiceError } = useNetworkStatus();

  const [categories, setCategories] = useState<Category[]>([]);
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Category CRUD state
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [isSavingCategory, setIsSavingCategory] = useState(false);
  const [reorderingCategoryId, setReorderingCategoryId] = useState<string | null>(null);
  const [categoryToDelete, setCategoryToDelete] = useState<Category | null>(null);
  const [isDeletingCategory, setIsDeletingCategory] = useState(false);

  // Dish CRUD state
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('all');
  const [isDishModalOpen, setIsDishModalOpen] = useState(false);
  const [editingDish, setEditingDish] = useState<Dish | null>(null);
  const [isSavingDish, setIsSavingDish] = useState(false);
  const [dishToDelete, setDishToDelete] = useState<Dish | null>(null);
  const [isDeletingDish, setIsDeletingDish] = useState(false);
  const [togglingDishIds, setTogglingDishIds] = useState<Set<string>>(() => new Set());

  const isMountedRef = useRef(true);
  const requestSeqRef = useRef(0);

  const loadMenuData = useCallback(async () => {
    const seq = ++requestSeqRef.current;
    try {
      const [loadedCategories, loadedDishes] = await Promise.all([
        services.menu.getCategories(restaurantSlug),
        services.menu.getDishes(restaurantSlug),
      ]);
      if (!isMountedRef.current || seq !== requestSeqRef.current) return;
      setCategories(loadedCategories);
      setDishes(loadedDishes);
      setLoadError(null);
      clearServiceError();
    } catch (err) {
      if (!isMountedRef.current || seq !== requestSeqRef.current) return;
      const message =
        err instanceof Error ? err.message : 'Impossible de charger le menu du restaurant.';
      setLoadError(message);
      reportServiceError(message, loadMenuData);
    } finally {
      if (isMountedRef.current && seq === requestSeqRef.current) {
        setIsLoading(false);
      }
    }
  }, [clearServiceError, reportServiceError, restaurantSlug]);

  useRegisterRetry(loadMenuData);

  useEffect(() => {
    isMountedRef.current = true;
    void loadMenuData();
    const unsubscribe = services.realtime.subscribe((event) => {
      if (event.restaurantSlug !== restaurantSlug) return;
      if (event.type === 'menu.updated' || event.type === 'connection.resynced') {
        void loadMenuData();
      }
    });
    return () => {
      isMountedRef.current = false;
      unsubscribe();
    };
  }, [loadMenuData, restaurantSlug]);

  // Reset category filter if selected category was deleted
  useEffect(() => {
    if (
      selectedCategoryFilter !== 'all' &&
      !categories.some((category) => category.id === selectedCategoryFilter)
    ) {
      setSelectedCategoryFilter('all');
    }
  }, [categories, selectedCategoryFilter]);

  const categoryNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const category of categories) {
      map.set(category.id, category.name);
    }
    return map;
  }, [categories]);

  const dishCountByCategoryId = useMemo(() => {
    const counts = new Map<string, number>();
    for (const dish of dishes) {
      counts.set(dish.categoryId, (counts.get(dish.categoryId) ?? 0) + 1);
    }
    return counts;
  }, [dishes]);

  const visibleDishes = useMemo(() => {
    if (selectedCategoryFilter === 'all') return dishes;
    return dishes.filter((dish) => dish.categoryId === selectedCategoryFilter);
  }, [dishes, selectedCategoryFilter]);

  const handleOpenCreateCategory = () => {
    setEditingCategory(null);
    setIsCategoryModalOpen(true);
  };

  const handleOpenEditCategory = (category: Category) => {
    setEditingCategory(category);
    setIsCategoryModalOpen(true);
  };

  const handleSubmitCategory = async (name: string) => {
    setIsSavingCategory(true);
    try {
      if (editingCategory) {
        await services.menu.updateCategory(restaurantSlug, editingCategory.id, { name });
        showToast(`Catégorie renommée en « ${name} ».`, 'success');
      } else {
        await services.menu.createCategory(restaurantSlug, { name });
        showToast(`Catégorie « ${name} » ajoutée.`, 'success');
      }
      setIsCategoryModalOpen(false);
      setEditingCategory(null);
      await loadMenuData();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Impossible d'enregistrer la catégorie.",
        'error',
      );
    } finally {
      setIsSavingCategory(false);
    }
  };

  const handleMoveCategory = async (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= categories.length) return;

    const current = categories[index];
    const neighbor = categories[targetIndex];
    setReorderingCategoryId(current.id);

    try {
      await services.menu.updateCategory(restaurantSlug, current.id, {
        position: neighbor.position,
      });
      await services.menu.updateCategory(restaurantSlug, neighbor.id, {
        position: current.position,
      });
      showToast('Ordre des catégories mis à jour.', 'success');
      await loadMenuData();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Impossible de réordonner les catégories.',
        'error',
      );
    } finally {
      setReorderingCategoryId(null);
    }
  };

  const handleConfirmDeleteCategory = async () => {
    if (!categoryToDelete) return;
    setIsDeletingCategory(true);
    try {
      await services.menu.deleteCategory(restaurantSlug, categoryToDelete.id);
      showToast(`Catégorie « ${categoryToDelete.name} » supprimée.`, 'success');
      setCategoryToDelete(null);
      await loadMenuData();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Impossible de supprimer la catégorie.',
        'error',
      );
    } finally {
      setIsDeletingCategory(false);
    }
  };

  const handleOpenCreateDish = () => {
    setEditingDish(null);
    setIsDishModalOpen(true);
  };

  const handleOpenEditDish = (dish: Dish) => {
    setEditingDish(dish);
    setIsDishModalOpen(true);
  };

  const handleSubmitDish = async (payload: DishFormSubmitPayload) => {
    setIsSavingDish(true);
    try {
      if (editingDish) {
        await services.menu.updateDish(restaurantSlug, editingDish.id, payload);
        showToast(`Plat « ${payload.name} » mis à jour.`, 'success');
      } else {
        await services.menu.createDish(restaurantSlug, {
          ...payload,
          available: true,
        });
        showToast(`Plat « ${payload.name} » ajouté.`, 'success');
      }
      setIsDishModalOpen(false);
      setEditingDish(null);
      await loadMenuData();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Impossible d'enregistrer le plat.",
        'error',
      );
    } finally {
      setIsSavingDish(false);
    }
  };

  const handleToggleDishAvailability = async (dish: Dish) => {
    setTogglingDishIds((prev) => new Set(prev).add(dish.id));
    try {
      const updated = await services.menu.toggleDishAvailability(restaurantSlug, dish.id);
      showToast(
        updated.available
          ? `« ${updated.name} » marqué disponible.`
          : `« ${updated.name} » marqué épuisé.`,
        'success',
      );
      await loadMenuData();
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : 'Impossible de mettre à jour la disponibilité.',
        'error',
      );
    } finally {
      setTogglingDishIds((prev) => {
        const next = new Set(prev);
        next.delete(dish.id);
        return next;
      });
    }
  };

  const handleConfirmDeleteDish = async () => {
    if (!dishToDelete) return;
    setIsDeletingDish(true);
    try {
      await services.menu.deleteDish(restaurantSlug, dishToDelete.id);
      showToast(`Plat « ${dishToDelete.name} » supprimé.`, 'success');
      setDishToDelete(null);
      await loadMenuData();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Impossible de supprimer le plat.',
        'error',
      );
    } finally {
      setIsDeletingDish(false);
    }
  };

  return (
    <section className="space-y-xl">
      <div className="flex flex-wrap items-center justify-between gap-md">
        <div>
          <h2 className="text-headline-medium text-text-primary">Gestion du menu</h2>
          <p className="mt-xs text-body-medium text-text-secondary">
            Organisez vos catégories, mettez à jour vos plats et gérez les ruptures en temps réel.
          </p>
        </div>
      </div>

      {isLoading ? (
        <MenuAdminSkeleton />
      ) : loadError ? (
        <EmptyState
          title="Chargement impossible"
          description={loadError}
          action={
            <Button variant="primary" onClick={() => void loadMenuData()}>
              Réessayer
            </Button>
          }
        />
      ) : (
        <div className="space-y-xl">
          {/* Categories Management Card */}
          <div className="rounded-lg border border-border bg-surface p-lg shadow-sm sm:p-xl">
            <div className="mb-lg flex flex-wrap items-center justify-between gap-md">
              <div className="flex items-center gap-sm">
                <h3 className="text-title-large text-text-primary">Catégories</h3>
                <Badge variant="neutral">{categories.length}</Badge>
              </div>
              <Button variant="secondary" size="sm" onClick={handleOpenCreateCategory}>
                Ajouter une catégorie
              </Button>
            </div>

            {categories.length === 0 ? (
              <EmptyState
                title="Aucune catégorie"
                description="Créez votre première catégorie (ex. Plats, Boissons, Desserts) pour organiser votre carte."
                action={
                  <Button variant="primary" onClick={handleOpenCreateCategory}>
                    Ajouter une catégorie
                  </Button>
                }
              />
            ) : (
              <ol aria-label="Liste des catégories" className="divide-y divide-divider">
                {categories.map((category, index) => {
                  const dishCount = dishCountByCategoryId.get(category.id) ?? 0;
                  const isReordering = reorderingCategoryId !== null;

                  return (
                    <li
                      key={category.id}
                      data-category-name={category.name}
                      className="flex flex-wrap items-center justify-between gap-md py-md first:pt-0 last:pb-0"
                    >
                      <div className="flex min-w-0 items-center gap-md">
                        <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-surface-grey text-label-large text-text-secondary">
                          {index + 1}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-title-medium font-semibold text-text-primary">
                            {category.name}
                          </p>
                          <p className="text-body-small text-text-secondary">
                            {dishCount === 0
                              ? 'Aucun plat'
                              : `${dishCount} ${dishCount > 1 ? 'plats' : 'plat'}`}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-xs">
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={index === 0 || isReordering}
                          aria-label={`Monter ${category.name}`}
                          onClick={() => void handleMoveCategory(index, -1)}
                        >
                          ↑
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={index === categories.length - 1 || isReordering}
                          aria-label={`Descendre ${category.name}`}
                          onClick={() => void handleMoveCategory(index, 1)}
                        >
                          ↓
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          aria-label={`Renommer ${category.name}`}
                          onClick={() => handleOpenEditCategory(category)}
                        >
                          Renommer
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-error hover:bg-error/10"
                          aria-label={`Supprimer ${category.name}`}
                          onClick={() => setCategoryToDelete(category)}
                        >
                          Supprimer
                        </Button>
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </div>

          {/* Dishes Management Card */}
          <div className="rounded-lg border border-border bg-surface p-lg shadow-sm sm:p-xl">
            <div className="mb-lg flex flex-wrap items-center justify-between gap-md">
              <div className="flex items-center gap-sm">
                <h3 className="text-title-large text-text-primary">Plats</h3>
                <Badge variant="neutral">{dishes.length}</Badge>
              </div>
              <Button
                variant="primary"
                size="sm"
                disabled={categories.length === 0}
                onClick={handleOpenCreateDish}
              >
                Ajouter un plat
              </Button>
            </div>

            {categories.length > 0 && (
              <div
                role="group"
                aria-label="Filtrer les plats par catégorie"
                className="mb-lg flex flex-wrap gap-xs"
              >
                <button
                  type="button"
                  onClick={() => setSelectedCategoryFilter('all')}
                  aria-pressed={selectedCategoryFilter === 'all'}
                  className={[
                    'min-h-[44px] rounded-full px-md py-xs text-body-small font-semibold transition-colors duration-200 sm:min-h-[36px]',
                    selectedCategoryFilter === 'all'
                      ? 'bg-primary text-text-on-primary'
                      : 'bg-surface-grey text-text-secondary hover:text-text-primary',
                  ].join(' ')}
                >
                  Tous ({dishes.length})
                </button>
                {categories.map((category) => {
                  const count = dishCountByCategoryId.get(category.id) ?? 0;
                  const isActive = selectedCategoryFilter === category.id;
                  return (
                    <button
                      key={category.id}
                      type="button"
                      onClick={() => setSelectedCategoryFilter(category.id)}
                      aria-pressed={isActive}
                      className={[
                        'min-h-[44px] rounded-full px-md py-xs text-body-small font-semibold transition-colors duration-200 sm:min-h-[36px]',
                        isActive
                          ? 'bg-primary text-text-on-primary'
                          : 'bg-surface-grey text-text-secondary hover:text-text-primary',
                      ].join(' ')}
                    >
                      {category.name} ({count})
                    </button>
                  );
                })}
              </div>
            )}

            {visibleDishes.length === 0 ? (
              <EmptyState
                title="Aucun plat dans cette vue"
                description={
                  categories.length === 0
                    ? "Ajoutez d'abord une catégorie pour pouvoir créer vos premiers plats."
                    : 'Ajoutez un plat à votre carte pour le rendre visible aux clients.'
                }
                action={
                  categories.length > 0 ? (
                    <Button variant="primary" onClick={handleOpenCreateDish}>
                      Ajouter un plat
                    </Button>
                  ) : undefined
                }
              />
            ) : (
              <ul aria-label="Liste des plats" className="divide-y divide-divider">
                {visibleDishes.map((dish) => {
                  const isToggling = togglingDishIds.has(dish.id);
                  const categoryName = categoryNameById.get(dish.categoryId) ?? 'Sans catégorie';

                  return (
                    <li
                      key={dish.id}
                      className="flex flex-col gap-md py-lg first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex min-w-0 flex-1 items-start gap-md">
                        <div className="aspect-[4/3] w-24 shrink-0 overflow-hidden rounded-md bg-surface-grey">
                          <img
                            src={dish.imageUrl}
                            alt={dish.name}
                            className={[
                              'h-full w-full object-cover',
                              dish.available ? '' : 'grayscale opacity-70',
                            ]
                              .filter(Boolean)
                              .join(' ')}
                          />
                        </div>

                        <div className="min-w-0 flex-1 space-y-xs">
                          <div className="flex flex-wrap items-center gap-sm">
                            <p className="truncate text-title-medium font-semibold text-text-primary">
                              {dish.name}
                            </p>
                            <Badge variant="neutral">{categoryName}</Badge>
                          </div>
                          <p className="line-clamp-2 text-body-small text-text-secondary">
                            {dish.description}
                          </p>
                          <p className="text-label-large font-semibold text-accent-accessible">
                            {formatFcfa(dish.priceFcfa)}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-md sm:justify-end">
                        <label
                          htmlFor={`dish-availability-${dish.id}`}
                          className="inline-flex min-h-[44px] cursor-pointer items-center gap-sm rounded-lg border border-divider bg-background px-md py-xs"
                        >
                          <input
                            id={`dish-availability-${dish.id}`}
                            type="checkbox"
                            role="switch"
                            {...({ switch: '' } as Record<string, string>)}
                            aria-label={`Disponibilité de ${dish.name}`}
                            aria-checked={dish.available}
                            checked={dish.available}
                            disabled={isToggling}
                            onChange={() => void handleToggleDishAvailability(dish)}
                            className="h-5 w-5"
                          />
                          <Badge variant={dish.available ? 'success' : 'neutral'}>
                            {dish.available ? 'Disponible' : 'Épuisé'}
                          </Badge>
                        </label>

                        <div className="flex items-center gap-xs">
                          <Button
                            variant="outline"
                            size="sm"
                            aria-label={`Modifier ${dish.name}`}
                            onClick={() => handleOpenEditDish(dish)}
                          >
                            Modifier
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-error hover:bg-error/10"
                            aria-label={`Supprimer ${dish.name}`}
                            onClick={() => setDishToDelete(dish)}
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
          </div>
        </div>
      )}

      <CategoryFormModal
        isOpen={isCategoryModalOpen}
        onClose={() => {
          if (!isSavingCategory) {
            setIsCategoryModalOpen(false);
            setEditingCategory(null);
          }
        }}
        existingCategories={categories}
        editingCategory={editingCategory}
        isSubmitting={isSavingCategory}
        onSubmit={handleSubmitCategory}
      />

      <DeleteCategoryModal
        category={categoryToDelete}
        dishCount={categoryToDelete ? dishCountByCategoryId.get(categoryToDelete.id) ?? 0 : 0}
        isDeleting={isDeletingCategory}
        onClose={() => {
          if (!isDeletingCategory) {
            setCategoryToDelete(null);
          }
        }}
        onConfirm={handleConfirmDeleteCategory}
      />

      <DishFormModal
        isOpen={isDishModalOpen}
        onClose={() => {
          if (!isSavingDish) {
            setIsDishModalOpen(false);
            setEditingDish(null);
          }
        }}
        categories={categories}
        editingDish={editingDish}
        isSubmitting={isSavingDish}
        onSubmit={handleSubmitDish}
      />

      <DeleteDishModal
        dish={dishToDelete}
        isDeleting={isDeletingDish}
        onClose={() => {
          if (!isDeletingDish) {
            setDishToDelete(null);
          }
        }}
        onConfirm={handleConfirmDeleteDish}
      />
    </section>
  );
}
