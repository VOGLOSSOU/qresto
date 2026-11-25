import type { OrderItem } from '@/types/domain';

export type CartItem = OrderItem;

export interface CartState {
  items: CartItem[];
  kitchenNote: string;
}

export function createEmptyCart(): CartState {
  return {
    items: [],
    kitchenNote: '',
  };
}

export function getCartStorageKey(slug: string, tableNumber: number): string {
  return `juna-qresto:cart:${slug}:${tableNumber}`;
}

export function loadCart(slug: string, tableNumber: number): CartState {
  if (typeof window === 'undefined') {
    return createEmptyCart();
  }

  try {
    const raw = window.localStorage.getItem(getCartStorageKey(slug, tableNumber));
    if (!raw) {
      return createEmptyCart();
    }
    const parsed = JSON.parse(raw) as Partial<CartState>;
    const items = Array.isArray(parsed.items)
      ? parsed.items.filter(
          (item): item is CartItem =>
            Boolean(item) &&
            typeof item.dishId === 'string' &&
            typeof item.dishName === 'string' &&
            typeof item.unitPriceFcfa === 'number' &&
            typeof item.quantity === 'number' &&
            item.quantity > 0,
        )
      : [];
    const kitchenNote = typeof parsed.kitchenNote === 'string' ? parsed.kitchenNote : '';
    return { items, kitchenNote };
  } catch {
    return createEmptyCart();
  }
}

export function saveCart(slug: string, tableNumber: number, cart: CartState): void {
  if (typeof window === 'undefined') return;
  try {
    const key = getCartStorageKey(slug, tableNumber);
    if (cart.items.length === 0 && cart.kitchenNote.trim().length === 0) {
      window.localStorage.removeItem(key);
      return;
    }
    window.localStorage.setItem(key, JSON.stringify(cart));
  } catch {
    // Ignore storage quota or private-mode errors so UI stays responsive.
  }
}

export function clearCart(slug: string, tableNumber: number): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(getCartStorageKey(slug, tableNumber));
  } catch {
    // Ignore storage errors.
  }
}

export function getCartItemCount(items: CartItem[]): number {
  return items.reduce((sum, item) => sum + item.quantity, 0);
}

export function getCartTotalFcfa(items: CartItem[]): number {
  return items.reduce((sum, item) => sum + item.unitPriceFcfa * item.quantity, 0);
}

export function setCartItemQuantity(
  items: CartItem[],
  dish: Omit<CartItem, 'quantity'>,
  nextQuantity: number,
): CartItem[] {
  const sanitizedQty = Math.max(0, Math.floor(nextQuantity));
  const exists = items.some((item) => item.dishId === dish.dishId);

  if (sanitizedQty === 0) {
    return items.filter((item) => item.dishId !== dish.dishId);
  }

  if (exists) {
    return items.map((item) =>
      item.dishId === dish.dishId
        ? {
            ...item,
            dishName: dish.dishName,
            unitPriceFcfa: dish.unitPriceFcfa,
            quantity: sanitizedQty,
          }
        : item,
    );
  }

  return [...items, { ...dish, quantity: sanitizedQty }];
}
