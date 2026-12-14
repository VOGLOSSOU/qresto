import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { services } from '@/services';
import { renderApp } from '@/test/renderApp';

describe('Client bill (Ma note), tip, FeexPay / counter payment, and digital receipt', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  it('lists all shared table rounds in real time with status badges and excludes cancelled rounds from subtotal', async () => {
    const user = userEvent.setup();

    // Another guest at table 5 sends two rounds
    const round1 = await services.order.createOrder('chez-awa', 5, {
      items: [
        {
          dishId: 'dish-riz-gras',
          dishName: 'Riz au gras & Poulet braisé',
          unitPriceFcfa: 3500,
          quantity: 1,
        },
      ],
      kitchenNote: 'Sans piment',
    });
    const round2 = await services.order.createOrder('chez-awa', 5, {
      items: [
        {
          dishId: 'dish-bissap',
          dishName: 'Jus de bissap frais',
          unitPriceFcfa: 1000,
          quantity: 2,
        },
      ],
    });
    const round3 = await services.order.createOrder('chez-awa', 5, {
      items: [
        {
          dishId: 'dish-degue',
          dishName: 'Dégué au yaourt vanillé',
          unitPriceFcfa: 1500,
          quantity: 1,
        },
      ],
    });

    await services.order.updateOrderStatus('chez-awa', round1.id, 'preparing');
    await services.order.updateOrderStatus('chez-awa', round2.id, 'ready');
    await services.order.cancelOrder('chez-awa', round3.id, 'Plat épuisé');

    renderApp({ initialRoute: '/r/chez-awa/t/5', resetStorage: false });

    await screen.findByText('Riz au gras & Poulet braisé');
    await user.click(screen.getByRole('button', { name: /ma note/i }));

    expect(await screen.findByRole('heading', { name: /ma note - table 5/i })).toBeInTheDocument();
    expect(screen.getByText('En préparation')).toBeInTheDocument();
    expect(screen.getByText('Prête')).toBeInTheDocument();
    expect(screen.getByText('Annulée')).toBeInTheDocument();
    expect(screen.getByText(/motif d'annulation : plat épuisé/i)).toBeInTheDocument();

    // Subtotal = 3 500 + 2 000 = 5 500 FCFA (cancelled 1 500 FCFA excluded)
    expect(screen.getByTestId('bill-total-amount')).toHaveTextContent('5 500 FCFA');

    // Real-time update from kitchen/staff: round 2 becomes completed ("Servie")
    await act(async () => {
      await services.order.updateOrderStatus('chez-awa', round2.id, 'completed');
    });

    expect(await screen.findByText('Servie')).toBeInTheDocument();
  });

  it('updates total instantaneously for Aucun, 5 %, 10 %, and custom FCFA tips', async () => {
    const user = userEvent.setup();

    await services.order.createOrder('chez-awa', 6, {
      items: [
        {
          dishId: 'dish-riz-gras',
          dishName: 'Riz au gras & Poulet braisé',
          unitPriceFcfa: 3500,
          quantity: 2,
        },
      ],
    });

    renderApp({ initialRoute: '/r/chez-awa/t/6', resetStorage: false });
    await screen.findByText('Riz au gras & Poulet braisé');
    await user.click(screen.getByRole('button', { name: /ma note/i }));

    // Base subtotal: 7 000 FCFA
    expect(await screen.findByTestId('bill-total-amount')).toHaveTextContent('7 000 FCFA');

    await user.click(screen.getByLabelText('5 %'));
    expect(screen.getByTestId('bill-total-amount')).toHaveTextContent('7 350 FCFA');

    await user.click(screen.getByLabelText('10 %'));
    expect(screen.getByTestId('bill-total-amount')).toHaveTextContent('7 700 FCFA');

    await user.click(screen.getByLabelText('Montant libre'));
    const customInput = screen.getByLabelText(/montant du pourboire/i);
    await user.type(customInput, '1250');
    expect(screen.getByTestId('bill-total-amount')).toHaveTextContent('8 250 FCFA');

    await user.click(screen.getByLabelText('Aucun'));
    expect(screen.getByTestId('bill-total-amount')).toHaveTextContent('7 000 FCFA');
  });

  it('validates +229 phone number, simulates FeexPay failure/expiration with retry, and displays printable receipt on success', async () => {
    const user = userEvent.setup();
    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => {});

    try {
      await services.order.createOrder('chez-awa', 7, {
        items: [
          {
            dishId: 'dish-riz-gras',
            dishName: 'Riz au gras & Poulet braisé',
            unitPriceFcfa: 3500,
            quantity: 1,
          },
        ],
      });

      renderApp({ initialRoute: '/r/chez-awa/t/7', resetStorage: false });
      await screen.findByText('Riz au gras & Poulet braisé');
      await user.click(screen.getByRole('button', { name: /ma note/i }));

      // Add 10 % tip -> 3 850 FCFA
      await user.click(screen.getByLabelText('10 %'));
      await user.click(screen.getByLabelText(/moov money/i));

      const phoneInput = screen.getByLabelText(/numéro mobile money/i);
      await user.type(phoneInput, '97123456'); // only 8 digits -> invalid
      await user.click(screen.getByRole('button', { name: /payer 3 850 fcfa par mobile money/i }));

      expect(
        screen.getByText(/veuillez saisir un numéro béninois valide de 10 chiffres/i),
      ).toBeInTheDocument();
      expect(phoneInput).toHaveFocus();

      // Fix to valid 10-digit +229 number
      await user.clear(phoneInput);
      await user.type(phoneInput, '+229 01 97 12 34 56');
      await user.click(screen.getByRole('button', { name: /payer 3 850 fcfa par mobile money/i }));

      // Waiting screen with simulation panel
      expect(
        await screen.findByText(/en attente de confirmation sur votre téléphone/i),
      ).toBeInTheDocument();
      expect(screen.getByText(/\+2290197123456/)).toBeInTheDocument();

      // Simulate failure -> error + retry
      await user.click(screen.getByRole('button', { name: /simuler échec/i }));
      expect(screen.getByText(/paiement non abouti/i)).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: /réessayer/i }));

      // Submit again -> simulate expiration -> error + retry
      await user.click(screen.getByRole('button', { name: /payer 3 850 fcfa par mobile money/i }));
      await user.click(screen.getByRole('button', { name: /simuler expiration/i }));
      expect(screen.getByText(/demande de paiement expirée/i)).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: /réessayer/i }));

      // Submit again -> simulate success -> digital receipt
      await user.click(screen.getByRole('button', { name: /payer 3 850 fcfa par mobile money/i }));
      await user.click(screen.getByRole('button', { name: /simuler succès/i }));

      expect(await screen.findByRole('heading', { name: /reçu numérique/i })).toBeInTheDocument();
      expect(screen.getByText(/JQR-\d{6}/)).toBeInTheDocument();
      expect(screen.getByText('Mobile Money (Moov Money)')).toBeInTheDocument();
      expect(screen.getByText('350 FCFA')).toBeInTheDocument();
      expect(screen.getByText('3 850 FCFA')).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: /imprimer \/ enregistrer en pdf/i }));
      expect(printSpy).toHaveBeenCalledTimes(1);
    } finally {
      printSpy.mockRestore();
    }
  });

  it('handles counter bill request, allows new round before paid, and switches in real time to receipt when paid at counter', async () => {
    const user = userEvent.setup();

    await services.order.createOrder('chez-awa', 8, {
      items: [
        {
          dishId: 'dish-bissap',
          dishName: 'Jus de bissap frais',
          unitPriceFcfa: 1000,
          quantity: 2,
        },
      ],
    });

    renderApp({ initialRoute: '/r/chez-awa/t/8', resetStorage: false });
    await screen.findByText('Riz au gras & Poulet braisé');
    await user.click(screen.getByRole('button', { name: /ma note/i }));

    await user.click(screen.getByRole('button', { name: /payer en caisse/i }));

    expect(await screen.findByText(/addition demandée en caisse/i)).toBeInTheDocument();
    const tableAfterRequest = await services.table.getTable('chez-awa', 8);
    expect(tableAfterRequest?.status).toBe('bill_requested');

    // Client can still return to menu and send another round, transitioning table back to occupied
    await user.click(screen.getByRole('button', { name: /retour au menu/i }));
    await user.click(screen.getByRole('button', { name: 'Ajouter Dégué au yaourt vanillé' }));
    await user.click(screen.getByRole('button', { name: /voir le panier/i }));
    await user.click(screen.getByRole('button', { name: /envoyer en cuisine/i }));

    await waitFor(async () => {
      const tableAfterNewRound = await services.table.getTable('chez-awa', 8);
      expect(tableAfterNewRound?.status).toBe('occupied');
    });

    // Staff marks table paid at counter in real time -> client automatically sees digital receipt
    await act(async () => {
      await services.payment.markPaidAtCounter('chez-awa', 8, { method: 'cash' });
    });

    expect(await screen.findByRole('heading', { name: /reçu numérique/i })).toBeInTheDocument();
    expect(screen.getByText('Caisse (Espèces)')).toBeInTheDocument();
    expect(screen.getAllByText('3 500 FCFA')).toHaveLength(2);
  });

  it('keeps the receipt consultable after server releases the table and allows returning to menu', async () => {
    const user = userEvent.setup();

    await services.order.createOrder('chez-awa', 9, {
      items: [
        {
          dishId: 'dish-bissap',
          dishName: 'Jus de bissap frais',
          unitPriceFcfa: 1000,
          quantity: 1,
        },
      ],
    });

    const firstRender = renderApp({ initialRoute: '/r/chez-awa/t/9', resetStorage: false });
    await screen.findByText('Riz au gras & Poulet braisé');

    // Counter payment transitions this active client tab to the receipt
    await act(async () => {
      await services.payment.markPaidAtCounter('chez-awa', 9, { method: 'tpe' });
    });

    expect(await screen.findByRole('heading', { name: /reçu numérique/i })).toBeInTheDocument();
    expect(screen.getByText('Caisse (Carte)')).toBeInTheDocument();

    // Server manually releases the table -> receipt remains displayed in this client tab
    await act(async () => {
      await services.table.releaseTable('chez-awa', 9);
    });

    expect(await screen.findByText(/la table a été libérée/i)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /reçu numérique/i })).toBeInTheDocument();

    // Even after a page reload in the same tab (sessionStorage intact), receipt is still shown
    firstRender.unmount();
    renderApp({ initialRoute: '/r/chez-awa/t/9', resetStorage: false });

    expect(await screen.findByRole('heading', { name: /reçu numérique/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /retour au menu/i }));

    expect(await screen.findByText('Riz au gras & Poulet braisé')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Ajouter Riz au gras & Poulet braisé' }),
    ).toBeEnabled();
  });

  it('blocks new orders with a clear message when a new guest accesses a paid table not yet released', async () => {
    await services.order.createOrder('chez-awa', 10, {
      items: [
        {
          dishId: 'dish-bissap',
          dishName: 'Jus de bissap frais',
          unitPriceFcfa: 1000,
          quantity: 1,
        },
      ],
    });
    await services.payment.markPaidAtCounter('chez-awa', 10, { method: 'cash' });

    // Brand new client tab (empty sessionStorage) scans QR for table 10 while it is still paid
    renderApp({ initialRoute: '/r/chez-awa/t/10', resetStorage: false });

    expect(await screen.findByText(/cette table est déjà payée/i)).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Ajouter Riz au gras & Poulet braisé' }),
    ).toBeDisabled();
    expect(screen.queryByRole('heading', { name: /reçu numérique/i })).not.toBeInTheDocument();

    // Once staff releases the table, ordering unlocks in real time
    await act(async () => {
      await services.table.releaseTable('chez-awa', 10);
    });

    await waitFor(() => {
      expect(screen.queryByText(/cette table est déjà payée/i)).not.toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: 'Ajouter Riz au gras & Poulet braisé' }),
      ).toBeEnabled();
    });
  });
});
