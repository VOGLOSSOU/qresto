import type {
  AuthSession,
  CashPaymentMethod,
  Category,
  Dish,
  MobileMoneyOperator,
  Order,
  OrderItem,
  OrderStatus,
  Payment,
  RealtimeEvent,
  Receipt,
  Restaurant,
  RestaurantTable,
  StaffAccount,
  StaffRole,
  TableSession,
} from '@/types/domain';

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterRestaurantInput {
  restaurantName: string;
  adminName: string;
  email: string;
  password: string;
}

export interface DemoAccountHint {
  label: string;
  role: StaffRole;
  email: string;
  password: string;
}

export interface AuthService {
  login(credentials: LoginCredentials): Promise<AuthSession>;
  register(input: RegisterRestaurantInput): Promise<AuthSession>;
  logout(): Promise<void>;
  getSession(): Promise<AuthSession | null>;
  getDemoAccounts(): DemoAccountHint[];
  // Appelé quand la session en cours a été invalidée en dehors d'un appel
  // explicite à logout() ou getSession() — ex. un jeton expiré détecté lors
  // d'un appel quelconque, ou une déconnexion forcée côté WebSocket. Jamais
  // appelé pour une simple perte réseau. Retourne une fonction de
  // désabonnement.
  onSessionInvalidated(listener: () => void): () => void;
}

export interface CreateCategoryInput {
  name: string;
}

export interface UpdateCategoryInput {
  name?: string;
  position?: number;
}

export interface CreateDishInput {
  categoryId: string;
  name: string;
  description: string;
  priceFcfa: number;
  imageUrl: string;
  available?: boolean;
}

export interface UpdateDishInput {
  categoryId?: string;
  name?: string;
  description?: string;
  priceFcfa?: number;
  imageUrl?: string;
  available?: boolean;
}

export interface MenuService {
  getRestaurant(slug: string): Promise<Restaurant | null>;
  getCategories(slug: string): Promise<Category[]>;
  getDishes(slug: string): Promise<Dish[]>;
  createCategory(slug: string, input: CreateCategoryInput): Promise<Category>;
  updateCategory(slug: string, categoryId: string, input: UpdateCategoryInput): Promise<Category>;
  deleteCategory(slug: string, categoryId: string): Promise<void>;
  createDish(slug: string, input: CreateDishInput): Promise<Dish>;
  updateDish(slug: string, dishId: string, input: UpdateDishInput): Promise<Dish>;
  toggleDishAvailability(slug: string, dishId: string): Promise<Dish>;
  deleteDish(slug: string, dishId: string): Promise<void>;
  uploadDishImage(file: File): Promise<string>;
}

export interface TableService {
  getTables(slug: string): Promise<RestaurantTable[]>;
  getTable(slug: string, tableNumber: number): Promise<RestaurantTable | null>;
  getActiveSession(slug: string, tableNumber: number): Promise<TableSession | null>;
  requestBill(slug: string, tableNumber: number): Promise<RestaurantTable>;
  releaseTable(slug: string, tableNumber: number): Promise<RestaurantTable>;
  createTable(slug: string, tableNumber: number): Promise<RestaurantTable>;
  updateTableNumber(
    slug: string,
    tableId: string,
    nextTableNumber: number,
  ): Promise<RestaurantTable>;
  deleteTable(slug: string, tableNumber: number): Promise<void>;
}

export interface CreateOrderInput {
  items: OrderItem[];
  kitchenNote?: string;
  // Jeton stable réutilisé lors d'une reprise après réponse perdue : le
  // serveur renvoie la commande déjà créée au lieu d'en créer une seconde.
  clientRequestId?: string;
}

export interface OrderService {
  getActiveOrders(slug: string): Promise<Order[]>;
  getOrdersForTable(slug: string, tableNumber: number): Promise<Order[]>;
  // Toutes les commandes des tables actuellement occupées, en un seul appel —
  // à utiliser pour tout écran affichant plusieurs tables à la fois (voir
  // StaffRoomPage), jamais un appel par table.
  getOrdersForOpenSessions(slug: string): Promise<Order[]>;
  createOrder(slug: string, tableNumber: number, input: CreateOrderInput): Promise<Order>;
  updateOrderStatus(slug: string, orderId: string, nextStatus: OrderStatus): Promise<Order>;
  cancelOrder(slug: string, orderId: string, reason?: string): Promise<Order>;
}

export interface FeexPayPaymentInput {
  sessionId?: string;
  operator: MobileMoneyOperator;
  phoneNumber: string;
  tipFcfa: number;
}

export interface CashPaymentInput {
  method: CashPaymentMethod;
  tipFcfa?: number;
}

export interface SessionPaymentStatus {
  sessionId: string;
  status: 'NONE' | 'PENDING' | 'FAILED' | 'SUCCESS' | 'REVIEW';
  payment?: Payment;
  receipt?: Receipt;
}

export interface PaymentService {
  getSessionPaymentStatus(slug: string, sessionId: string): Promise<SessionPaymentStatus>;
  payWithFeexPay(
    slug: string,
    tableNumber: number,
    input: FeexPayPaymentInput,
  ): Promise<{ payment: Payment; receipt: Receipt }>;
  markPaidAtCounter(
    slug: string,
    tableNumber: number,
    input: CashPaymentInput,
  ): Promise<{ payment: Payment; receipt: Receipt }>;
  getDailyPayments(slug: string): Promise<Payment[]>;
  getReceiptForSession(slug: string, sessionId: string): Promise<Receipt | null>;
}

export interface CreateStaffInput {
  name: string;
  email: string;
  password: string;
  role: Extract<StaffRole, 'kitchen' | 'staff'>;
}

export interface UpdateStaffInput {
  name?: string;
  email?: string;
  password?: string;
  role?: Extract<StaffRole, 'kitchen' | 'staff'>;
  active?: boolean;
}

export interface StaffService {
  getStaffAccounts(slug: string): Promise<StaffAccount[]>;
  createStaffAccount(slug: string, input: CreateStaffInput): Promise<StaffAccount>;
  updateStaffAccount(
    slug: string,
    staffId: string,
    input: UpdateStaffInput,
  ): Promise<StaffAccount>;
  toggleStaffActive(slug: string, staffId: string): Promise<StaffAccount>;
}

export type RealtimeListener = (event: RealtimeEvent) => void;

export interface RealtimeService {
  subscribe(listener: RealtimeListener): () => void;
  publish(event: RealtimeEvent): void;
}

export interface ServiceRegistry {
  auth: AuthService;
  menu: MenuService;
  table: TableService;
  order: OrderService;
  payment: PaymentService;
  staff: StaffService;
  realtime: RealtimeService;
}
