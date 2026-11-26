import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { renderApp } from '@/test/renderApp';
import { services } from '@/services';
import { setMockLatencyMs } from '@/services/mock/services';
import { resetMockStorage } from '@/services/mock/storage';

async function loginAsStaff() {
  await services.auth.login({
    email: 'salle@chezawa.bj',
    password: 'salle123',
  });
}

describe('Staff room dashboard (/salle)', () => {
  beforeEach(() => {
    setMockLatencyMs(0);
    resetMockStorage();
    window.localStorage.clear();
  });

  it('displays all tables in real time with status badges, ready counts, FCFA totals, priority highlights and status filters', async () => {
    const user = userEvent.setup();
    await loginAsStaff();

    // Table 2: occupied with 1 ready order (7 000 FCFA)
    const orderT2 = await services.order.createOrder('chez-awa', 2, {
      items: [
        {
          dishId: 'dish-1',
          dishName: 'Riz au gras & Poulet braisé',
          unitPriceFcfa: 3500,
          quantity: 2,
        },
      ],
    });
    await services.order.updateOrderStatus('chez-awa', orderT2.id, 'ready');

    // Table 5: bill_requested (4 000 FCFA)
    await services.order.createOrder('chez-awa', 5, {
      items: [
        {
          dishId: 'dish-2',
          dishName: 'Igname pilée sauce arachide',
          unitPriceFcfa: 4000,
          quantity: 1,
        },
      ],
    });
    await services.table.requestBill('chez-awa', 5);

    // Table 8: paid (1 000 FCFA)
    await services.order.createOrder('chez-awa', 8, {
      items: [
        {
          dishId: 'dish-3',
          dishName: 'Jus de bissap frais',
          unitPriceFcfa: 1000,
          quantity: 1,
        },
      ],
    });
    await services.payment.markPaidAtCounter('chez-awa', 8, { method: 'cash' });

    renderApp({ initialRoute: '/salle', resetStorage: false });

    expect(
      await screen.findByRole('heading', { name: /espace caisse \/ serveur/i }),
    ).toBeInTheDocument();

    // All 12 tables rendered
    const table2Btn = await screen.findByRole('button', { name: /table 2\b/i });
    const table5Btn = screen.getByRole('button', { name: /table 5\b/i });
    const table8Btn = screen.getByRole('button', { name: /table 8\b/i });
    const table1Btn = screen.getByRole('button', { name: /table 1\b/i });

    expect(within(table1Btn).getByText('Libre')).toBeInTheDocument();
    expect(within(table1Btn).getByText('0 FCFA')).toBeInTheDocument();

    expect(within(table2Btn).getByText('En cours')).toBeInTheDocument();
    expect(within(table2Btn).getByText(/1 prête/i)).toBeInTheDocument();
    expect(within(table2Btn).getByText('7 000 FCFA')).toBeInTheDocument();
    expect(table2Btn).toHaveAttribute('data-priority', 'true');

    expect(within(table5Btn).getByText('Addition demandée')).toBeInTheDocument();
    expect(within(table5Btn).getByText('4 000 FCFA')).toBeInTheDocument();
    expect(table5Btn).toHaveAttribute('data-priority', 'true');

    expect(within(table8Btn).getByText('Payée')).toBeInTheDocument();
    expect(within(table8Btn).getByText('1 000 FCFA')).toBeInTheDocument();
    expect(table8Btn).toHaveAttribute('data-priority', 'false');

    // Quick status filters
    const filterNav = screen.getByRole('group', { name: /filtrer par statut/i });
    await user.click(within(filterNav).getByRole('button', { name: /prioritaires/i }));
    expect(screen.getByRole('button', { name: /table 2\b/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /table 5\b/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /table 1\b/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /table 8\b/i })).not.toBeInTheDocument();

    await user.click(within(filterNav).getByRole('button', { name: /payée/i }));
    expect(screen.getByRole('button', { name: /table 8\b/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /table 2\b/i })).not.toBeInTheDocument();

    await user.click(within(filterNav).getByRole('button', { name: /toutes/i }));

    // Real-time update: Table 3 receives a new order and requests bill
    await act(async () => {
      await services.order.createOrder('chez-awa', 3, {
        items: [
          {
            dishId: 'dish-4',
            dishName: 'Tilapia braisé & Alloco',
            unitPriceFcfa: 4500,
            quantity: 1,
          },
        ],
      });
      await services.table.requestBill('chez-awa', 3);
    });

    await waitFor(() => {
      const table3Btn = screen.getByRole('button', { name: /table 3\b/i });
      expect(within(table3Btn).getByText('Addition demandée')).toBeInTheDocument();
      expect(within(table3Btn).getByText('4 500 FCFA')).toBeInTheDocument();
      expect(table3Btn).toHaveAttribute('data-priority', 'true');
    });
  });

  it('opens table detail with full round history (including cancelled) and marks a ready round as Servie', async () => {
    const user = userEvent.setup();
    await loginAsStaff();

    const readyOrder = await services.order.createOrder('chez-awa', 4, {
      items: [
        {
          dishId: 'dish-1',
          dishName: 'Riz au gras & Poulet braisé',
          unitPriceFcfa: 3500,
          quantity: 1,
        },
      ],
      kitchenNote: 'Sauce à part',
    });
    await services.order.updateOrderStatus('chez-awa', readyOrder.id, 'ready');

    const cancelledOrder = await services.order.createOrder('chez-awa', 4, {
      items: [
        {
          dishId: 'dish-2',
          dishName: 'Jus de bissap frais',
          unitPriceFcfa: 1000,
          quantity: 2,
        },
      ],
    });
    await services.order.cancelOrder('chez-awa', cancelledOrder.id, 'Erreur de table');

    renderApp({ initialRoute: '/salle', resetStorage: false });

    const table4Btn = await screen.findByRole('button', { name: /table 4\b/i });
    await user.click(table4Btn);

    const dialog = await screen.findByRole('dialog', { name: /table 4/i });
    expect(within(dialog).getByText(readyOrder.orderNumber)).toBeInTheDocument();
    expect(within(dialog).getByText('Prête')).toBeInTheDocument();
    expect(within(dialog).getByText(/sauce à part/i)).toBeInTheDocument();

    // Cancelled round still visible in history with reason, excluded from total
    expect(within(dialog).getByText(cancelledOrder.orderNumber)).toBeInTheDocument();
    expect(within(dialog).getByText('Annulée')).toBeInTheDocument();
    expect(within(dialog).getByText(/erreur de table/i)).toBeInTheDocument();
    expect(within(dialog).getByTestId('table-detail-total')).toHaveTextContent('3 500 FCFA');

    // Mark ready round as Servie
    await user.click(within(dialog).getByRole('button', { name: /marquer servie/i }));

    await waitFor(() => {
      expect(within(dialog).getByText('Servie')).toBeInTheDocument();
    });
    expect(
      within(dialog).queryByRole('button', { name: /marquer servie/i }),
    ).not.toBeInTheDocument();

    // Kitchen active queue no longer contains the served order
    const activeKitchenOrders = await services.order.getActiveOrders('chez-awa');
    expect(activeKitchenOrders.some((o) => o.id === readyOrder.id)).toBe(false);
  });

  it('cancels an unpaid round via confirmation modal with optional reason, deducts it from table total and removes it from Kitchen', async () => {
    const user = userEvent.setup();
    await loginAsStaff();

    const keptOrder = await services.order.createOrder('chez-awa', 6, {
      items: [
        {
          dishId: 'dish-1',
          dishName: 'Riz au gras & Poulet braisé',
          unitPriceFcfa: 3500,
          quantity: 1,
        },
      ],
    });
    await services.order.updateOrderStatus('chez-awa', keptOrder.id, 'completed');

    const preparingOrder = await services.order.createOrder('chez-awa', 6, {
      items: [
        {
          dishId: 'dish-2',
          dishName: 'Tilapia braisé & Alloco',
          unitPriceFcfa: 4500,
          quantity: 1,
        },
      ],
    });
    await services.order.updateOrderStatus('chez-awa', preparingOrder.id, 'preparing');

    renderApp({ initialRoute: '/salle', resetStorage: false });

    await user.click(await screen.findByRole('button', { name: /table 6\b/i }));
    const detailDialog = await screen.findByRole('dialog', { name: /table 6/i });
    expect(within(detailDialog).getByTestId('table-detail-total')).toHaveTextContent(
      '8 000 FCFA',
    );

    // Only the unpaid preparingOrder has « Annuler / Refuser », not the completed keptOrder
    const cancelButtons = within(detailDialog).getAllByRole('button', {
      name: /annuler \/ refuser/i,
    });
    expect(cancelButtons).toHaveLength(1);

    await user.click(cancelButtons[0]);

    const confirmDialog = await screen.findByRole('dialog', {
      name: new RegExp(`annuler / refuser ${preparingOrder.orderNumber}`, 'i'),
    });

    await user.type(
      within(confirmDialog).getByLabelText(/motif/i),
      'Rupture de tilapia',
    );
    await user.click(
      within(confirmDialog).getByRole('button', { name: /confirmer l'annulation/i }),
    );

    // Returns to table detail with updated status, reason, and deducted total
    const updatedDetail = await screen.findByRole('dialog', { name: /table 6/i });
    await waitFor(() => {
      expect(within(updatedDetail).getByTestId('table-detail-total')).toHaveTextContent(
        '3 500 FCFA',
      );
    });
    expect(within(updatedDetail).getByText('Annulée')).toBeInTheDocument();
    expect(within(updatedDetail).getByText(/rupture de tilapia/i)).toBeInTheDocument();

    // Removed from active Kitchen queue
    const activeKitchenOrders = await services.order.getActiveOrders('chez-awa');
    expect(activeKitchenOrders.some((o) => o.id === preparingOrder.id)).toBe(false);
  });

  it('checks out occupied and bill_requested tables at counter with Espèces or TPE, triggers digital receipt, and blocks checkout when all rounds are cancelled', async () => {
    const user = userEvent.setup();
    await loginAsStaff();

    // Table 7: bill_requested -> pay with Espèces
    const orderT7 = await services.order.createOrder('chez-awa', 7, {
      items: [
        {
          dishId: 'dish-1',
          dishName: 'Riz au gras & Poulet braisé',
          unitPriceFcfa: 3500,
          quantity: 2,
        },
      ],
    });
    await services.table.requestBill('chez-awa', 7);

    // Table 9: occupied -> pay with TPE
    const orderT9 = await services.order.createOrder('chez-awa', 9, {
      items: [
        {
          dishId: 'dish-2',
          dishName: 'Igname pilée sauce arachide',
          unitPriceFcfa: 4000,
          quantity: 1,
        },
      ],
    });

    // Table 10: occupied but all rounds cancelled -> cannot pay
    const cancelledT10 = await services.order.createOrder('chez-awa', 10, {
      items: [
        {
          dishId: 'dish-3',
          dishName: 'Jus de bissap frais',
          unitPriceFcfa: 1000,
          quantity: 1,
        },
      ],
    });
    await services.order.cancelOrder('chez-awa', cancelledT10.id);

    renderApp({ initialRoute: '/salle', resetStorage: false });

    // 1. Table 7 (bill_requested) -> Espèces
    await user.click(await screen.findByRole('button', { name: /table 7\b/i }));
    const detailT7 = await screen.findByRole('dialog', { name: /table 7/i });
    await user.click(
      within(detailT7).getByRole('button', { name: /marquer payée \(caisse\)/i }),
    );

    const checkoutT7 = await screen.findByRole('dialog', {
      name: /encaissement en caisse - table 7/i,
    });
    const especesRadio = within(checkoutT7).getByRole('radio', { name: /espèces/i });
    await user.click(especesRadio);
    expect(especesRadio).toBeChecked();

    await user.click(
      within(checkoutT7).getByRole('button', {
        name: /confirmer l'encaissement.*7 000 fcfa/i,
      }),
    );

    const paidDetailT7 = await screen.findByRole('dialog', { name: /table 7/i });
    await waitFor(() => {
      expect(within(paidDetailT7).getByText('Payée')).toBeInTheDocument();
    });
    expect(
      within(paidDetailT7).queryByRole('button', { name: /marquer payée \(caisse\)/i }),
    ).not.toBeInTheDocument();

    // Digital receipt is now available for the client session
    const receiptT7 = await services.payment.getReceiptForSession(
      'chez-awa',
      orderT7.sessionId,
    );
    expect(receiptT7).not.toBeNull();
    expect(receiptT7?.channel).toBe('cash');
    expect(receiptT7?.totalFcfa).toBe(7000);

    await user.click(within(paidDetailT7).getByRole('button', { name: /fermer/i }));

    // 2. Table 9 (occupied) -> TPE
    await user.click(screen.getByRole('button', { name: /table 9\b/i }));
    const detailT9 = await screen.findByRole('dialog', { name: /table 9/i });
    await user.click(
      within(detailT9).getByRole('button', { name: /marquer payée \(caisse\)/i }),
    );

    const checkoutT9 = await screen.findByRole('dialog', {
      name: /encaissement en caisse - table 9/i,
    });
    const tpeRadio = within(checkoutT9).getByRole('radio', { name: /carte/i });
    await user.click(tpeRadio);
    expect(tpeRadio).toBeChecked();

    await user.click(
      within(checkoutT9).getByRole('button', {
        name: /confirmer l'encaissement.*4 000 fcfa/i,
      }),
    );

    const paidDetailT9 = await screen.findByRole('dialog', { name: /table 9/i });
    await waitFor(() => {
      expect(within(paidDetailT9).getByText('Payée')).toBeInTheDocument();
    });

    const receiptT9 = await services.payment.getReceiptForSession(
      'chez-awa',
      orderT9.sessionId,
    );
    expect(receiptT9?.channel).toBe('tpe');
    expect(receiptT9?.totalFcfa).toBe(4000);

    await user.click(within(paidDetailT9).getByRole('button', { name: /fermer/i }));

    // 3. Table 10 (all rounds cancelled) -> no counter checkout button
    await user.click(screen.getByRole('button', { name: /table 10\b/i }));
    const detailT10 = await screen.findByRole('dialog', { name: /table 10/i });
    expect(
      within(detailT10).queryByRole('button', { name: /marquer payée \(caisse\)/i }),
    ).not.toBeInTheDocument();
  });

  it('releases a paid table after confirmation and resets it to Libre with a fresh session', async () => {
    const user = userEvent.setup();
    await loginAsStaff();

    await services.order.createOrder('chez-awa', 11, {
      items: [
        {
          dishId: 'dish-1',
          dishName: 'Riz au gras & Poulet braisé',
          unitPriceFcfa: 3500,
          quantity: 1,
        },
      ],
    });
    await services.payment.markPaidAtCounter('chez-awa', 11, { method: 'tpe' });

    renderApp({ initialRoute: '/salle', resetStorage: false });

    await user.click(await screen.findByRole('button', { name: /table 11\b/i }));
    const detailDialog = await screen.findByRole('dialog', { name: /table 11/i });
    expect(within(detailDialog).getByText('Payée')).toBeInTheDocument();

    // Paid table orders cannot be cancelled
    expect(
      within(detailDialog).queryByRole('button', { name: /annuler \/ refuser/i }),
    ).not.toBeInTheDocument();

    await user.click(
      within(detailDialog).getByRole('button', { name: /libérer la table/i }),
    );

    const releaseDialog = await screen.findByRole('dialog', {
      name: /libérer la table 11/i,
    });
    await user.click(
      within(releaseDialog).getByRole('button', { name: /confirmer la libération/i }),
    );

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    const table11Btn = screen.getByRole('button', { name: /table 11\b/i });
    await waitFor(() => {
      expect(within(table11Btn).getByText('Libre')).toBeInTheDocument();
      expect(within(table11Btn).getByText('0 FCFA')).toBeInTheDocument();
    });

    const table11 = await services.table.getTable('chez-awa', 11);
    expect(table11?.status).toBe('free');
    expect(table11?.activeSessionId).toBeNull();
  });
});
