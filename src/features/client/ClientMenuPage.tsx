import { ProductFooter } from '@/components/layout/ProductFooter';
import { orderSubmissionId, clearOrderSubmission } from './submissionStorage';
import { readSession, rememberSession, forgetPayment, forgetObservedSession } from './paymentStorage';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Badge,
  Button,
  EmptyState,
  JunaLogo,
  Skeleton,
  useNetworkStatus,
  useRegisterRetry,
  useToast,
} from '@/components/ui';
import { appConfig } from '@/config/env';
import { services } from '@/services';
import type {
  Category,
  Dish,
  Order,
  Payment,
  Receipt,
  Restaurant,
  RestaurantTable,
} from '@/types/domain';
import { formatFcfa } from '@/utils/format';
import { BillView } from './BillView';
import { CartSheet } from './CartSheet';
import {
  clearCart,
  createEmptyCart,
  getCartItemCount,
  getCartTotalFcfa,
  loadCart,
  saveCart,
  setCartItemQuantity,
  type CartState,
} from './cartStorage';
import { DishCard } from './DishCard';
import { clearReceipt, loadReceipt, saveReceipt } from './receiptStorage';
import { ReceiptView } from './ReceiptView';

type LoadErrorKind = 'restaurant_not_found' | 'table_not_found' | 'generic';
type ClientView = 'menu' | 'bill' | 'receipt';

function MenuSkeletonGrid() {
  return (
    <div aria-busy="true" aria-label="Chargement du menu" className="space-y-lg">
      <div className="flex gap-sm overflow-hidden">
        <Skeleton variant="card" className="h-10 w-20 rounded-full" />
        <Skeleton variant="card" className="h-10 w-24 rounded-full" />
        <Skeleton variant="card" className="h-10 w-28 rounded-full" />
        <Skeleton variant="card" className="h-10 w-24 rounded-full" />
      </div>
      <div className="grid grid-cols-1 gap-md md:grid-cols-2 md:gap-lg lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, index) => (
          <div
            key={index}
            className="flex gap-md rounded-lg border border-divider bg-surface p-md md:flex-col md:overflow-hidden md:p-0"
          >
            <Skeleton
              variant="card"
              className="aspect-[4/3] w-28 shrink-0 rounded-md md:w-full md:rounded-none"
            />
            <div className="flex flex-1 flex-col justify-between gap-sm md:p-lg">
              <div className="space-y-sm">
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-3.5 w-full" />
                <Skeleton className="h-3.5 w-2/3" />
              </div>
              <div className="flex items-center justify-between pt-sm">
                <Skeleton className="h-5 w-24" />
                <Skeleton variant="card" className="h-9 w-24" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ClientMenuPage() {
  const { slug = '', tableNumber: rawTableNumber = '' } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { reportServiceError, clearServiceError } = useNetworkStatus();

  const parsedTableNumber = useMemo(() => {
    if (!/^\d+$/.test(rawTableNumber)) return null;
    const value = Number.parseInt(rawTableNumber, 10);
    return Number.isInteger(value) && value > 0 ? value : null;
  }, [rawTableNumber]);

  const [isLoading, setIsLoading] = useState(true);
  const [errorKind, setErrorKind] = useState<LoadErrorKind | null>(null);
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [table, setTable] = useState<RestaurantTable | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');

  const [cart, setCart] = useState<CartState>(() =>
    parsedTableNumber !== null ? loadCart(slug, parsedTableNumber) : createEmptyCart(),
  );
  const [persistedReceipt, setPersistedReceipt] = useState<Receipt | null>(() =>
    parsedTableNumber !== null ? loadReceipt(slug, parsedTableNumber) : null,
  );
  const [activeView, setActiveView] = useState<ClientView>(() =>
    persistedReceipt ? 'receipt' : 'menu',
  );
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isSubmittingOrder, setIsSubmittingOrder] = useState(false);
  const [isRequestingBill, setIsRequestingBill] = useState(false);

  const lastObservedSessionIdRef = useRef<string | null>(null);

  const resetMenuData = useCallback((nextRestaurant: Restaurant | null) => {
    setRestaurant(nextRestaurant);
    setTable(null);
    setCategories([]);
    setDishes([]);
    setOrders([]);
  }, []);

  // Reload persisted cart & receipt whenever the target (slug, tableNumber) changes
  useEffect(() => {
    lastObservedSessionIdRef.current = parsedTableNumber === null ? null : readSession('observed', slug, parsedTableNumber);
    if (parsedTableNumber === null) {
      setCart(createEmptyCart());
      setPersistedReceipt(null);
      setActiveView('menu');
      return;
    }
    setCart(loadCart(slug, parsedTableNumber));
    const storedReceipt = loadReceipt(slug, parsedTableNumber);
    setPersistedReceipt(storedReceipt);
    setActiveView(storedReceipt ? 'receipt' : 'menu');
    setIsCartOpen(false);
  }, [slug, parsedTableNumber]);

  const revealReceipt = useCallback(
    (receipt: Receipt) => {
      lastObservedSessionIdRef.current = null;
      if (parsedTableNumber !== null) {
        forgetPayment(slug, parsedTableNumber);
        forgetObservedSession(slug, parsedTableNumber);
        saveReceipt(slug, parsedTableNumber, receipt);
      }
      setPersistedReceipt(receipt);
      setActiveView('receipt');
      setIsCartOpen(false);
    },
    [parsedTableNumber, slug],
  );

  const loadData = useCallback(
    async (options: { showSkeleton?: boolean } = {}) => {
      const showSkeleton = options.showSkeleton ?? false;
      if (showSkeleton) {
        setIsLoading(true);
        setErrorKind(null);
      }

      try {
        const foundRestaurant = await services.menu.getRestaurant(slug);
        if (!foundRestaurant) {
          resetMenuData(null);
          setErrorKind('restaurant_not_found');
          return;
        }

        if (parsedTableNumber === null) {
          resetMenuData(foundRestaurant);
          setErrorKind('table_not_found');
          return;
        }

        const [foundTable, loadedCategories, loadedDishes, loadedOrders] = await Promise.all([
          services.table.getTable(slug, parsedTableNumber),
          services.menu.getCategories(slug),
          services.menu.getDishes(slug),
          services.order.getOrdersForTable(slug, parsedTableNumber),
        ]);

        if (!foundTable) {
          resetMenuData(foundRestaurant);
          setErrorKind('table_not_found');
          return;
        }

        setRestaurant(foundRestaurant);
        setTable(foundTable);
        setCategories(loadedCategories);
        setDishes(loadedDishes);
        setOrders(loadedOrders);
        setErrorKind(null);
        clearServiceError();

        const pendingPaymentSession = readSession('payment', slug, parsedTableNumber)
          ?? ((foundTable.status === 'paid' || !foundTable.activeSessionId) ? readSession('observed', slug, parsedTableNumber) : null);
        if (pendingPaymentSession) {
          const result = await services.payment.getSessionPaymentStatus(slug, pendingPaymentSession);
          if (result.status === 'SUCCESS' && result.receipt) {
            revealReceipt(result.receipt);
            return;
          }
        }

        if (
          (foundTable.status === 'occupied' || foundTable.status === 'bill_requested') &&
          foundTable.activeSessionId
        ) {
          lastObservedSessionIdRef.current = foundTable.activeSessionId;
          rememberSession('observed', slug, parsedTableNumber, foundTable.activeSessionId);
        } else if (
          foundTable.status === 'paid' &&
          foundTable.activeSessionId &&
          lastObservedSessionIdRef.current === foundTable.activeSessionId
        ) {
          const sessionReceipt = await services.payment.getReceiptForSession(
            slug,
            foundTable.activeSessionId,
          );
          if (sessionReceipt) {
            revealReceipt(sessionReceipt);
          }
        }
      } catch (err) {
        const message =
          err instanceof Error && err.message.trim().length > 0
            ? err.message
            : 'Impossible de synchroniser le menu. Vérifiez votre connexion.';
        reportServiceError(message, () => loadData({ showSkeleton }));
        if (showSkeleton) {
          setErrorKind('generic');
        } else {
          showToast('Impossible de synchroniser le menu en temps réel.', 'error');
        }
      } finally {
        if (showSkeleton) {
          setIsLoading(false);
        }
      }
    },
    [
      clearServiceError,
      parsedTableNumber,
      reportServiceError,
      resetMenuData,
      revealReceipt,
      showToast,
      slug,
    ],
  );

  useRegisterRetry(() => loadData({ showSkeleton: false }));

  useEffect(() => {
    void loadData({ showSkeleton: true });
  }, [loadData]);

  useEffect(() => {
    const unsubscribe = services.realtime.subscribe((event) => {
      if (event.restaurantSlug !== slug) return;
      if (
        event.type === 'menu.updated' ||
        event.type === 'table.updated' ||
        event.type === 'order.created' ||
        event.type === 'order.updated' ||
        event.type === 'payment.completed' ||
        event.type === 'connection.resynced'
      ) {
        void loadData({ showSkeleton: false });
      }
    });
    return unsubscribe;
  }, [loadData, slug]);

  // Reset selected category if it no longer exists after a menu update
  useEffect(() => {
    if (
      selectedCategoryId !== 'all' &&
      !categories.some((category) => category.id === selectedCategoryId)
    ) {
      setSelectedCategoryId('all');
    }
  }, [categories, selectedCategoryId]);

  const dishById = useMemo(() => {
    const map = new Map<string, Dish>();
    for (const dish of dishes) {
      map.set(dish.id, dish);
    }
    return map;
  }, [dishes]);

  // Reconcile persisted cart lines against live catalog names & prices
  const hydratedCartItems = useMemo(
    () =>
      cart.items.map((item) => {
        const liveDish = dishById.get(item.dishId);
        if (!liveDish) return item;
        return {
          ...item,
          dishName: liveDish.name,
          unitPriceFcfa: liveDish.priceFcfa,
        };
      }),
    [cart.items, dishById],
  );

  // Flag dishes that are out of stock OR were deleted from the live catalog
  const unavailableDishIds = useMemo(() => {
    const set = new Set<string>();
    for (const dish of dishes) {
      if (!dish.available) {
        set.add(dish.id);
      }
    }
    for (const item of cart.items) {
      if (!dishById.has(item.dishId)) {
        set.add(item.dishId);
      }
    }
    return set;
  }, [cart.items, dishById, dishes]);

  const quantityByDishId = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of hydratedCartItems) {
      map.set(item.dishId, item.quantity);
    }
    return map;
  }, [hydratedCartItems]);

  const updateCart = useCallback(
    (updater: (prev: CartState) => CartState) => {
      setCart((prev) => {
        const next = updater(prev);
        if (parsedTableNumber !== null) {
          saveCart(slug, parsedTableNumber, next);
        }
        return next;
      });
    },
    [parsedTableNumber, slug],
  );

  const handleDishQuantityChange = useCallback(
    (dish: Dish, nextQuantity: number) => {
      updateCart((prev) => ({
        ...prev,
        items: setCartItemQuantity(
          prev.items,
          {
            dishId: dish.id,
            dishName: dish.name,
            unitPriceFcfa: dish.priceFcfa,
          },
          nextQuantity,
        ),
      }));
    },
    [updateCart],
  );

  const handleCartSheetQuantityChange = useCallback(
    (dishId: string, nextQuantity: number) => {
      const catalogDish = dishById.get(dishId);
      updateCart((prev) => {
        const existing = prev.items.find((item) => item.dishId === dishId);
        if (!existing && !catalogDish) return prev;
        return {
          ...prev,
          items: setCartItemQuantity(
            prev.items,
            {
              dishId,
              dishName: catalogDish?.name ?? existing?.dishName ?? '',
              unitPriceFcfa: catalogDish?.priceFcfa ?? existing?.unitPriceFcfa ?? 0,
            },
            nextQuantity,
          ),
        };
      });
    },
    [dishById, updateCart],
  );

  const handleKitchenNoteChange = useCallback(
    (note: string) => {
      updateCart((prev) => ({
        ...prev,
        kitchenNote: note,
      }));
    },
    [updateCart],
  );

  const submitOrderRef = useRef<() => Promise<void>>(async () => undefined);

  const handleSubmitOrder = useCallback(async () => {
    if (parsedTableNumber === null || hydratedCartItems.length === 0 || isSubmittingOrder) return;
    let clientRequestId: string | undefined;
    setIsSubmittingOrder(true);
    try {
      clientRequestId = orderSubmissionId(slug, parsedTableNumber, hydratedCartItems, cart.kitchenNote);
      const created = await services.order.createOrder(slug, parsedTableNumber, {
        items: hydratedCartItems,
        kitchenNote: cart.kitchenNote.trim() || undefined,
        clientRequestId,
      });
      clearOrderSubmission(slug, parsedTableNumber, clientRequestId);
      lastObservedSessionIdRef.current = created.sessionId;
      rememberSession('observed', slug, parsedTableNumber, created.sessionId);
      clearCart(slug, parsedTableNumber);
      clearReceipt(slug, parsedTableNumber);
      setPersistedReceipt(null);
      setCart(createEmptyCart());
      setIsCartOpen(false);
      clearServiceError();
      showToast(`Tournée ${created.orderNumber} envoyée en cuisine !`, 'success');
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Impossible d'envoyer la tournée en cuisine.";
      showToast(message, 'error');
      reportServiceError(message, () => submitOrderRef.current());
    } finally {
      setIsSubmittingOrder(false);
    }
  }, [
    cart.kitchenNote,
    clearServiceError,
    hydratedCartItems,
    isSubmittingOrder,
    parsedTableNumber,
    reportServiceError,
    showToast,
    slug,
  ]);

  useEffect(() => {
    submitOrderRef.current = handleSubmitOrder;
  }, [handleSubmitOrder]);

  const handleRequestCounterBill = useCallback(async () => {
    if (parsedTableNumber === null || isRequestingBill) return;
    setIsRequestingBill(true);
    try {
      const updatedTable = await services.table.requestBill(slug, parsedTableNumber);
      setTable(updatedTable);
      clearServiceError();
      showToast('Addition demandée : un serveur arrive à votre table.', 'success');
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Impossible de demander l'addition en caisse.";
      showToast(message, 'error');
      reportServiceError(message, handleRequestCounterBill);
    } finally {
      setIsRequestingBill(false);
    }
  }, [
    clearServiceError,
    isRequestingBill,
    parsedTableNumber,
    reportServiceError,
    showToast,
    slug,
  ]);

  const handleFeexPaySuccess = useCallback(
    (result: { payment: Payment; receipt: Receipt }) => {
      revealReceipt(result.receipt);
      showToast('Paiement confirmé ! Voici votre reçu numérique.', 'success');
    },
    [revealReceipt, showToast],
  );

  const categoryPills = useMemo(
    () => [{ id: 'all', name: 'Tous' }, ...categories.map((c) => ({ id: c.id, name: c.name }))],
    [categories],
  );

  const visibleSections = useMemo(() => {
    const targetCategories =
      selectedCategoryId === 'all'
        ? categories
        : categories.filter((category) => category.id === selectedCategoryId);

    return targetCategories
      .map((category) => ({
        category,
        dishes: dishes.filter((dish) => dish.categoryId === category.id),
      }))
      .filter((section) => section.dishes.length > 0);
  }, [categories, dishes, selectedCategoryId]);

  const activeOrderCount = useMemo(
    () => orders.filter((order) => order.status !== 'cancelled').length,
    [orders],
  );

  const cartItemCount = useMemo(() => getCartItemCount(hydratedCartItems), [hydratedCartItems]);
  const cartTotalFcfa = useMemo(() => getCartTotalFcfa(hydratedCartItems), [hydratedCartItems]);
  const isTablePaid = table?.status === 'paid';
  const showMenuContent = !isLoading && errorKind === null && table !== null;

  let renderedCardIndex = 0;

  return (
    <div className={`qr-client min-h-dvh bg-background ${showMenuContent && activeView === 'menu' && cartItemCount > 0 ? 'pb-28' : ''} print:h-auto print:min-h-0 print:bg-white print:pb-0`}>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-lg focus:py-sm focus:text-label-large focus:text-text-on-primary focus:shadow-lg"
      >
        Aller au contenu principal
      </a>
      <header className="qr-client-header no-print sticky top-0 z-30">
        <div className="qr-client-header-inner">
          <JunaLogo
            size={32}
            showWordmark
            className="qr-client-brand"
            titleClassName="text-sm sm:text-base"
          />
          {parsedTableNumber !== null && (
            <div className="qr-client-header-actions">
              {showMenuContent && activeView === 'menu' && persistedReceipt && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setActiveView('receipt')}
                  className="!h-10 !min-h-[40px] !min-w-0 whitespace-nowrap !px-2.5 !text-xs sm:!h-9 sm:!min-h-[36px] sm:!px-3.5 sm:!text-sm"
                >
                  Mon reçu
                </Button>
              )}
              {showMenuContent && activeView === 'menu' && !isTablePaid && (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setActiveView('bill')}
                  className="!h-10 !min-h-[40px] !min-w-0 whitespace-nowrap !px-2.5 !text-xs sm:!h-9 sm:!min-h-[36px] sm:!px-3.5 sm:!text-sm"
                >
                  <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                    <span>Ma note</span>
                    {activeOrderCount > 0 && (
                      <span className="qr-client-order-count"><Badge variant="success">
                        {activeOrderCount} {activeOrderCount > 1 ? 'tournées' : 'tournée'}
                      </Badge></span>
                    )}
                  </span>
                </Button>
              )}
              <span className="qr-client-table">
                Table {parsedTableNumber}
              </span>
            </div>
          )}
        </div>
      </header>

      <main id="main-content" tabIndex={-1} className="qr-client-main print:max-w-none print:p-0">
        {isLoading ? (
          <MenuSkeletonGrid />
        ) : errorKind === 'restaurant_not_found' ? (
          <EmptyState
            title="Restaurant introuvable"
            description={`Aucun restaurant ne correspond au code « ${slug} ». Vérifiez le code QR sur votre table ou ouvrez le restaurant par défaut.`}
            action={
              <Button
                variant="primary"
                onClick={() => navigate(`/r/${appConfig.defaultRestaurantSlug}/t/1`)}
              >
                Ouvrir Chez Awa (Table 1)
              </Button>
            }
          />
        ) : errorKind === 'table_not_found' ? (
          <EmptyState
            title="Table introuvable"
            description={`La table « ${rawTableNumber} » n'existe pas chez ${restaurant?.name ?? 'ce restaurant'}. Vérifiez le numéro sur le chevalet de votre table.`}
            action={
              <Button
                variant="primary"
                onClick={() =>
                  navigate(`/r/${restaurant?.slug ?? appConfig.defaultRestaurantSlug}/t/1`)
                }
              >
                Ouvrir la table 1
              </Button>
            }
          />
        ) : errorKind === 'generic' ? (
          <EmptyState
            title="Impossible de charger le menu"
            description="Une erreur s'est produite lors du chargement de la carte. Veuillez réessayer."
            action={
              <Button variant="primary" onClick={() => void loadData({ showSkeleton: true })}>
                Réessayer
              </Button>
            }
          />
        ) : activeView === 'receipt' && persistedReceipt ? (
          <ReceiptView
            receipt={persistedReceipt}
            tableStatus={table?.status}
            onBackToMenu={() => setActiveView('menu')}
          />
        ) : activeView === 'bill' && table && parsedTableNumber !== null ? (
          <BillView
            slug={slug}
            tableNumber={parsedTableNumber}
            sessionId={table.activeSessionId ?? undefined}
            tableStatus={table.status}
            orders={orders}
            isRequestingBill={isRequestingBill}
            onBackToMenu={() => setActiveView('menu')}
            onRequestCounterBill={() => void handleRequestCounterBill()}
            onFeexPaySuccess={handleFeexPaySuccess}
            onCheckPaymentStatus={() => void loadData({ showSkeleton: false })}
          />
        ) : (
          <div className="space-y-xl">
            <section className="qr-client-welcome" aria-labelledby="restaurant-welcome">
              <div><span className="qr-page-eyebrow">BIENVENUE À VOTRE TABLE</span>
                <h1 id="restaurant-welcome">{restaurant?.name ?? 'À la carte'}</h1>
                <p>Prenez le temps de choisir. Vos envies partent en cuisine, votre note reste à portée de main.</p>
              </div>
              <ol aria-label="Comment commander">
                <li><span>01</span><b>Choisissez</b>Composez votre panier.</li>
                <li><span>02</span><b>Envoyez</b>Validez votre tournée.</li>
                <li><span>03</span><b>Réglez</b>Retrouvez votre addition dans « Ma note ».</li>
              </ol>
            </section>
            {isTablePaid && (
              <div
                role="status"
                className="rounded-lg border border-warning bg-warning/15 px-lg py-md text-body-medium text-text-primary"
              >
                Cette table est déjà payée. Veuillez patienter le temps que le serveur la libère
                avant d&apos;envoyer une nouvelle tournée.
              </div>
            )}

            <nav aria-label="Catégories du menu" className="qr-client-categories overflow-x-auto">
              <div className="flex items-center gap-sm">
                {categoryPills.map((pill) => {
                  const isActive = selectedCategoryId === pill.id;
                  return (
                    <button
                      key={pill.id}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => setSelectedCategoryId(pill.id)}
                      className={[
                        'min-h-[44px] shrink-0 rounded-full px-lg py-sm text-label-large transition-colors sm:min-h-[38px]',
                        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2',
                        isActive
                          ? 'bg-primary text-text-on-primary shadow-sm'
                          : 'border border-border bg-surface text-text-primary hover:bg-primary-surface hover:text-primary',
                      ].join(' ')}
                    >
                      {pill.name}
                    </button>
                  );
                })}
              </div>
            </nav>

            {visibleSections.length === 0 ? (
              <EmptyState
                title="Aucun plat disponible"
                description="Aucun plat n'est encore enregistré dans cette catégorie."
              />
            ) : (
              <div className="space-y-xxl">
                {visibleSections.map(({ category, dishes: sectionDishes }) => (
                  <section
                    key={category.id}
                    aria-labelledby={`cat-${category.id}`}
                    className="space-y-md"
                  >
                    <div className="qr-client-section-heading">
                      <h2 id={`cat-${category.id}`} className="text-headline-medium text-text-primary">{category.name}</h2>
                      <span>{sectionDishes.length} choix</span>
                    </div>
                    <div className="grid grid-cols-1 gap-md md:grid-cols-2 md:gap-lg lg:grid-cols-3">
                      {sectionDishes.map((dish) => {
                        const isPriority = renderedCardIndex < 2;
                        renderedCardIndex += 1;
                        return (
                          <DishCard
                            key={dish.id}
                            dish={dish}
                            quantity={quantityByDishId.get(dish.id) ?? 0}
                            onChangeQuantity={(nextQty) => handleDishQuantityChange(dish, nextQty)}
                            isPriority={isPriority}
                            orderingDisabled={isTablePaid}
                          />
                        );
                      })}
                    </div>
                  </section>
                ))}
              </div>
            )}
          </div>
        )}
      </main>
      <ProductFooter />

      {showMenuContent && activeView === 'menu' && cartItemCount > 0 && (
        <div
          role="region"
          aria-label="Panier en cours"
          className="qr-client-cart no-print fixed inset-x-0 bottom-0 z-40 border-t border-divider bg-surface/95 px-lg py-md shadow-lg backdrop-blur-sm"
        >
          <div className="mx-auto flex max-w-content items-center justify-between gap-md">
            <div className="min-w-0">
              <p className="text-body-small text-text-secondary">
                {cartItemCount} {cartItemCount > 1 ? 'articles' : 'article'}
              </p>
              <p className="text-title-large font-bold text-accent">
                {formatFcfa(cartTotalFcfa)}
              </p>
            </div>
            <Button variant="primary" size="lg" onClick={() => setIsCartOpen(true)}>
              Voir le panier
            </Button>
          </div>
        </div>
      )}

      {showMenuContent && parsedTableNumber !== null && (
        <CartSheet
          isOpen={isCartOpen}
          onClose={() => setIsCartOpen(false)}
          tableNumber={parsedTableNumber}
          items={hydratedCartItems}
          kitchenNote={cart.kitchenNote}
          unavailableDishIds={unavailableDishIds}
          isSubmitting={isSubmittingOrder}
          orderingDisabled={isTablePaid}
          onChangeQuantity={handleCartSheetQuantityChange}
          onChangeKitchenNote={handleKitchenNoteChange}
          onSubmitOrder={() => void handleSubmitOrder()}
        />
      )}
    </div>
  );
}
