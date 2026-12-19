export type StaffRole = 'kitchen' | 'staff' | 'admin';

export type TableStatus = 'free' | 'occupied' | 'bill_requested' | 'paid';

export type OrderStatus =
  | 'pending'
  | 'preparing'
  | 'ready'
  | 'completed'
  | 'cancelled';

export type MobileMoneyOperator = 'mtn_momo' | 'moov_money' | 'celtiis_cash';

export type CashPaymentMethod = 'cash' | 'tpe';

export type PaymentChannel = 'feexpay' | CashPaymentMethod;

export interface Restaurant {
  id: string;
  slug: string;
  name: string;
  currency: 'FCFA';
}

export interface Category {
  id: string;
  restaurantId: string;
  name: string;
  position: number;
}

export interface Dish {
  id: string;
  restaurantId: string;
  categoryId: string;
  name: string;
  description: string;
  priceFcfa: number;
  imageUrl: string;
  available: boolean;
}

export interface RestaurantTable {
  id: string;
  restaurantId: string;
  tableNumber: number;
  status: TableStatus;
  activeSessionId: string | null;
}

export interface OrderItem {
  dishId: string;
  dishName: string;
  unitPriceFcfa: number;
  quantity: number;
}

export interface Order {
  id: string;
  sessionId: string;
  restaurantId: string;
  tableNumber: number;
  orderNumber: string;
  items: OrderItem[];
  kitchenNote?: string;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
  cancellationReason?: string;
}

export interface TableSession {
  id: string;
  restaurantId: string;
  tableNumber: number;
  status: TableStatus;
  openedAt: string;
  closedAt?: string | null;
  paymentId?: string | null;
}

export interface Payment {
  id: string;
  sessionId: string;
  restaurantId: string;
  tableNumber: number;
  reference: string;
  channel: PaymentChannel;
  operator?: MobileMoneyOperator;
  phoneNumber?: string;
  subtotalFcfa: number;
  tipFcfa: number;
  totalFcfa: number;
  paidAt: string;
}

export interface Receipt {
  reference: string;
  restaurantName: string;
  tableNumber: number;
  items: OrderItem[];
  subtotalFcfa: number;
  tipFcfa: number;
  totalFcfa: number;
  channel: PaymentChannel;
  operator?: MobileMoneyOperator;
  paidAt: string;
}

export interface StaffAccount {
  id: string;
  restaurantId: string;
  name: string;
  email: string;
  role: StaffRole;
  active: boolean;
  createdAt: string;
}

export interface AuthSession {
  user: StaffAccount;
  token: string;
  restaurantSlug: string;
}

export type RealtimeEventType =
  | 'menu.updated'
  | 'table.updated'
  | 'order.created'
  | 'order.updated'
  | 'payment.completed'
  | 'staff.updated'
  // Synthétique, généré côté client après une (ré)ouverture de connexion
  // temps réel : tout ce qui a pu changer pendant une coupure n'arrive
  // jamais sous forme d'événement rejoué, donc chaque page abonnée doit
  // recharger ses données par ce signal plutôt que d'attendre le prochain
  // événement serveur.
  | 'connection.resynced';

export interface RealtimeEvent {
  type: RealtimeEventType;
  restaurantSlug: string;
  timestamp: string;
  payload?: Record<string, unknown>;
}
