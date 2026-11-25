import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { services } from '@/services';
import { setMockLatencyMs } from '@/services/mock/services';
import { resetMockStorage } from '@/services/mock/storage';
import { renderApp } from '@/test/renderApp';

async function loginAsAdmin() {
  await services.auth.login({
    email: 'gerant@chezawa.bj',
    password: 'gerant123',
  });
}

async function openActiveOrderOnTable(tableNumber: number) {
  const dishes = await services.menu.getDishes('chez-awa');
  await services.order.createOrder('chez-awa', tableNumber, {
    items: [
      {
        dishId: dishes[0].id,
        dishName: dishes[0].name,
        unitPriceFcfa: dishes[0].priceFcfa,
        quantity: 1,
      },
    ],
  });
}

describe('Admin Tables & QR management (/admin/tables)', () => {
  beforeEach(() => {
    setMockLatencyMs(0);
    resetMockStorage();
    window.localStorage.clear();
  });

  it('creates a table with duplicate/invalid validation, renumbers a free table, and deletes a free table after confirmation', async () => {
    const user = userEvent.setup();
    await loginAsAdmin();

    renderApp({ initialRoute: '/admin/tables', resetStorage: false });

    const tablesList = await screen.findByRole('list', { name: /liste des tables/i });
    expect(within(tablesList).getAllByRole('listitem')).toHaveLength(12);

    // Open create modal — suggested next number is 13
    await user.click(screen.getByRole('button', { name: /ajouter une table/i }));
    const createDialog = screen.getByRole('dialog', { name: /nouvelle table/i });
    const numberInput = within(createDialog).getByLabelText(/numéro de table/i);
    expect(numberInput).toHaveValue('13');

    // Invalid value
    await user.clear(numberInput);
    await user.type(numberInput, '0');
    await user.click(within(createDialog).getByRole('button', { name: /créer la table/i }));
    expect(
      within(createDialog).getByText(/entier entre 1 et 999/i),
    ).toBeInTheDocument();

    // Duplicate value
    await user.clear(numberInput);
    await user.type(numberInput, '5');
    await user.click(within(createDialog).getByRole('button', { name: /créer la table/i }));
    expect(within(createDialog).getByText(/la table 5 existe déjà/i)).toBeInTheDocument();

    // Valid creation (Table 15)
    await user.clear(numberInput);
    await user.type(numberInput, '15');
    await user.click(within(createDialog).getByRole('button', { name: /créer la table/i }));

    expect(await screen.findByText(/table 15 ajoutée/i)).toBeInTheDocument();
    expect(within(tablesList).getAllByRole('listitem')).toHaveLength(13);

    // Renumber Table 15 -> Table 20
    await user.click(
      within(tablesList).getByRole('button', { name: /renuméroter la table 15/i }),
    );
    const editDialog = screen.getByRole('dialog', { name: /renuméroter la table 15/i });
    const editInput = within(editDialog).getByLabelText(/numéro de table/i);
    await user.clear(editInput);
    await user.type(editInput, '20');
    await user.click(within(editDialog).getByRole('button', { name: /enregistrer/i }));

    expect(
      await screen.findByText(/table 15 renumérotée en table 20/i),
    ).toBeInTheDocument();
    expect(
      within(tablesList).getByRole('heading', { name: /^table 20$/i }),
    ).toBeInTheDocument();

    // Delete free Table 20 after confirmation
    await user.click(
      within(tablesList).getByRole('button', { name: /supprimer la table 20/i }),
    );
    const deleteDialog = screen.getByRole('dialog', { name: /supprimer la table/i });
    expect(within(deleteDialog).getByText(/table 20/i)).toBeInTheDocument();
    await user.click(within(deleteDialog).getByRole('button', { name: /^supprimer$/i }));

    expect(await screen.findByText(/table 20 supprimée/i)).toBeInTheDocument();
    expect(within(tablesList).getAllByRole('listitem')).toHaveLength(12);
  });

  it('blocks deletion of tables with active sessions (En cours, Addition demandée, Payée) with clear messages', async () => {
    const user = userEvent.setup();
    await loginAsAdmin();

    // Table 1 -> En cours (occupied)
    await openActiveOrderOnTable(1);
    // Table 2 -> Addition demandée (bill_requested)
    await openActiveOrderOnTable(2);
    await services.table.requestBill('chez-awa', 2);
    // Table 3 -> Payée (paid)
    await openActiveOrderOnTable(3);
    await services.payment.markPaidAtCounter('chez-awa', 3, { method: 'cash' });

    renderApp({ initialRoute: '/admin/tables', resetStorage: false });

    const tablesList = await screen.findByRole('list', { name: /liste des tables/i });

    const cases: Array<{ tableNumber: number; statusLabel: RegExp }> = [
      { tableNumber: 1, statusLabel: /en cours/i },
      { tableNumber: 2, statusLabel: /addition demandée/i },
      { tableNumber: 3, statusLabel: /payée/i },
    ];

    for (const testCase of cases) {
      // Renumber button is disabled on active tables
      expect(
        within(tablesList).getByRole('button', {
          name: new RegExp(`^renuméroter la table ${testCase.tableNumber}$`, 'i'),
        }),
      ).toBeDisabled();

      // Clicking Supprimer opens explanatory blocked modal with disabled confirm button
      await user.click(
        within(tablesList).getByRole('button', {
          name: new RegExp(`^supprimer la table ${testCase.tableNumber}$`, 'i'),
        }),
      );
      const blockedDialog = screen.getByRole('dialog', { name: /supprimer la table/i });
      expect(within(blockedDialog).getByText(/suppression impossible/i)).toBeInTheDocument();
      expect(within(blockedDialog).getByText(testCase.statusLabel)).toBeInTheDocument();
      expect(
        within(blockedDialog).getByRole('button', { name: /^supprimer$/i }),
      ).toBeDisabled();
      await user.click(within(blockedDialog).getByRole('button', { name: /annuler/i }));
    }
  });

  it('generates QR code pointing to /r/:slug/t/:tableNumber with new-tab preview link and individual PNG download', async () => {
    const user = userEvent.setup();
    await loginAsAdmin();

    const anchorClickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {});

    renderApp({ initialRoute: '/admin/tables', resetStorage: false });

    const tablesList = await screen.findByRole('list', { name: /liste des tables/i });
    const table4Item = tablesList.querySelector('[data-table-number="4"]') as HTMLElement;
    expect(table4Item).toBeTruthy();

    // QR code encodes full URL ending with /r/chez-awa/t/4
    const qrSvg = within(table4Item).getByRole('img', { name: /code qr de la table 4/i });
    expect(qrSvg.getAttribute('data-qr-value')).toBe(
      `${window.location.origin}/r/chez-awa/t/4`,
    );

    // Clickable preview link opens in a new tab
    const previewLink = within(table4Item).getByRole('link', {
      name: /prévisualiser la table 4 dans un nouvel onglet/i,
    });
    expect(previewLink).toHaveAttribute('href', '/r/chez-awa/t/4');
    expect(previewLink).toHaveAttribute('target', '_blank');

    // Individual PNG download triggers anchor click and shows toast
    await user.click(
      within(table4Item).getByRole('button', {
        name: /télécharger le qr de la table 4 en png/i,
      }),
    );

    expect(
      await screen.findByText(/code qr de la table 4 téléchargé/i),
    ).toBeInTheDocument();
    expect(anchorClickSpy).toHaveBeenCalledTimes(1);

    anchorClickSpy.mockRestore();
  });

  it('opens the dedicated batch print view, supports subset selection, renders branded Juna chevalets, and triggers window.print', async () => {
    const user = userEvent.setup();
    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => {});
    await loginAsAdmin();

    renderApp({ initialRoute: '/admin/tables', resetStorage: false });

    await screen.findByRole('list', { name: /liste des tables/i });
    await user.click(screen.getByRole('link', { name: /imprimer en lot/i }));

    expect(
      await screen.findByRole('heading', { name: /impression en lot des chevalets qr/i }),
    ).toBeInTheDocument();

    // All 12 tables selected by default
    const printGrid = screen.getByLabelText(/aperçu des chevalets à imprimer/i);
    expect(printGrid.querySelectorAll('article')).toHaveLength(12);

    // Deselect all, then select only Tables 2 and 7
    await user.click(screen.getByRole('button', { name: /tout désélectionner/i }));
    expect(
      screen.getByRole('button', { name: /imprimer les chevalets \(0\)/i }),
    ).toBeDisabled();

    await user.click(screen.getByLabelText(/^table 2$/i));
    await user.click(screen.getByLabelText(/^table 7$/i));

    const updatedGrid = screen.getByLabelText(/aperçu des chevalets à imprimer/i);
    const cards = Array.from(updatedGrid.querySelectorAll('article'));
    expect(cards).toHaveLength(2);

    // Verify required branded elements on each chevalet
    for (const [idx, expectedTable] of [2, 7].entries()) {
      const card = cards[idx];
      const logoImg = within(card).getByRole('img', { name: /logo juna/i });
      expect(logoImg).toHaveAttribute('src', '/juna-logo.png');
      expect(within(card).getByText('Juna QResto')).toBeInTheDocument();
      expect(within(card).getByText('Chez Awa')).toBeInTheDocument();
      expect(within(card).getByText(`Table ${expectedTable}`)).toBeInTheDocument();

      const qrSvg = within(card).getByRole('img', {
        name: new RegExp(`code qr de la table ${expectedTable}`, 'i'),
      });
      expect(qrSvg.getAttribute('data-qr-value')).toBe(
        `${window.location.origin}/r/chez-awa/t/${expectedTable}`,
      );
    }

    // Trigger batch print
    await user.click(
      screen.getByRole('button', { name: /imprimer les chevalets \(2\)/i }),
    );
    expect(printSpy).toHaveBeenCalledTimes(1);

    printSpy.mockRestore();
  });
});
