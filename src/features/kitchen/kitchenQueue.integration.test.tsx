import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderApp } from '@/test/renderApp';
import { services } from '@/services';
import { setMockLatencyMs } from '@/services/mock/services';
import { resetMockStorage } from '@/services/mock/storage';
import { kitchenAudio } from './kitchenAudio';

async function loginAsKitchen() {
  await services.auth.login({
    email: 'cuisine@chezawa.bj',
    password: 'cuisine123',
  });
}

describe('Kitchen realtime queue (/cuisine)', () => {
  beforeEach(() => {
    setMockLatencyMs(0);
    resetMockStorage();
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('displays a clear empty state when no active orders exist and shows incoming orders in real time in chronological order', async () => {
    await loginAsKitchen();
    renderApp({ initialRoute: '/cuisine', resetStorage: false });

    expect(
      await screen.findByRole('heading', { name: /espace cuisine/i }),
    ).toBeInTheDocument();

    expect(
      await screen.findByText(/aucune commande en cours/i),
    ).toBeInTheDocument();

    let firstOrder!: Awaited<ReturnType<typeof services.order.createOrder>>;
    let secondOrder!: Awaited<ReturnType<typeof services.order.createOrder>>;

    await act(async () => {
      firstOrder = await services.order.createOrder('chez-awa', 4, {
        items: [
          {
            dishId: 'dish-1',
            dishName: 'Poulet braisé',
            unitPriceFcfa: 3500,
            quantity: 2,
          },
          {
            dishId: 'dish-2',
            dishName: 'Bissap frais',
            unitPriceFcfa: 1000,
            quantity: 1,
          },
        ],
        kitchenNote: 'Sans piment svp',
      });

      secondOrder = await services.order.createOrder('chez-awa', 7, {
        items: [
          {
            dishId: 'dish-3',
            dishName: 'Riz gras au poisson',
            unitPriceFcfa: 4000,
            quantity: 1,
          },
        ],
      });
    });

    // 3 explicit columns are visible
    const newHeading = await screen.findByRole('heading', { name: /nouvelles/i });
    const preparingHeading = screen.getByRole('heading', { name: /en préparation/i });
    const readyHeading = screen.getByRole('heading', {
      name: /prêtes - en attente de service/i,
    });

    expect(newHeading).toBeInTheDocument();
    expect(preparingHeading).toBeInTheDocument();
    expect(readyHeading).toBeInTheDocument();

    const newSection = newHeading.closest('section')!;
    const cards = within(newSection).getAllByRole('article');
    expect(cards).toHaveLength(2);

    // Chronological arrival order: firstOrder (Table 4) before secondOrder (Table 7)
    expect(within(cards[0]).getByText(firstOrder.orderNumber)).toBeInTheDocument();
    expect(within(cards[0]).getByText(/table 4/i)).toBeInTheDocument();
    expect(within(cards[0]).getByText(/2×/)).toBeInTheDocument();
    expect(within(cards[0]).getByText(/poulet braisé/i)).toBeInTheDocument();
    expect(within(cards[0]).getByText(/bissap frais/i)).toBeInTheDocument();
    expect(within(cards[0]).getByText(/sans piment svp/i)).toBeInTheDocument();
    expect(within(cards[0]).getByText(/à l'instant/i)).toBeInTheDocument();

    expect(within(cards[1]).getByText(secondOrder.orderNumber)).toBeInTheDocument();
    expect(within(cards[1]).getByText(/table 7/i)).toBeInTheDocument();
    expect(within(cards[1]).getByText(/riz gras au poisson/i)).toBeInTheDocument();
  });

  it('progresses orders in 1 tap from Nouvelle to En préparation to Prête and syncs status immediately', async () => {
    const user = userEvent.setup();
    await loginAsKitchen();

    const order = await services.order.createOrder('chez-awa', 3, {
      items: [
        {
          dishId: 'dish-1',
          dishName: 'Poulet braisé',
          unitPriceFcfa: 3500,
          quantity: 1,
        },
      ],
    });

    renderApp({ initialRoute: '/cuisine', resetStorage: false });

    const newSection = (await screen.findByRole('heading', { name: /nouvelles/i })).closest(
      'section',
    )!;
    const preparingSection = screen
      .getByRole('heading', { name: /en préparation/i })
      .closest('section')!;
    const readySection = screen
      .getByRole('heading', { name: /prêtes - en attente de service/i })
      .closest('section')!;

    expect(within(newSection).getByText(order.orderNumber)).toBeInTheDocument();

    // 1-tap: Nouvelle -> En préparation
    await user.click(
      within(newSection).getByRole('button', { name: /lancer la préparation/i }),
    );

    await waitFor(() => {
      expect(within(preparingSection).getByText(order.orderNumber)).toBeInTheDocument();
    });
    expect(within(newSection).queryByText(order.orderNumber)).not.toBeInTheDocument();

    const tableOrdersPreparing = await services.order.getOrdersForTable('chez-awa', 3);
    expect(tableOrdersPreparing[0].status).toBe('preparing');

    // 1-tap: En préparation -> Prête (stays visible in Prêtes - en attente de service)
    await user.click(
      within(preparingSection).getByRole('button', { name: /commande prête/i }),
    );

    await waitFor(() => {
      expect(within(readySection).getByText(order.orderNumber)).toBeInTheDocument();
    });
    expect(within(preparingSection).queryByText(order.orderNumber)).not.toBeInTheDocument();
    expect(
      within(readySection).getByText(/en attente de service par la salle/i),
    ).toBeInTheDocument();

    const tableOrdersReady = await services.order.getOrdersForTable('chez-awa', 3);
    expect(tableOrdersReady[0].status).toBe('ready');
  });

  it('removes orders in real time when marked Servie or Annulée by the room and restores empty state', async () => {
    await loginAsKitchen();

    const readyOrder = await services.order.createOrder('chez-awa', 2, {
      items: [
        {
          dishId: 'dish-1',
          dishName: 'Poulet braisé',
          unitPriceFcfa: 3500,
          quantity: 1,
        },
      ],
    });
    await services.order.updateOrderStatus('chez-awa', readyOrder.id, 'ready');

    const pendingOrder = await services.order.createOrder('chez-awa', 5, {
      items: [
        {
          dishId: 'dish-2',
          dishName: 'Bissap frais',
          unitPriceFcfa: 1000,
          quantity: 2,
        },
      ],
    });

    renderApp({ initialRoute: '/cuisine', resetStorage: false });

    expect(await screen.findByText(readyOrder.orderNumber)).toBeInTheDocument();
    expect(screen.getByText(pendingOrder.orderNumber)).toBeInTheDocument();

    // Room marks ready order as Servie (completed)
    await act(async () => {
      await services.order.updateOrderStatus('chez-awa', readyOrder.id, 'completed');
    });

    await waitFor(() => {
      expect(screen.queryByText(readyOrder.orderNumber)).not.toBeInTheDocument();
    });
    expect(screen.getByText(pendingOrder.orderNumber)).toBeInTheDocument();

    // Room cancels the remaining order (Annulée)
    await act(async () => {
      await services.order.cancelOrder('chez-awa', pendingOrder.id, 'Erreur client');
    });

    await waitFor(() => {
      expect(screen.queryByText(pendingOrder.orderNumber)).not.toBeInTheDocument();
    });

    expect(
      await screen.findByText(/aucune commande en cours/i),
    ).toBeInTheDocument();
  });

  it('triggers visual alert and optional Web Audio beep on new order arrival, controlled by header sound toggle', async () => {
    const user = userEvent.setup();
    const beepSpy = vi.spyOn(kitchenAudio, 'playNewOrderBeep').mockReturnValue(true);

    await loginAsKitchen();
    renderApp({ initialRoute: '/cuisine', resetStorage: false });

    await screen.findByText(/aucune commande en cours/i);

    // Sound toggle is in the <header> and enabled by default
    const header = screen.getByRole('banner');
    const soundToggle = within(header).getByRole('button', { name: /son/i });
    expect(soundToggle).toHaveAttribute('aria-pressed', 'true');
    expect(within(soundToggle).getByText(/son activé/i)).toBeInTheDocument();

    // New order arrives -> triggers beep + visual notification
    let order1!: Awaited<ReturnType<typeof services.order.createOrder>>;
    await act(async () => {
      order1 = await services.order.createOrder('chez-awa', 6, {
        items: [
          {
            dishId: 'dish-1',
            dishName: 'Poulet braisé',
            unitPriceFcfa: 3500,
            quantity: 1,
          },
        ],
      });
    });

    expect(await screen.findByText(order1.orderNumber)).toBeInTheDocument();
    expect(beepSpy).toHaveBeenCalledTimes(1);
    expect(
      await screen.findByText(/nouvelle commande.*table 6/i),
    ).toBeInTheDocument();

    // Mute sound via header toggle
    await user.click(soundToggle);
    expect(soundToggle).toHaveAttribute('aria-pressed', 'false');
    expect(within(soundToggle).getByText(/son coupé/i)).toBeInTheDocument();

    // Another order arrives while muted -> no additional beep
    let order2!: Awaited<ReturnType<typeof services.order.createOrder>>;
    await act(async () => {
      order2 = await services.order.createOrder('chez-awa', 8, {
        items: [
          {
            dishId: 'dish-2',
            dishName: 'Bissap frais',
            unitPriceFcfa: 1000,
            quantity: 2,
          },
        ],
      });
    });

    expect(await screen.findByText(order2.orderNumber)).toBeInTheDocument();
    expect(beepSpy).toHaveBeenCalledTimes(1);

    // Re-enable sound -> beep triggers again on next order
    await user.click(soundToggle);
    expect(soundToggle).toHaveAttribute('aria-pressed', 'true');

    await act(async () => {
      await services.order.createOrder('chez-awa', 9, {
        items: [
          {
            dishId: 'dish-3',
            dishName: 'Riz gras au poisson',
            unitPriceFcfa: 4000,
            quantity: 1,
          },
        ],
      });
    });

    await waitFor(() => {
      expect(beepSpy).toHaveBeenCalledTimes(2);
    });
  });
});
