import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createMockServices, setMockLatencyMs } from './services';
import { loadMockState, resetMockStorage, saveMockState } from './storage';

describe('mock services layer', () => {
  beforeEach(() => {
    setMockLatencyMs(0);
    resetMockStorage();
  });

  it('seeds Chez Awa with categories, dishes, 12 tables and 3 demo accounts', async () => {
    const svc = createMockServices();
    const restaurant = await svc.menu.getRestaurant('chez-awa');
    const categories = await svc.menu.getCategories('chez-awa');
    const dishes = await svc.menu.getDishes('chez-awa');
    const tables = await svc.table.getTables('chez-awa');
    const demos = svc.auth.getDemoAccounts();

    expect(restaurant?.name).toBe('Chez Awa');
    expect(restaurant?.slug).toBe('chez-awa');
    expect(categories.map((c) => c.name)).toEqual(['Plats', 'Boissons', 'Desserts']);
    expect(dishes.length).toBeGreaterThanOrEqual(6);
    expect(dishes.every((d) => d.imageUrl.length > 0)).toBe(true);
    expect(tables).toHaveLength(12);
    expect(tables[0].tableNumber).toBe(1);
    expect(tables[11].tableNumber).toBe(12);
    expect(demos.map((d) => d.role)).toEqual(['kitchen', 'staff', 'admin']);
  });

  it('authenticates valid staff, rejects wrong credentials, and blocks disabled accounts', async () => {
    const svc = createMockServices();

    const session = await svc.auth.login({
      email: 'cuisine@chezawa.bj',
      password: 'cuisine123',
    });
    expect(session.user.role).toBe('kitchen');
    expect(await svc.auth.getSession()).toMatchObject({
      user: { email: 'cuisine@chezawa.bj', role: 'kitchen' },
    });

    await svc.auth.logout();
    expect(await svc.auth.getSession()).toBeNull();

    await expect(
      svc.auth.login({ email: 'cuisine@chezawa.bj', password: 'wrong' }),
    ).rejects.toThrow('Email ou mot de passe incorrect.');

    const accounts = await svc.staff.getStaffAccounts('chez-awa');
    const kitchenAccount = accounts.find((a) => a.email === 'cuisine@chezawa.bj');
    expect(kitchenAccount).toBeDefined();

    await svc.staff.toggleStaffActive('chez-awa', kitchenAccount!.id);
    await expect(
      svc.auth.login({ email: 'cuisine@chezawa.bj', password: 'cuisine123' }),
    ).rejects.toThrow('Ce compte est désactivé. Contactez le gérant.');
  });

  it('publishes realtime events when menu availability changes', async () => {
    const svc = createMockServices();
    const listener = vi.fn();
    const unsubscribe = svc.realtime.subscribe(listener);

    const dishes = await svc.menu.getDishes('chez-awa');
    const firstDish = dishes[0];
    await svc.menu.toggleDishAvailability('chez-awa', firstDish.id);

    expect(listener).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'menu.updated',
        restaurantSlug: 'chez-awa',
      }),
    );

    unsubscribe();
  });

  it('creates, renumbers, and deletes free tables while blocking active sessions', async () => {
    const svc = createMockServices();

    const created = await svc.table.createTable('chez-awa', 15);
    expect(created.tableNumber).toBe(15);
    expect(created.status).toBe('free');

    await expect(svc.table.createTable('chez-awa', 15)).rejects.toThrow(
      'La table 15 existe déjà.',
    );
    await expect(svc.table.createTable('chez-awa', 0)).rejects.toThrow(
      'Le numéro de table doit être un entier entre 1 et 999.',
    );

    const renumbered = await svc.table.updateTableNumber('chez-awa', created.id, 20);
    expect(renumbered.tableNumber).toBe(20);
    await expect(svc.table.updateTableNumber('chez-awa', created.id, 1)).rejects.toThrow(
      'La table 1 existe déjà.',
    );

    // Open an active session on table 20
    const dishes = await svc.menu.getDishes('chez-awa');
    await svc.order.createOrder('chez-awa', 20, {
      items: [
        {
          dishId: dishes[0].id,
          dishName: dishes[0].name,
          unitPriceFcfa: dishes[0].priceFcfa,
          quantity: 1,
        },
      ],
    });

    await expect(svc.table.updateTableNumber('chez-awa', created.id, 21)).rejects.toThrow(
      'Impossible de renuméroter une table ayant une session active.',
    );
    await expect(svc.table.deleteTable('chez-awa', 20)).rejects.toThrow(
      'Impossible de supprimer une table ayant une session active.',
    );

    // Delete a free table succeeds
    await svc.table.deleteTable('chez-awa', 12);
    expect(await svc.table.getTable('chez-awa', 12)).toBeNull();
  });

  it('enforces unique emails when updating staff accounts and filters getDailyPayments to today', async () => {
    const svc = createMockServices();
    const accounts = await svc.staff.getStaffAccounts('chez-awa');
    const kitchen = accounts.find((a) => a.email === 'cuisine@chezawa.bj')!;

    await expect(
      svc.staff.updateStaffAccount('chez-awa', kitchen.id, {
        email: 'salle@chezawa.bj',
      }),
    ).rejects.toThrow('Un compte avec cet email existe déjà.');

    // Create one payment today and inject one payment from yesterday
    const dishes = await svc.menu.getDishes('chez-awa');
    await svc.order.createOrder('chez-awa', 1, {
      items: [
        {
          dishId: dishes[0].id,
          dishName: dishes[0].name,
          unitPriceFcfa: dishes[0].priceFcfa,
          quantity: 1,
        },
      ],
    });
    const todayPayment = await svc.payment.markPaidAtCounter('chez-awa', 1, {
      method: 'cash',
    });

    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const state = loadMockState();
    state.payments.push({
      id: 'pay-yesterday',
      sessionId: 'session-yesterday',
      restaurantId: state.restaurant.id,
      tableNumber: 4,
      reference: 'JQR-000001',
      channel: 'feexpay',
      operator: 'mtn_momo',
      subtotalFcfa: 5000,
      tipFcfa: 0,
      totalFcfa: 5000,
      paidAt: yesterday.toISOString(),
    });
    saveMockState(state);

    const dailyPayments = await svc.payment.getDailyPayments('chez-awa');
    expect(dailyPayments.map((p) => p.id)).toEqual([todayPayment.payment.id]);
  });
});
