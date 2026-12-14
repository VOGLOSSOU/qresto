import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { services } from '@/services';
import { renderApp } from '@/test/renderApp';

function setNavigatorOnline(online: boolean) {
  Object.defineProperty(window.navigator, 'onLine', {
    configurable: true,
    value: online,
  });
}

describe('Full end-to-end Juna QResto flow (Client -> Cuisine -> Salle -> Admin)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    setNavigatorOnline(true);
  });

  afterEach(() => {
    setNavigatorOnline(true);
    vi.restoreAllMocks();
  });

  it('completes the full real flow across all 4 spaces without internal mocks', async () => {
    const user = userEvent.setup();

    // =========================================================================
    // 1. CLIENT: Orders 2 rounds at Table 5 (Chez Awa)
    // =========================================================================
    const clientView1 = renderApp({ initialRoute: '/r/chez-awa/t/5', resetStorage: true });

    await screen.findByText('Riz au gras & Poulet braisé');

    // Round 1: 2x Riz au gras & Poulet braisé (2 * 3 500 = 7 000 FCFA)
    await user.click(screen.getByRole('button', { name: /ajouter riz au gras/i }));
    await user.click(screen.getByRole('button', { name: /ajouter 1 riz au gras/i }));

    await user.click(screen.getByRole('button', { name: /voir le panier/i }));
    const cartDialog1 = await screen.findByRole('dialog', { name: /votre panier/i });
    await user.click(within(cartDialog1).getByRole('button', { name: /envoyer en cuisine/i }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    // Round 2: 1x Igname pilée sauce arachide (4 000 FCFA — will be cancelled as error in Salle)
    await user.click(screen.getByRole('button', { name: /ajouter igname pilée/i }));
    await user.click(screen.getByRole('button', { name: /voir le panier/i }));
    const cartDialog2 = await screen.findByRole('dialog', { name: /votre panier/i });
    await user.click(within(cartDialog2).getByRole('button', { name: /envoyer en cuisine/i }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    clientView1.unmount();

    // =========================================================================
    // 2. CUISINE: Logs in, starts preparation, and marks both rounds ready
    // =========================================================================
    await services.auth.login({ email: 'cuisine@chezawa.bj', password: 'cuisine123' });
    const kitchenView = renderApp({ initialRoute: '/cuisine', resetStorage: false });

    await screen.findByText('CMD-001');
    expect(screen.getByText('CMD-002')).toBeInTheDocument();

    // Advance CMD-001: pending -> preparing -> ready
    const startButtons = screen.getAllByRole('button', { name: /lancer la préparation/i });
    expect(startButtons).toHaveLength(2);
    await user.click(startButtons[0]);
    await user.click(screen.getByRole('button', { name: /lancer la préparation/i }));

    // Both are now in "En préparation", mark both ready
    const readyButtons = await screen.findAllByRole('button', { name: /commande prête/i });
    expect(readyButtons).toHaveLength(2);
    await user.click(readyButtons[0]);
    await user.click(screen.getByRole('button', { name: /commande prête/i }));

    await waitFor(() => {
      expect(screen.queryByRole('button', { name: /commande prête/i })).not.toBeInTheDocument();
    });

    kitchenView.unmount();
    await services.auth.logout();

    // =========================================================================
    // 3. CAISSE / SERVEUR: Serves Round 1 and cancels Round 2 (error)
    // =========================================================================
    await services.auth.login({ email: 'salle@chezawa.bj', password: 'salle123' });
    const staffView1 = renderApp({ initialRoute: '/salle', resetStorage: false });

    const table5Card = await screen.findByRole('button', { name: /table 5/i });
    await user.click(table5Card);

    const detailPanel = await screen.findByRole('dialog', { name: /^table 5$/i });
    expect(within(detailPanel).getByText('CMD-001')).toBeInTheDocument();
    expect(within(detailPanel).getByText('CMD-002')).toBeInTheDocument();

    // Serve Round 1 (CMD-001)
    const serveButtons = within(detailPanel).getAllByRole('button', {
      name: /marquer servie/i,
    });
    await user.click(serveButtons[0]);

    await waitFor(() => {
      expect(within(detailPanel).getByText('Servie')).toBeInTheDocument();
    });

    // Cancel Round 2 (CMD-002)
    const cancelButtons = within(detailPanel).getAllByRole('button', { name: /annuler/i });
    await user.click(cancelButtons[cancelButtons.length - 1]);

    const cancelDialog = await screen.findByRole('dialog', { name: /annuler \/ refuser/i });
    await user.type(within(cancelDialog).getByLabelText(/motif/i), 'Erreur de saisie');
    await user.click(
      within(cancelDialog).getByRole('button', { name: /confirmer l'annulation/i }),
    );

    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: /annuler \/ refuser/i })).not.toBeInTheDocument();
    });
    const refreshedDetailPanel = await screen.findByRole('dialog', { name: /^table 5$/i });
    expect(await within(refreshedDetailPanel).findByText('Annulée')).toBeInTheDocument();
    // Billable total on Table 5 is now 7 000 FCFA (4 000 FCFA cancelled)
    expect(within(refreshedDetailPanel).getByTestId('table-detail-total')).toHaveTextContent(
      '7 000 FCFA',
    );

    staffView1.unmount();
    await services.auth.logout();

    // =========================================================================
    // 4. CLIENT: Views bill, adds 10% tip, pays via FeexPay, gets digital receipt
    // =========================================================================
    const clientView2 = renderApp({ initialRoute: '/r/chez-awa/t/5', resetStorage: false });

    await screen.findByText('Riz au gras & Poulet braisé');
    await user.click(screen.getByRole('button', { name: /ma note/i }));

    expect(
      await screen.findByRole('heading', { name: /ma note - table 5/i }),
    ).toBeInTheDocument();
    expect(screen.getByTestId('bill-total-amount')).toHaveTextContent('7 000 FCFA');

    // Select 10 % tip -> 700 FCFA tip -> 7 700 FCFA total
    await user.click(screen.getByLabelText('10 %'));
    expect(screen.getByTestId('bill-total-amount')).toHaveTextContent('7 700 FCFA');

    // Pay with FeexPay (MTN MoMo + valid 10-digit +229 number)
    await user.click(screen.getByLabelText(/mtn momo/i));
    await user.type(screen.getByLabelText(/numéro mobile money/i), '0197123456');
    await user.click(screen.getByRole('button', { name: /payer 7 700 fcfa par mobile money/i }));

    // Confirm simulated FeexPay USSD validation
    const confirmPaymentBtn = await screen.findByRole('button', {
      name: /simuler succès/i,
    });
    await user.click(confirmPaymentBtn);

    // Digital receipt is shown with 7 700 FCFA total
    expect(
      await screen.findByRole('heading', { name: /reçu numérique/i }),
    ).toBeInTheDocument();
    expect(screen.getByText('7 700 FCFA')).toBeInTheDocument();
    expect(screen.getAllByText(/table 5/i).length).toBeGreaterThanOrEqual(1);

    clientView2.unmount();

    // =========================================================================
    // 5. CAISSE / SERVEUR: Releases Table 5 after payment
    // =========================================================================
    await services.auth.login({ email: 'salle@chezawa.bj', password: 'salle123' });
    const staffView2 = renderApp({ initialRoute: '/salle', resetStorage: false });

    const paidTable5Card = await screen.findByRole('button', { name: /table 5/i });
    expect(paidTable5Card).toHaveTextContent('Payée');
    await user.click(paidTable5Card);

    const paidDetailPanel = await screen.findByRole('dialog', {
      name: /^table 5$/i,
    });
    await user.click(
      within(paidDetailPanel).getByRole('button', { name: /libérer la table/i }),
    );

    const releaseDialog = await screen.findByRole('dialog', {
      name: /libérer la table 5/i,
    });
    await user.click(
      within(releaseDialog).getByRole('button', { name: /confirmer la libération/i }),
    );

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /table 5/i })).toHaveTextContent('Libre');
    });

    staffView2.unmount();
    await services.auth.logout();

    // =========================================================================
    // 6. ADMIN: Sees the 7 700 FCFA FeexPay payment in daily revenue KPIs
    // =========================================================================
    await services.auth.login({ email: 'gerant@chezawa.bj', password: 'gerant123' });
    const adminView = renderApp({
      initialRoute: '/admin/encaissements',
      resetStorage: false,
    });

    await screen.findByRole('heading', { name: /encaissements du jour/i });

    const totalKpi = screen.getByTestId('kpi-total-collected');
    expect(totalKpi).toHaveTextContent('7 700 FCFA');
    expect(totalKpi).toHaveTextContent('1 encaissement');

    const channelKpi = screen.getByTestId('kpi-channel-split');
    expect(channelKpi).toHaveTextContent('7 700 FCFA');

    const revenueTable = screen.getByRole('table');
    expect(within(revenueTable).getByText('Table 5')).toBeInTheDocument();
    expect(within(revenueTable).getByText('7 700 FCFA')).toBeInTheDocument();
    expect(within(revenueTable).getByText(/mtn momo/i)).toBeInTheDocument();

    adminView.unmount();
  });

  it('shows the non-blocking global banner on offline drop and service failure, and recovers on Réessayer', async () => {
    const user = userEvent.setup();
    const view = renderApp({ initialRoute: '/login', resetStorage: true });
    view.unmount();

    await services.auth.login({ email: 'cuisine@chezawa.bj', password: 'cuisine123' });

    const originalGetActiveOrders = services.order.getActiveOrders.bind(services.order);
    let shouldFail = true;
    vi.spyOn(services.order, 'getActiveOrders').mockImplementation(async (slug) => {
      if (shouldFail) {
        throw new Error('Service cuisine temporairement indisponible.');
      }
      return originalGetActiveOrders(slug);
    });

    const kitchenView = renderApp({ initialRoute: '/cuisine', resetStorage: false });

    const banner = await screen.findByTestId('network-status-banner');
    expect(banner).toHaveTextContent(/service cuisine temporairement indisponible/i);

    // Service recovers and user clicks Réessayer on the top banner
    shouldFail = false;
    await user.click(within(banner).getByRole('button', { name: /réessayer/i }));

    await waitFor(() => {
      expect(screen.queryByTestId('network-status-banner')).not.toBeInTheDocument();
    });
    expect(await screen.findByText(/aucune commande en cours/i)).toBeInTheDocument();

    // Simulate offline drop -> banner appears without hiding the page content
    act(() => {
      setNavigatorOnline(false);
      window.dispatchEvent(new Event('offline'));
    });

    const offlineBanner = screen.getByTestId('network-status-banner');
    expect(offlineBanner).toHaveTextContent(/connexion interrompue/i);
    expect(screen.getByText(/aucune commande en cours/i)).toBeInTheDocument();

    // Come back online -> banner disappears automatically
    act(() => {
      setNavigatorOnline(true);
      window.dispatchEvent(new Event('online'));
    });

    await waitFor(() => {
      expect(screen.queryByTestId('network-status-banner')).not.toBeInTheDocument();
    });

    kitchenView.unmount();
  });
});
