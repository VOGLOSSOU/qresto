import { beforeEach, describe, expect, it } from 'vitest';
import {
  clearCart,
  getCartItemCount,
  getCartStorageKey,
  getCartTotalFcfa,
  loadCart,
  saveCart,
  setCartItemQuantity,
  type CartState,
} from './cartStorage';

describe('cartStorage', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('scopes storage keys by restaurant slug and table number', () => {
    expect(getCartStorageKey('chez-awa', 4)).toBe('juna-qresto:cart:chez-awa:4');
    expect(getCartStorageKey('chez-awa', 7)).not.toBe(getCartStorageKey('chez-awa', 4));
  });

  it('persists and reloads cart items and kitchen note per (slug, tableNumber)', () => {
    const cart: CartState = {
      items: [
        {
          dishId: 'dish-riz-poulet',
          dishName: 'Riz au gras & Poulet braisé',
          unitPriceFcfa: 3500,
          quantity: 2,
        },
        {
          dishId: 'dish-bissap',
          dishName: 'Jus de bissap frais',
          unitPriceFcfa: 1000,
          quantity: 1,
        },
      ],
      kitchenNote: 'Sans piment',
    };

    saveCart('chez-awa', 5, cart);

    expect(loadCart('chez-awa', 5)).toEqual(cart);
    expect(loadCart('chez-awa', 6)).toEqual({ items: [], kitchenNote: '' });
  });

  it('computes total item count and FCFA total accurately', () => {
    const items = [
      { dishId: 'd1', dishName: 'Plat A', unitPriceFcfa: 3500, quantity: 2 },
      { dishId: 'd2', dishName: 'Boisson B', unitPriceFcfa: 1000, quantity: 3 },
    ];

    expect(getCartItemCount(items)).toBe(5);
    expect(getCartTotalFcfa(items)).toBe(10000);
  });

  it('adds, updates, and removes items when quantity drops to 0', () => {
    const dish = {
      dishId: 'dish-1',
      dishName: 'Riz au gras',
      unitPriceFcfa: 3500,
    };

    const added = setCartItemQuantity([], dish, 1);
    expect(added).toEqual([{ ...dish, quantity: 1 }]);

    const incremented = setCartItemQuantity(added, dish, 3);
    expect(incremented).toEqual([{ ...dish, quantity: 3 }]);

    const removed = setCartItemQuantity(incremented, dish, 0);
    expect(removed).toEqual([]);
  });

  it('clears persisted cart and recovers safely from corrupt JSON', () => {
    window.localStorage.setItem(getCartStorageKey('chez-awa', 2), '{bad json');
    expect(loadCart('chez-awa', 2)).toEqual({ items: [], kitchenNote: '' });

    saveCart('chez-awa', 2, {
      items: [{ dishId: 'd1', dishName: 'Plat', unitPriceFcfa: 2000, quantity: 1 }],
      kitchenNote: 'Bien chaud',
    });
    clearCart('chez-awa', 2);
    expect(loadCart('chez-awa', 2)).toEqual({ items: [], kitchenNote: '' });
  });
});
