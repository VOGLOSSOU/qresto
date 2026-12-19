import { beforeEach, afterEach, expect, it, vi } from 'vitest';
import { screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderApp } from '@/test/renderApp';
import { services } from '@/services';
import { resetMockStorage } from '@/services/mock/storage';
import { setMockLatencyMs } from '@/services/mock/services';
import { rememberSession } from './paymentStorage';

beforeEach(() => { localStorage.clear(); sessionStorage.clear(); resetMockStorage(); setMockLatencyMs(0); });
afterEach(() => vi.restoreAllMocks());

it.each([false, true])('récupère le reçu après rechargement, table libérée : %s', async released => {
  const order = await services.order.createOrder('chez-awa', 6, {
    items: [{ dishId: 'dish-riz-poulet', dishName: 'Riz', unitPriceFcfa: 3500, quantity: 1 }],
  });
  rememberSession('observed', 'chez-awa', 6, order.sessionId);
  await services.payment.markPaidAtCounter('chez-awa', 6, { method: 'cash' });
  if (released) await services.table.releaseTable('chez-awa', 6);
  renderApp({ initialRoute: '/r/chez-awa/t/6', resetStorage: false });
  expect(await screen.findByRole('heading', { name: 'Reçu numérique' })).toBeInTheDocument();
});

it('une réponse perdue puis un remontage de la page réutilisent le même identifiant client', async () => {
  const user = userEvent.setup();
  const create = services.order.createOrder.bind(services.order);
  const spy = vi.spyOn(services.order, 'createOrder').mockImplementationOnce(async (...args) => {
    await create(...args);
    throw new Error('Réponse perdue');
  });
  const first = renderApp({ initialRoute: '/r/chez-awa/t/6', resetStorage: false });
  await screen.findByText('Riz au gras & Poulet braisé');
  await user.click(screen.getByRole('button', { name: 'Ajouter Riz au gras & Poulet braisé' }));
  await user.click(screen.getByRole('button', { name: /voir le panier/i }));
  await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: /envoyer en cuisine/i }));
  await waitFor(() => expect(spy).toHaveBeenCalledTimes(1));
  await screen.findAllByText('Réponse perdue');
  const firstId = spy.mock.calls[0][2].clientRequestId;
  first.unmount();
  renderApp({ initialRoute: '/r/chez-awa/t/6', resetStorage: false });
  await screen.findByText('Riz au gras & Poulet braisé');
  await user.click(screen.getByRole('button', { name: /voir le panier/i }));
  await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: /envoyer en cuisine/i }));
  await waitFor(() => expect(spy).toHaveBeenCalledTimes(2));
  expect(firstId).toBeTruthy();
  expect(spy.mock.calls[1][2].clientRequestId).toBe(firstId);
});
