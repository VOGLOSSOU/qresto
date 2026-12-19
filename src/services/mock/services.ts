import { appConfig } from '@/config/env';
import { canCancelOrder } from '@/domain/stateMachine';
import { compressImageFileToDataUrl } from '@/utils/imageCompression';
import type {
  AuthSession,
  Category,
  Dish,
  Order,
  OrderStatus,
  Payment,
  Receipt,
  RestaurantTable,
  StaffAccount,
} from '@/types/domain';
import type {
  AuthService,
  CashPaymentInput,
  CreateCategoryInput,
  CreateDishInput,
  CreateOrderInput,
  CreateStaffInput,
  FeexPayPaymentInput,
  LoginCredentials,
  MenuService,
  OrderService,
  PaymentService,
  RealtimeService,
  RegisterRestaurantInput,
  ServiceRegistry,
  StaffService,
  TableService,
  UpdateCategoryInput,
  UpdateDishInput,
  UpdateStaffInput,
} from '@/services/types';
import { DEMO_ACCOUNTS, type MockStaffRecord } from './seed';
import {
  loadMockAuthSession,
  loadMockState,
  saveMockAuthSession,
  saveMockState,
} from './storage';
import { createMockRealtimeService } from './realtime';

let configuredLatencyMs = appConfig.mockLatencyMs;

export function setMockLatencyMs(ms: number): void {
  configuredLatencyMs = Math.max(0, ms);
}

async function simulateLatency(): Promise<void> {
  if (configuredLatencyMs <= 0) return;
  await new Promise((resolve) => setTimeout(resolve, configuredLatencyMs));
}

function toPublicStaff(record: MockStaffRecord): StaffAccount {
  const { password: _password, ...account } = record;
  return account;
}

function createId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function isSameLocalCalendarDay(isoDate: string, reference: Date): boolean {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return false;
  return (
    parsed.getFullYear() === reference.getFullYear() &&
    parsed.getMonth() === reference.getMonth() &&
    parsed.getDate() === reference.getDate()
  );
}

export function createMockServices(): ServiceRegistry {
  const realtime: RealtimeService = createMockRealtimeService();

  const auth: AuthService = {
    async login(credentials: LoginCredentials): Promise<AuthSession> {
      await simulateLatency();
      const state = loadMockState();
      const normalizedEmail = credentials.email.trim().toLowerCase();
      const match = state.staff.find(
        (member) => member.email.toLowerCase() === normalizedEmail,
      );

      if (!match || match.password !== credentials.password) {
        throw new Error('Email ou mot de passe incorrect.');
      }

      if (!match.active) {
        throw new Error('Ce compte est désactivé. Contactez le gérant.');
      }

      const session: AuthSession = {
        user: toPublicStaff(match),
        token: `mock-token-${match.id}-${Date.now()}`,
        restaurantSlug: state.restaurant.slug,
      };
      saveMockAuthSession(session);
      return session;
    },

    // Le mode mock ne simule qu'un seul restaurant : l'inscription y crée un
    // nouveau compte admin pour ce même restaurant de démonstration (utile
    // pour prévisualiser l'écran d'inscription, pas pour tester le
    // multi-restaurant réel — ça, c'est le rôle de l'adaptateur API).
    async register(input: RegisterRestaurantInput): Promise<AuthSession> {
      await simulateLatency();
      const state = loadMockState();
      const normalizedEmail = input.email.trim().toLowerCase();
      if (state.staff.some((member) => member.email.toLowerCase() === normalizedEmail)) {
        throw new Error('Un compte existe déjà avec cet email.');
      }

      const record: MockStaffRecord = {
        id: createId('staff'),
        restaurantId: state.restaurant.id,
        name: input.adminName,
        email: input.email,
        role: 'admin',
        active: true,
        createdAt: new Date().toISOString(),
        password: input.password,
      };
      state.staff.push(record);
      saveMockState(state);

      const session: AuthSession = {
        user: toPublicStaff(record),
        token: `mock-token-${record.id}-${Date.now()}`,
        restaurantSlug: state.restaurant.slug,
      };
      saveMockAuthSession(session);
      return session;
    },

    async logout(): Promise<void> {
      await simulateLatency();
      saveMockAuthSession(null);
    },

    async getSession(): Promise<AuthSession | null> {
      const session = loadMockAuthSession();
      if (!session) return null;

      const state = loadMockState();
      const current = state.staff.find((m) => m.id === session.user.id);
      if (!current || !current.active) {
        saveMockAuthSession(null);
        return null;
      }

      return {
        ...session,
        user: toPublicStaff(current),
        restaurantSlug: state.restaurant.slug,
      };
    },

    getDemoAccounts() {
      return DEMO_ACCOUNTS;
    },

    onSessionInvalidated() {
      // Le mode mock n'invalide jamais une session en dehors d'un appel
      // explicite à logout()/getSession() : rien à écouter.
      return () => {};
    },
  };

  const menu: MenuService = {
    async getRestaurant(slug: string) {
      await simulateLatency();
      const state = loadMockState();
      return state.restaurant.slug === slug ? state.restaurant : null;
    },

    async getCategories(slug: string): Promise<Category[]> {
      await simulateLatency();
      const state = loadMockState();
      if (state.restaurant.slug !== slug) return [];
      return [...state.categories].sort((a, b) => a.position - b.position);
    },

    async getDishes(slug: string): Promise<Dish[]> {
      await simulateLatency();
      const state = loadMockState();
      if (state.restaurant.slug !== slug) return [];
      return state.dishes;
    },

    async createCategory(slug: string, input: CreateCategoryInput): Promise<Category> {
      await simulateLatency();
      const state = loadMockState();
      if (state.restaurant.slug !== slug) throw new Error('Restaurant introuvable.');
      const nextPosition =
        state.categories.reduce((max, c) => Math.max(max, c.position), 0) + 1;
      const category: Category = {
        id: createId('cat'),
        restaurantId: state.restaurant.id,
        name: input.name.trim(),
        position: nextPosition,
      };
      state.categories.push(category);
      saveMockState(state);
      realtime.publish({
        type: 'menu.updated',
        restaurantSlug: slug,
        timestamp: new Date().toISOString(),
      });
      return category;
    },

    async updateCategory(
      slug: string,
      categoryId: string,
      input: UpdateCategoryInput,
    ): Promise<Category> {
      await simulateLatency();
      const state = loadMockState();
      const category = state.categories.find((c) => c.id === categoryId);
      if (!category) throw new Error('Catégorie introuvable.');
      if (input.name !== undefined) category.name = input.name.trim();
      if (input.position !== undefined) category.position = input.position;
      saveMockState(state);
      realtime.publish({
        type: 'menu.updated',
        restaurantSlug: slug,
        timestamp: new Date().toISOString(),
      });
      return category;
    },

    async deleteCategory(slug: string, categoryId: string): Promise<void> {
      await simulateLatency();
      const state = loadMockState();
      const hasDishes = state.dishes.some((d) => d.categoryId === categoryId);
      if (hasDishes) {
        throw new Error('Impossible de supprimer une catégorie contenant des plats.');
      }
      state.categories = state.categories.filter((c) => c.id !== categoryId);
      saveMockState(state);
      realtime.publish({
        type: 'menu.updated',
        restaurantSlug: slug,
        timestamp: new Date().toISOString(),
      });
    },

    async createDish(slug: string, input: CreateDishInput): Promise<Dish> {
      await simulateLatency();
      const state = loadMockState();
      if (state.restaurant.slug !== slug) throw new Error('Restaurant introuvable.');
      const dish: Dish = {
        id: createId('dish'),
        restaurantId: state.restaurant.id,
        categoryId: input.categoryId,
        name: input.name.trim(),
        description: input.description.trim(),
        priceFcfa: Math.round(input.priceFcfa),
        imageUrl: input.imageUrl,
        available: input.available ?? true,
      };
      state.dishes.push(dish);
      saveMockState(state);
      realtime.publish({
        type: 'menu.updated',
        restaurantSlug: slug,
        timestamp: new Date().toISOString(),
      });
      return dish;
    },

    async updateDish(
      slug: string,
      dishId: string,
      input: UpdateDishInput,
    ): Promise<Dish> {
      await simulateLatency();
      const state = loadMockState();
      const dish = state.dishes.find((d) => d.id === dishId);
      if (!dish) throw new Error('Plat introuvable.');
      if (input.categoryId !== undefined) dish.categoryId = input.categoryId;
      if (input.name !== undefined) dish.name = input.name.trim();
      if (input.description !== undefined) dish.description = input.description.trim();
      if (input.priceFcfa !== undefined) dish.priceFcfa = Math.round(input.priceFcfa);
      if (input.imageUrl !== undefined) dish.imageUrl = input.imageUrl;
      if (input.available !== undefined) dish.available = input.available;
      saveMockState(state);
      realtime.publish({
        type: 'menu.updated',
        restaurantSlug: slug,
        timestamp: new Date().toISOString(),
      });
      return dish;
    },

    async toggleDishAvailability(slug: string, dishId: string): Promise<Dish> {
      await simulateLatency();
      const state = loadMockState();
      const dish = state.dishes.find((d) => d.id === dishId);
      if (!dish) throw new Error('Plat introuvable.');
      dish.available = !dish.available;
      saveMockState(state);
      realtime.publish({
        type: 'menu.updated',
        restaurantSlug: slug,
        timestamp: new Date().toISOString(),
        payload: { dishId, available: dish.available },
      });
      return dish;
    },

    async deleteDish(slug: string, dishId: string): Promise<void> {
      await simulateLatency();
      const state = loadMockState();
      state.dishes = state.dishes.filter((d) => d.id !== dishId);
      saveMockState(state);
      realtime.publish({
        type: 'menu.updated',
        restaurantSlug: slug,
        timestamp: new Date().toISOString(),
      });
    },

    async uploadDishImage(file: File): Promise<string> {
      await simulateLatency();
      return compressImageFileToDataUrl(file);
    },
  };

  const table: TableService = {
    async getTables(slug: string): Promise<RestaurantTable[]> {
      await simulateLatency();
      const state = loadMockState();
      if (state.restaurant.slug !== slug) return [];
      return [...state.tables].sort((a, b) => a.tableNumber - b.tableNumber);
    },

    async getTable(slug: string, tableNumber: number): Promise<RestaurantTable | null> {
      await simulateLatency();
      const state = loadMockState();
      if (state.restaurant.slug !== slug) return null;
      return state.tables.find((t) => t.tableNumber === tableNumber) ?? null;
    },

    async getActiveSession(slug: string, tableNumber: number) {
      await simulateLatency();
      const state = loadMockState();
      if (state.restaurant.slug !== slug) return null;
      const foundTable = state.tables.find((t) => t.tableNumber === tableNumber);
      if (!foundTable || !foundTable.activeSessionId) return null;
      return state.sessions.find((s) => s.id === foundTable.activeSessionId) ?? null;
    },

    async requestBill(slug: string, tableNumber: number): Promise<RestaurantTable> {
      await simulateLatency();
      const state = loadMockState();
      const foundTable = state.tables.find((t) => t.tableNumber === tableNumber);
      if (!foundTable) throw new Error('Table introuvable.');
      if (foundTable.status === 'paid') {
        throw new Error('Cette table est déjà payée.');
      }
      if (foundTable.status === 'free') {
        throw new Error('Aucune note ouverte sur cette table.');
      }
      foundTable.status = 'bill_requested';
      const session = state.sessions.find((s) => s.id === foundTable.activeSessionId);
      if (session) session.status = 'bill_requested';
      saveMockState(state);
      realtime.publish({
        type: 'table.updated',
        restaurantSlug: slug,
        timestamp: new Date().toISOString(),
        payload: { tableNumber, status: 'bill_requested' },
      });
      return foundTable;
    },

    async releaseTable(slug: string, tableNumber: number): Promise<RestaurantTable> {
      await simulateLatency();
      const state = loadMockState();
      const foundTable = state.tables.find((t) => t.tableNumber === tableNumber);
      if (!foundTable) throw new Error('Table introuvable.');
      if (foundTable.status !== 'paid') {
        throw new Error('Seule une table payée peut être libérée.');
      }
      const session = state.sessions.find((s) => s.id === foundTable.activeSessionId);
      if (session) {
        session.closedAt = new Date().toISOString();
      }
      foundTable.status = 'free';
      foundTable.activeSessionId = null;
      saveMockState(state);
      realtime.publish({
        type: 'table.updated',
        restaurantSlug: slug,
        timestamp: new Date().toISOString(),
        payload: { tableNumber, status: 'free' },
      });
      return foundTable;
    },

    async createTable(slug: string, tableNumber: number): Promise<RestaurantTable> {
      await simulateLatency();
      const state = loadMockState();
      if (state.restaurant.slug !== slug) throw new Error('Restaurant introuvable.');
      if (!Number.isInteger(tableNumber) || tableNumber < 1 || tableNumber > 999) {
        throw new Error('Le numéro de table doit être un entier entre 1 et 999.');
      }
      if (state.tables.some((t) => t.tableNumber === tableNumber)) {
        throw new Error(`La table ${tableNumber} existe déjà.`);
      }
      const created: RestaurantTable = {
        id: createId('table'),
        restaurantId: state.restaurant.id,
        tableNumber,
        status: 'free',
        activeSessionId: null,
      };
      state.tables.push(created);
      saveMockState(state);
      realtime.publish({
        type: 'table.updated',
        restaurantSlug: slug,
        timestamp: new Date().toISOString(),
      });
      return created;
    },

    async updateTableNumber(
      slug: string,
      tableId: string,
      nextTableNumber: number,
    ): Promise<RestaurantTable> {
      await simulateLatency();
      const state = loadMockState();
      if (state.restaurant.slug !== slug) throw new Error('Restaurant introuvable.');
      if (!Number.isInteger(nextTableNumber) || nextTableNumber < 1 || nextTableNumber > 999) {
        throw new Error('Le numéro de table doit être un entier entre 1 et 999.');
      }
      const foundTable = state.tables.find((t) => t.id === tableId);
      if (!foundTable) throw new Error('Table introuvable.');
      if (foundTable.status !== 'free') {
        throw new Error('Impossible de renuméroter une table ayant une session active.');
      }
      if (
        state.tables.some(
          (t) => t.id !== tableId && t.tableNumber === nextTableNumber,
        )
      ) {
        throw new Error(`La table ${nextTableNumber} existe déjà.`);
      }
      foundTable.tableNumber = nextTableNumber;
      saveMockState(state);
      realtime.publish({
        type: 'table.updated',
        restaurantSlug: slug,
        timestamp: new Date().toISOString(),
        payload: { tableId: foundTable.id, tableNumber: nextTableNumber },
      });
      return foundTable;
    },

    async deleteTable(slug: string, tableNumber: number): Promise<void> {
      await simulateLatency();
      const state = loadMockState();
      const foundTable = state.tables.find((t) => t.tableNumber === tableNumber);
      if (!foundTable) throw new Error('Table introuvable.');
      if (foundTable.status !== 'free') {
        throw new Error('Impossible de supprimer une table ayant une session active.');
      }
      state.tables = state.tables.filter((t) => t.tableNumber !== tableNumber);
      saveMockState(state);
      realtime.publish({
        type: 'table.updated',
        restaurantSlug: slug,
        timestamp: new Date().toISOString(),
      });
    },
  };

  const order: OrderService = {
    async getActiveOrders(slug: string): Promise<Order[]> {
      await simulateLatency();
      const state = loadMockState();
      if (state.restaurant.slug !== slug) return [];
      return state.orders
        .filter((o) => o.status === 'pending' || o.status === 'preparing' || o.status === 'ready')
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    },

    async getOrdersForTable(slug: string, tableNumber: number): Promise<Order[]> {
      await simulateLatency();
      const state = loadMockState();
      if (state.restaurant.slug !== slug) return [];
      const foundTable = state.tables.find((t) => t.tableNumber === tableNumber);
      if (!foundTable || !foundTable.activeSessionId) return [];
      return state.orders
        .filter((o) => o.sessionId === foundTable.activeSessionId)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    },

    async getOrdersForOpenSessions(slug: string): Promise<Order[]> {
      await simulateLatency();
      const state = loadMockState();
      if (state.restaurant.slug !== slug) return [];
      const openSessionIds = new Set(
        state.sessions.filter((s) => !s.closedAt).map((s) => s.id),
      );
      return state.orders
        .filter((o) => openSessionIds.has(o.sessionId))
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    },

    async createOrder(
      slug: string,
      tableNumber: number,
      input: CreateOrderInput,
    ): Promise<Order> {
      await simulateLatency();
      const state = loadMockState();
      if (state.restaurant.slug !== slug) throw new Error('Restaurant introuvable.');
      const foundTable = state.tables.find((t) => t.tableNumber === tableNumber);
      if (!foundTable) throw new Error('Table introuvable.');
      if (foundTable.status === 'paid') {
        throw new Error(
          'Cette table est déjà payée. Veuillez attendre que le serveur libère la table.',
        );
      }
      if (input.items.length === 0) {
        throw new Error('Votre panier est vide.');
      }

      const now = new Date().toISOString();
      let sessionId = foundTable.activeSessionId;
      if (!sessionId) {
        sessionId = createId('session');
        state.sessions.push({
          id: sessionId,
          restaurantId: state.restaurant.id,
          tableNumber,
          status: 'occupied',
          openedAt: now,
          closedAt: null,
          paymentId: null,
        });
        foundTable.activeSessionId = sessionId;
      } else {
        const session = state.sessions.find((s) => s.id === sessionId);
        if (session) session.status = 'occupied';
      }
      foundTable.status = 'occupied';

      const orderNumber = `CMD-${String(state.nextOrderSeq).padStart(3, '0')}`;
      state.nextOrderSeq += 1;

      const created: Order = {
        id: createId('order'),
        sessionId,
        restaurantId: state.restaurant.id,
        tableNumber,
        orderNumber,
        items: input.items,
        kitchenNote: input.kitchenNote?.trim() || undefined,
        status: 'pending',
        createdAt: now,
        updatedAt: now,
      };
      state.orders.push(created);
      saveMockState(state);

      realtime.publish({
        type: 'order.created',
        restaurantSlug: slug,
        timestamp: now,
        payload: { orderId: created.id, tableNumber },
      });
      return created;
    },

    async updateOrderStatus(
      slug: string,
      orderId: string,
      nextStatus: OrderStatus,
    ): Promise<Order> {
      await simulateLatency();
      const state = loadMockState();
      const found = state.orders.find((o) => o.id === orderId);
      if (!found) throw new Error('Commande introuvable.');
      found.status = nextStatus;
      found.updatedAt = new Date().toISOString();
      saveMockState(state);
      realtime.publish({
        type: 'order.updated',
        restaurantSlug: slug,
        timestamp: found.updatedAt,
        payload: { orderId: found.id, status: nextStatus, tableNumber: found.tableNumber },
      });
      return found;
    },

    async cancelOrder(slug: string, orderId: string, reason?: string): Promise<Order> {
      await simulateLatency();
      const state = loadMockState();
      const found = state.orders.find((o) => o.id === orderId);
      if (!found) throw new Error('Commande introuvable.');
      const session = state.sessions.find((s) => s.id === found.sessionId);
      if (!session || session.closedAt || session.status === 'paid') {
        throw new Error("Impossible d'annuler une commande sur une table déjà payée.");
      }
      if (!canCancelOrder(found.status, session.status)) {
        throw new Error('Cette commande ne peut plus être annulée.');
      }
      found.status = 'cancelled';
      found.cancellationReason = reason?.trim() || undefined;
      found.updatedAt = new Date().toISOString();
      saveMockState(state);
      realtime.publish({
        type: 'order.updated',
        restaurantSlug: slug,
        timestamp: found.updatedAt,
        payload: { orderId: found.id, status: 'cancelled', tableNumber: found.tableNumber },
      });
      return found;
    },
  };

  const getBillableSessionItems = (state: ReturnType<typeof loadMockState>, sessionId: string) =>
    state.orders
      .filter((o) => o.sessionId === sessionId && o.status !== 'cancelled')
      .flatMap((o) => o.items);

  const createReceiptFromPayment = (
    restaurantName: string,
    foundPayment: Payment,
    items: Receipt['items'],
  ): Receipt => ({
    reference: foundPayment.reference,
    restaurantName,
    tableNumber: foundPayment.tableNumber,
    items,
    subtotalFcfa: foundPayment.subtotalFcfa,
    tipFcfa: foundPayment.tipFcfa,
    totalFcfa: foundPayment.totalFcfa,
    channel: foundPayment.channel,
    operator: foundPayment.operator,
    paidAt: foundPayment.paidAt,
  });

  const buildPaymentAndReceipt = (options: {
    slug: string;
    tableNumber: number;
    channel: Payment['channel'];
    tipFcfa: number;
    operator?: Payment['operator'];
    phoneNumber?: string;
  }): { payment: Payment; receipt: Receipt } => {
    const { slug, tableNumber, channel, tipFcfa, operator, phoneNumber } = options;
    const state = loadMockState();
    const foundTable = state.tables.find((t) => t.tableNumber === tableNumber);
    if (!foundTable || !foundTable.activeSessionId) {
      throw new Error('Aucune note ouverte sur cette table.');
    }
    if (foundTable.status === 'paid') {
      throw new Error('Cette note est déjà réglée.');
    }

    const items = getBillableSessionItems(state, foundTable.activeSessionId);
    if (items.length === 0) {
      throw new Error('Aucune tournée active à encaisser sur cette table.');
    }
    const subtotalFcfa = items.reduce(
      (sum, item) => sum + item.unitPriceFcfa * item.quantity,
      0,
    );
    const safeTip = Math.max(0, Math.round(tipFcfa));
    const totalFcfa = subtotalFcfa + safeTip;
    const paidAt = new Date().toISOString();
    const reference = `JQR-${Date.now().toString().slice(-6)}`;

    const payment: Payment = {
      id: createId('pay'),
      sessionId: foundTable.activeSessionId,
      restaurantId: state.restaurant.id,
      tableNumber,
      reference,
      channel,
      operator,
      phoneNumber,
      subtotalFcfa,
      tipFcfa: safeTip,
      totalFcfa,
      paidAt,
    };

    state.payments.push(payment);
    foundTable.status = 'paid';
    const session = state.sessions.find((s) => s.id === foundTable.activeSessionId);
    if (session) {
      session.status = 'paid';
      session.paymentId = payment.id;
    }

    saveMockState(state);

    const receipt = createReceiptFromPayment(state.restaurant.name, payment, items);

    realtime.publish({
      type: 'payment.completed',
      restaurantSlug: slug,
      timestamp: paidAt,
      payload: { tableNumber, paymentId: payment.id, sessionId: payment.sessionId },
    });

    return { payment, receipt };
  };

  const payment: PaymentService = {
    async getSessionPaymentStatus(slug, sessionId) {
      const state = loadMockState();
      if (state.restaurant.slug !== slug) throw new Error('Restaurant introuvable.');
      const paid = state.payments.find(p => p.sessionId === sessionId);
      if (paid) return { sessionId, status: 'SUCCESS', payment: paid, receipt: await payment.getReceiptForSession(slug, sessionId) ?? undefined };
      return { sessionId, status: 'NONE' };
    },
    async payWithFeexPay(
      slug: string,
      tableNumber: number,
      input: FeexPayPaymentInput,
    ) {
      await simulateLatency();
      return buildPaymentAndReceipt({
        slug,
        tableNumber,
        channel: 'feexpay',
        tipFcfa: input.tipFcfa,
        operator: input.operator,
        phoneNumber: input.phoneNumber,
      });
    },

    async markPaidAtCounter(
      slug: string,
      tableNumber: number,
      input: CashPaymentInput,
    ) {
      await simulateLatency();
      return buildPaymentAndReceipt({
        slug,
        tableNumber,
        channel: input.method,
        tipFcfa: input.tipFcfa ?? 0,
      });
    },

    async getDailyPayments(slug: string): Promise<Payment[]> {
      await simulateLatency();
      const state = loadMockState();
      if (state.restaurant.slug !== slug) return [];
      const today = new Date();
      return state.payments
        .filter((item) => isSameLocalCalendarDay(item.paidAt, today))
        .sort((a, b) => b.paidAt.localeCompare(a.paidAt));
    },

    async getReceiptForSession(slug: string, sessionId: string): Promise<Receipt | null> {
      await simulateLatency();
      const state = loadMockState();
      if (state.restaurant.slug !== slug) return null;
      const foundPayment = state.payments.find((p) => p.sessionId === sessionId);
      if (!foundPayment) return null;
      const items = getBillableSessionItems(state, sessionId);
      return createReceiptFromPayment(state.restaurant.name, foundPayment, items);
    },
  };

  const staff: StaffService = {
    async getStaffAccounts(slug: string): Promise<StaffAccount[]> {
      await simulateLatency();
      const state = loadMockState();
      if (state.restaurant.slug !== slug) return [];
      return state.staff.map(toPublicStaff);
    },

    async createStaffAccount(slug: string, input: CreateStaffInput): Promise<StaffAccount> {
      await simulateLatency();
      const state = loadMockState();
      if (state.restaurant.slug !== slug) throw new Error('Restaurant introuvable.');
      const normalizedEmail = input.email.trim().toLowerCase();
      if (state.staff.some((s) => s.email.toLowerCase() === normalizedEmail)) {
        throw new Error('Un compte avec cet email existe déjà.');
      }
      const record: MockStaffRecord = {
        id: createId('staff'),
        restaurantId: state.restaurant.id,
        name: input.name.trim(),
        email: normalizedEmail,
        password: input.password,
        role: input.role,
        active: true,
        createdAt: new Date().toISOString(),
      };
      state.staff.push(record);
      saveMockState(state);
      realtime.publish({
        type: 'staff.updated',
        restaurantSlug: slug,
        timestamp: record.createdAt,
      });
      return toPublicStaff(record);
    },

    async updateStaffAccount(
      slug: string,
      staffId: string,
      input: UpdateStaffInput,
    ): Promise<StaffAccount> {
      await simulateLatency();
      const state = loadMockState();
      const record = state.staff.find((s) => s.id === staffId);
      if (!record) throw new Error('Compte introuvable.');
      if (input.name !== undefined) record.name = input.name.trim();
      if (input.email !== undefined) {
        const normalizedEmail = input.email.trim().toLowerCase();
        if (
          state.staff.some(
            (s) => s.id !== staffId && s.email.toLowerCase() === normalizedEmail,
          )
        ) {
          throw new Error('Un compte avec cet email existe déjà.');
        }
        record.email = normalizedEmail;
      }
      if (input.password !== undefined && input.password.length > 0) {
        record.password = input.password;
      }
      if (input.role !== undefined && record.role !== 'admin') record.role = input.role;
      if (input.active !== undefined) record.active = input.active;
      saveMockState(state);
      realtime.publish({
        type: 'staff.updated',
        restaurantSlug: slug,
        timestamp: new Date().toISOString(),
      });
      return toPublicStaff(record);
    },

    async toggleStaffActive(slug: string, staffId: string): Promise<StaffAccount> {
      await simulateLatency();
      const state = loadMockState();
      const record = state.staff.find((s) => s.id === staffId);
      if (!record) throw new Error('Compte introuvable.');
      if (record.role === 'admin') {
        throw new Error('Le compte Gérant principal ne peut pas être désactivé.');
      }
      record.active = !record.active;
      saveMockState(state);
      realtime.publish({
        type: 'staff.updated',
        restaurantSlug: slug,
        timestamp: new Date().toISOString(),
      });
      return toPublicStaff(record);
    },
  };

  return {
    auth,
    menu,
    table,
    order,
    payment,
    staff,
    realtime,
  };
}
