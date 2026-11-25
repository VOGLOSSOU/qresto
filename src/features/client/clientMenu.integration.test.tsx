import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { services } from '@/services';
import { renderApp } from '@/test/renderApp';

describe('Client menu, local cart, and multi-round ordering', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('redirects /table/:tableNumber to the default restaurant and displays the Juna client header', async () => {
    renderApp({ initialRoute: '/table/4' });

    expect(await screen.findByText('Chez Awa')).toBeInTheDocument();
    expect(screen.getByText('Juna QResto')).toBeInTheDocument();
    expect(screen.getByAltText('Logo Juna')).toHaveAttribute('src', '/juna-logo.png');
    expect(screen.getByText('Table 4')).toBeInTheDocument();
    expect(screen.getByText('Riz au gras & Poulet braisé')).toBeInTheDocument();
  });

  it('shows a clear error state with a corrective action when restaurant or table is not found', async () => {
    const user = userEvent.setup();
    renderApp({ initialRoute: '/r/chez-awa/t/999' });

    expect(await screen.findByText(/table introuvable/i)).toBeInTheDocument();
    const actionButton = screen.getByRole('button', { name: /ouvrir la table 1/i });
    await user.click(actionButton);

    expect(await screen.findByText('Table 1')).toBeInTheDocument();
    expect(screen.getByText('Riz au gras & Poulet braisé')).toBeInTheDocument();
  });

  it('shows a clear error state when the restaurant slug does not exist', async () => {
    renderApp({ initialRoute: '/r/inconnu/t/1' });

    expect(await screen.findByText(/restaurant introuvable/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /ouvrir chez awa/i })).toBeInTheDocument();
  });

  it('filters dishes by clicking category pills and displays FCFA prices', async () => {
    const user = userEvent.setup();
    renderApp({ initialRoute: '/r/chez-awa/t/3' });

    expect(await screen.findByText('Riz au gras & Poulet braisé')).toBeInTheDocument();
    expect(screen.getByText('3 500 FCFA')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Boissons' }));

    expect(screen.getByText('Jus de bissap frais')).toBeInTheDocument();
    expect(screen.queryByText('Riz au gras & Poulet braisé')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Tous' }));
    expect(screen.getByText('Riz au gras & Poulet braisé')).toBeInTheDocument();
    expect(screen.getByText('Dégué au yaourt vanillé')).toBeInTheDocument();
  });

  it('renders out-of-stock dishes with Épuisé badge, disabled action, and updates in real time', async () => {
    renderApp({ initialRoute: '/r/chez-awa/t/2' });

    const amiwoHeading = await screen.findByText('Amiwo au poulet bicyclette');
    const amiwoCard = amiwoHeading.closest('article');
    expect(amiwoCard).not.toBeNull();

    expect(within(amiwoCard as HTMLElement).getByText('Épuisé')).toBeInTheDocument();
    expect(
      within(amiwoCard as HTMLElement).getByRole('button', { name: /ajouter/i }),
    ).toBeDisabled();

    // Flip availability in real time via the service layer without page reload
    await act(async () => {
      await services.menu.toggleDishAvailability('chez-awa', 'dish-amiwo');
    });

    await waitFor(() => {
      const updatedCard = screen.getByText('Amiwo au poulet bicyclette').closest('article');
      expect(within(updatedCard as HTMLElement).queryByText('Épuisé')).not.toBeInTheDocument();
      expect(
        within(updatedCard as HTMLElement).getByRole('button', { name: /ajouter/i }),
      ).toBeEnabled();
    });
  });

  it('adds a dish in one click, switches to a - qty + stepper, updates the fixed cart bar, and removes at 0', async () => {
    const user = userEvent.setup();
    renderApp({ initialRoute: '/r/chez-awa/t/5' });

    await screen.findByText('Riz au gras & Poulet braisé');

    await user.click(screen.getByRole('button', { name: 'Ajouter Riz au gras & Poulet braisé' }));

    expect(
      screen.queryByRole('button', { name: 'Ajouter Riz au gras & Poulet braisé' }),
    ).not.toBeInTheDocument();

    const cartBar = screen.getByRole('region', { name: /panier en cours/i });
    expect(within(cartBar).getByText('1 article')).toBeInTheDocument();
    expect(within(cartBar).getByText('3 500 FCFA')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Ajouter 1 Riz au gras & Poulet braisé' }));
    expect(within(cartBar).getByText('2 articles')).toBeInTheDocument();
    expect(within(cartBar).getByText('7 000 FCFA')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Retirer 1 Riz au gras & Poulet braisé' }));
    await user.click(screen.getByRole('button', { name: 'Retirer 1 Riz au gras & Poulet braisé' }));

    expect(
      screen.getByRole('button', { name: 'Ajouter Riz au gras & Poulet braisé' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: /panier en cours/i })).not.toBeInTheDocument();
  });

  it('persists the local cart per (slug, tableNumber) across reloads and isolates tables', async () => {
    const user = userEvent.setup();
    const firstRender = renderApp({ initialRoute: '/r/chez-awa/t/6' });

    await screen.findByText('Jus de bissap frais');
    await user.click(screen.getByRole('button', { name: 'Ajouter Jus de bissap frais' }));
    await user.click(screen.getByRole('button', { name: 'Ajouter 1 Jus de bissap frais' }));

    const cartBar = screen.getByRole('region', { name: /panier en cours/i });
    expect(within(cartBar).getByText('2 articles')).toBeInTheDocument();
    expect(within(cartBar).getByText('2 000 FCFA')).toBeInTheDocument();

    firstRender.unmount();

    // Reloading table 6 restores the cart
    const reloadRender = renderApp({ initialRoute: '/r/chez-awa/t/6', resetStorage: false });
    await screen.findByText('Jus de bissap frais');
    const restoredBar = screen.getByRole('region', { name: /panier en cours/i });
    expect(within(restoredBar).getByText('2 articles')).toBeInTheDocument();
    expect(within(restoredBar).getByText('2 000 FCFA')).toBeInTheDocument();

    reloadRender.unmount();

    // Table 7 has its own independent empty cart
    renderApp({ initialRoute: '/r/chez-awa/t/7', resetStorage: false });
    await screen.findByText('Jus de bissap frais');
    expect(screen.queryByRole('region', { name: /panier en cours/i })).not.toBeInTheDocument();
  });

  it('shows loading skeletons before menu data resolves and allows one-tap item removal in the cart sheet', async () => {
    const user = userEvent.setup();
    renderApp({ initialRoute: '/r/chez-awa/t/9' });

    expect(screen.getByLabelText('Chargement du menu')).toBeInTheDocument();

    await screen.findByText('Riz au gras & Poulet braisé');
    expect(screen.queryByLabelText('Chargement du menu')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Ajouter Riz au gras & Poulet braisé' }));
    await user.click(screen.getByRole('button', { name: 'Ajouter 1 Riz au gras & Poulet braisé' }));
    await user.click(screen.getByRole('button', { name: /voir le panier/i }));

    const dialog = screen.getByRole('dialog');
    await user.click(
      within(dialog).getByRole('button', { name: 'Supprimer Riz au gras & Poulet braisé' }),
    );

    expect(within(dialog).getByText(/votre panier est vide/i)).toBeInTheDocument();
  });

  it('sends multiple order rounds with optional kitchen note on the same table session', async () => {
    const user = userEvent.setup();
    renderApp({ initialRoute: '/r/chez-awa/t/8' });

    await screen.findByText('Riz au gras & Poulet braisé');

    // Table starts free
    const initialTable = await services.table.getTable('chez-awa', 8);
    expect(initialTable?.status).toBe('free');

    // Round 1: main dish + kitchen note
    await user.click(screen.getByRole('button', { name: 'Ajouter Riz au gras & Poulet braisé' }));
    await user.click(screen.getByRole('button', { name: /voir le panier/i }));

    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText('Riz au gras & Poulet braisé')).toBeInTheDocument();

    await user.click(
      within(dialog).getByRole('button', { name: 'Ajouter 1 Riz au gras & Poulet braisé' }),
    );
    expect(within(dialog).getByText('Total (2 articles)')).toBeInTheDocument();
    expect(within(dialog).getAllByText('7 000 FCFA').length).toBeGreaterThanOrEqual(1);

    const noteInput = within(dialog).getByLabelText(/note pour la cuisine/i);
    await user.type(noteInput, 'Sans piment');

    await user.click(within(dialog).getByRole('button', { name: /envoyer en cuisine/i }));

    // Toast confirmation, cart cleared, dialog closed
    expect(await screen.findByText(/envoyée en cuisine/i)).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: /panier en cours/i })).not.toBeInTheDocument();

    const tableAfterRound1 = await services.table.getTable('chez-awa', 8);
    expect(tableAfterRound1?.status).toBe('occupied');
    const ordersAfterRound1 = await services.order.getOrdersForTable('chez-awa', 8);
    expect(ordersAfterRound1).toHaveLength(1);
    expect(ordersAfterRound1[0].status).toBe('pending');
    expect(ordersAfterRound1[0].kitchenNote).toBe('Sans piment');
    expect(ordersAfterRound1[0].items[0].quantity).toBe(2);

    // Round 2: dessert on the same table session
    await user.click(screen.getByRole('button', { name: 'Ajouter Dégué au yaourt vanillé' }));
    await user.click(screen.getByRole('button', { name: /voir le panier/i }));
    const secondDialog = screen.getByRole('dialog');
    await user.click(within(secondDialog).getByRole('button', { name: /envoyer en cuisine/i }));

    await waitFor(async () => {
      const ordersAfterRound2 = await services.order.getOrdersForTable('chez-awa', 8);
      expect(ordersAfterRound2).toHaveLength(2);
      expect(ordersAfterRound2[1].sessionId).toBe(ordersAfterRound1[0].sessionId);
      expect(ordersAfterRound2[1].status).toBe('pending');
    });

    expect(await screen.findByText('2 tournées')).toBeInTheDocument();
  });
});
