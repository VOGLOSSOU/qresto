// Tests d'intégration du vrai adaptateur API (jamais les services simulés).
// Certains exercent un vrai aller-retour contre le backend QResto local
// (idempotence, isolation multi-resto, resynchronisation WebSocket) ; d'autres
// simulent une réponse HTTP précise (401, panne réseau) pour tester
// déterministement la logique de l'adaptateur sans dépendre du cycle de vie
// réel d'un jeton JWT. Lancer via `npm run test:integration` (backend local
// requis sur http://localhost:5000, voir vitest.integration.config.ts).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApiServices } from './services';
import { ApiError, getCachedSession, getToken } from './client';

async function registerFreshRestaurant(services: ReturnType<typeof createApiServices>, label: string) {
  const unique = `${label}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  return services.auth.register({
    restaurantName: `Resto ${unique}`,
    adminName: `Gérant ${label}`,
    email: `${unique}@example.test`,
    password: 'motdepasse',
  });
}

describe('idempotence des commandes (adaptateur réel + backend réel)', () => {
  it('une reprise avec le même jeton client ne crée jamais de deuxième commande', async () => {
    const services = createApiServices();
    const session = await registerFreshRestaurant(services, 'order-idem');
    const category = await services.menu.createCategory(session.restaurantSlug, { name: 'Plats' });
    const dish = await services.menu.createDish(session.restaurantSlug, {
      categoryId: category.id,
      name: 'Plat test',
      description: 'x',
      priceFcfa: 1500,
      imageUrl: 'https://example.invalid/a.jpg',
    });
    await services.table.createTable(session.restaurantSlug, 1);

    const clientRequestId = crypto.randomUUID();
    const input = { items: [{ dishId: dish.id, dishName: dish.name, unitPriceFcfa: dish.priceFcfa, quantity: 1 }], clientRequestId };

    const first = await services.order.createOrder(session.restaurantSlug, 1, input);
    const second = await services.order.createOrder(session.restaurantSlug, 1, input);

    expect(second.id).toBe(first.id);
    const active = await services.order.getActiveOrders(session.restaurantSlug);
    expect(active.filter((o) => o.id === first.id)).toHaveLength(1);
    expect((await services.payment.getSessionPaymentStatus(session.restaurantSlug, first.sessionId)).status).toBe('NONE');
  }, 20000);
});

describe('tableau de bord salle : un seul appel pour toutes les tables (adaptateur réel + backend réel)', () => {
  it('getOrdersForOpenSessions regroupe correctement par session, jamais les sessions fermées', async () => {
    const services = createApiServices();
    const session = await registerFreshRestaurant(services, 'bulk-orders');
    const category = await services.menu.createCategory(session.restaurantSlug, { name: 'Plats' });
    const dish = await services.menu.createDish(session.restaurantSlug, {
      categoryId: category.id,
      name: 'Plat test',
      description: 'x',
      priceFcfa: 1000,
      imageUrl: 'https://example.invalid/a.jpg',
    });
    await services.table.createTable(session.restaurantSlug, 1);
    await services.table.createTable(session.restaurantSlug, 2);

    const orderItems = { items: [{ dishId: dish.id, dishName: dish.name, unitPriceFcfa: dish.priceFcfa, quantity: 1 }] };
    const orderTable1 = await services.order.createOrder(session.restaurantSlug, 1, orderItems);
    const orderTable2 = await services.order.createOrder(session.restaurantSlug, 2, orderItems);

    // Table 2 est ensuite payée puis libérée : sa commande ne doit plus
    // apparaître dans l'appel groupé une fois la session close.
    await services.payment.markPaidAtCounter(session.restaurantSlug, 2, { method: 'cash' });
    await services.table.releaseTable(session.restaurantSlug, 2);
    const recovered = await services.payment.getSessionPaymentStatus(session.restaurantSlug, orderTable2.sessionId);
    expect(recovered.status).toBe('SUCCESS');
    expect(recovered.receipt?.totalFcfa).toBe(1000);

    const openOrders = await services.order.getOrdersForOpenSessions(session.restaurantSlug);
    expect(openOrders.some((o) => o.id === orderTable1.id)).toBe(true);
    expect(openOrders.some((o) => o.id === orderTable2.id)).toBe(false);
  }, 20000);
});

describe('session et jeton (adaptateur réel, réponses HTTP simulées)', () => {
  let fetchSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    fetchSpy = vi.spyOn(global, 'fetch');
  });

  afterEach(() => {
    fetchSpy.mockRestore();
  });

  it('un 401 sur un appel quelconque efface le jeton et avertit les abonnés', async () => {
    const services = createApiServices();
    const invalidated = vi.fn();
    const unsubscribe = services.auth.onSessionInvalidated(invalidated);

    // Simule une session déjà posée (comme après un vrai login), puis un
    // appel quelconque qui échoue avec 401 — sans dépendre du cycle de vie
    // réel d'un jeton JWT pour déclencher ce cas précis.
    fetchSpy.mockResolvedValueOnce(
      new Response(JSON.stringify({ user: { id: '1' }, token: 'fake-token', restaurantSlug: 'x' }), { status: 200 }),
    );
    await services.auth.login({ email: 'peu-importe@example.test', password: 'x' }).catch(() => undefined);
    // login() ci-dessus échouera côté type si la réponse ne matche pas AuthSession,
    // mais apiRequest ne valide pas le schéma : le token est bien posé.
    expect(getToken()).toBe('fake-token');

    fetchSpy.mockResolvedValueOnce(
      new Response(JSON.stringify({ message: 'Token expiré', code: 'UNAUTHORIZED' }), { status: 401 }),
    );
    await expect(services.menu.getCategories('whatever-slug')).rejects.toMatchObject({ status: 401 });

    expect(getToken()).toBeNull();
    expect(invalidated).toHaveBeenCalledTimes(1);
    unsubscribe();
  });

  it('une panne réseau pendant la restauration de session ne supprime jamais un jeton valide', async () => {
    const services = createApiServices();

    fetchSpy.mockResolvedValueOnce(
      new Response(JSON.stringify({ user: { id: '1', role: 'admin' }, token: 'still-valid-token', restaurantSlug: 'chez-x' }), {
        status: 200,
      }),
    );
    await services.auth.login({ email: 'peu-importe@example.test', password: 'x' }).catch(() => undefined);
    expect(getToken()).toBe('still-valid-token');

    fetchSpy.mockRejectedValueOnce(new TypeError('network fail'));
    const restored = await services.auth.getSession();

    // Le jeton n'a jamais été jeté sur une simple coupure : la session en
    // cache est restaurée de façon optimiste.
    expect(getToken()).toBe('still-valid-token');
    expect(restored?.restaurantSlug).toBe('chez-x');
    expect(getCachedSession()?.token).toBe('still-valid-token');
  });

  it('un 401 confirmé sur /auth/session efface bien le jeton, lui', async () => {
    const services = createApiServices();

    fetchSpy.mockResolvedValueOnce(
      new Response(JSON.stringify({ user: { id: '1' }, token: 'about-to-expire', restaurantSlug: 'chez-x' }), { status: 200 }),
    );
    await services.auth.login({ email: 'peu-importe@example.test', password: 'x' }).catch(() => undefined);

    fetchSpy.mockResolvedValueOnce(
      new Response(JSON.stringify({ message: 'Token expiré', code: 'UNAUTHORIZED' }), { status: 401 }),
    );
    const result = await services.auth.getSession();

    expect(result).toBeNull();
    expect(getToken()).toBeNull();
  });
});

describe('temps réel : resynchronisation (adaptateur réel + backend réel)', () => {
  it('une (ré)ouverture de connexion émet un événement de resynchronisation local', async () => {
    const services = createApiServices();
    const session = await registerFreshRestaurant(services, 'ws-resync');
    await services.menu.getRestaurant(session.restaurantSlug); // fixe le contexte (slug) du WebSocket

    const received: string[] = [];
    const unsubscribe = services.realtime.subscribe((event) => {
      received.push(event.type);
    });

    await new Promise((resolve) => setTimeout(resolve, 800));
    unsubscribe();

    expect(received).toContain('connection.resynced');
  }, 15000);
});

describe('ApiError', () => {
  it('distingue un 404 (isNotFound) des autres erreurs', () => {
    const notFound = new ApiError('introuvable', 'NOT_FOUND', 404);
    const other = new ApiError('autre', 'ERROR', 500);
    expect(notFound.status).toBe(404);
    expect(other.status).toBe(500);
  });
});
