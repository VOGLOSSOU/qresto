import { screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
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

describe('Admin Daily Revenue (/admin/encaissements)', () => {
  beforeEach(() => {
    setMockLatencyMs(0);
    resetMockStorage();
    window.localStorage.clear();
  });

  it('displays zeroed KPIs and a clear empty state when no payment has been recorded today', async () => {
    await loginAsAdmin();

    renderApp({ initialRoute: '/admin/encaissements', resetStorage: false });

    expect(
      await screen.findByRole('heading', { name: /encaissements du jour/i }),
    ).toBeInTheDocument();

    const totalKpi = screen.getByTestId('kpi-total-collected');
    expect(within(totalKpi).getByText('0 FCFA')).toBeInTheDocument();

    const splitKpi = screen.getByTestId('kpi-channel-split');
    expect(within(splitKpi).getByText('Mobile Money')).toBeInTheDocument();
    expect(within(splitKpi).getByText('Caisse')).toBeInTheDocument();
    expect(within(splitKpi).getByText('0 Mobile Money')).toBeInTheDocument();
    expect(within(splitKpi).getByText('0 Caisse')).toBeInTheDocument();

    const occupiedKpi = screen.getByTestId('kpi-occupied-tables');
    expect(within(occupiedKpi).getByText(/^0$/)).toBeInTheDocument();

    const remainingKpi = screen.getByTestId('kpi-remaining-to-collect');
    expect(within(remainingKpi).getByText('0 FCFA')).toBeInTheDocument();

    expect(
      screen.getByText(/aucun encaissement enregistré aujourd'hui/i),
    ).toBeInTheDocument();
  });

  it('computes accurate KPIs and updates in real time across FeexPay, Counter (Espèces/TPE), cancellations, and table releases', async () => {
    await loginAsAdmin();
    const dishes = await services.menu.getDishes('chez-awa');
    const rizPoulet = dishes[0]; // 3 500 FCFA
    const igname = dishes[1]; // 4 000 FCFA
    const tilapia = dishes[2]; // 4 500 FCFA

    // Table 1: 2x Riz Poulet (7 000 FCFA), paid via FeexPay MTN MoMo + 700 FCFA tip = 7 700 FCFA
    await services.order.createOrder('chez-awa', 1, {
      items: [
        {
          dishId: rizPoulet.id,
          dishName: rizPoulet.name,
          unitPriceFcfa: rizPoulet.priceFcfa,
          quantity: 2,
        },
      ],
    });
    const feexPayResult = await services.payment.payWithFeexPay('chez-awa', 1, {
      operator: 'mtn_momo',
      phoneNumber: '+2290197000001',
      tipFcfa: 700,
    });

    // Table 2: 1x Igname (4 000 FCFA) + 1x Tilapia cancelled (excluded) -> open unpaid 4 000 FCFA
    await services.order.createOrder('chez-awa', 2, {
      items: [
        {
          dishId: igname.id,
          dishName: igname.name,
          unitPriceFcfa: igname.priceFcfa,
          quantity: 1,
        },
      ],
    });
    const cancelledOrder = await services.order.createOrder('chez-awa', 2, {
      items: [
        {
          dishId: tilapia.id,
          dishName: tilapia.name,
          unitPriceFcfa: tilapia.priceFcfa,
          quantity: 1,
        },
      ],
    });
    await services.order.cancelOrder('chez-awa', cancelledOrder.id, 'Erreur');

    // Table 3: 1x Tilapia (4 500 FCFA), paid at counter Espèces (0 tip) = 4 500 FCFA
    await services.order.createOrder('chez-awa', 3, {
      items: [
        {
          dishId: tilapia.id,
          dishName: tilapia.name,
          unitPriceFcfa: tilapia.priceFcfa,
          quantity: 1,
        },
      ],
    });
    const cashResult = await services.payment.markPaidAtCounter('chez-awa', 3, {
      method: 'cash',
    });

    renderApp({ initialRoute: '/admin/encaissements', resetStorage: false });

    const paymentsTable = await screen.findByRole('table', {
      name: /détail des encaissements du jour/i,
    });

    // Verify all 4 KPIs
    expect(
      within(screen.getByTestId('kpi-total-collected')).getByText('12 200 FCFA'),
    ).toBeInTheDocument();
    expect(
      within(screen.getByTestId('kpi-channel-split')).getByText('7 700 FCFA'),
    ).toBeInTheDocument();
    expect(
      within(screen.getByTestId('kpi-channel-split')).getByText('4 500 FCFA'),
    ).toBeInTheDocument();
    expect(
      within(screen.getByTestId('kpi-occupied-tables')).getByText(/^3$/),
    ).toBeInTheDocument();
    expect(
      within(screen.getByTestId('kpi-remaining-to-collect')).getByText('4 000 FCFA'),
    ).toBeInTheDocument();

    // Verify table rows
    const rows = within(paymentsTable).getAllByRole('row');
    expect(rows).toHaveLength(3); // header + 2 payments
    expect(within(paymentsTable).getByText(feexPayResult.payment.reference)).toBeInTheDocument();
    expect(within(paymentsTable).getByText(cashResult.payment.reference)).toBeInTheDocument();
    expect(within(paymentsTable).getByText(/mobile money \(mtn momo\)/i)).toBeInTheDocument();
    expect(within(paymentsTable).getByText(/caisse - espèces/i)).toBeInTheDocument();
    expect(within(paymentsTable).getByText('700 FCFA')).toBeInTheDocument();

    // Real-time update: release Table 1 & pay Table 2 via Counter TPE
    await services.table.releaseTable('chez-awa', 1);
    const tpeResult = await services.payment.markPaidAtCounter('chez-awa', 2, {
      method: 'tpe',
    });

    expect(
      await within(screen.getByTestId('kpi-total-collected')).findByText('16 200 FCFA'),
    ).toBeInTheDocument();
    expect(
      within(screen.getByTestId('kpi-channel-split')).getByText('8 500 FCFA'),
    ).toBeInTheDocument();
    expect(
      within(screen.getByTestId('kpi-occupied-tables')).getByText(/^2$/),
    ).toBeInTheDocument();
    expect(
      within(screen.getByTestId('kpi-remaining-to-collect')).getByText('0 FCFA'),
    ).toBeInTheDocument();
    expect(
      within(paymentsTable).getByText(tpeResult.payment.reference),
    ).toBeInTheDocument();
    expect(
      within(screen.getByTestId('kpi-channel-split')).getByText('1 Mobile Money'),
    ).toBeInTheDocument();
    expect(
      within(screen.getByTestId('kpi-channel-split')).getByText('2 Caisse'),
    ).toBeInTheDocument();
    expect(within(paymentsTable).getByText(/caisse - carte/i)).toBeInTheDocument();
  });
});
