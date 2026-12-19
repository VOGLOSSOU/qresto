import { beforeEach, afterEach, expect, it, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { FeexPayPayment } from './FeexPayPayment';
import { ApiError } from '@/services/api/client';
import { services } from '@/services';
import { readSession, rememberSession } from './paymentStorage';

const sessionId = '10000000-0000-4000-8000-000000000001';
beforeEach(() => sessionStorage.clear());
afterEach(() => vi.restoreAllMocks());
function mount(onSuccess = vi.fn()) {
  return render(<FeexPayPayment slug="chez-awa" tableNumber={1} sessionId={sessionId} totalFcfa={1000} tipFcfa={0} useMocks={false} onSuccess={onSuccess} />);
}
async function start() {
  fireEvent.change(screen.getByLabelText(/Numéro Mobile Money/), { target: { value: '+2290197123456' } });
  fireEvent.click(screen.getByRole('button', { name: /Payer .* par Mobile Money/ }));
  await screen.findByText('Vérification du paiement en cours');
}
it('un résultat FeexPay ambigu garde la vérification et mémorise la session', async () => {
  vi.spyOn(services.payment, 'payWithFeexPay').mockRejectedValue(new ApiError('Indisponible', 'FEEXPAY_ERROR', 503));
  mount(); await start();
  expect(readSession('payment', 'chez-awa', 1)).toBe(sessionId);
  expect(screen.queryByText('Paiement non abouti')).not.toBeInTheDocument();
});
it('un échec confirmé autorise une nouvelle tentative sans encaissement automatique', async () => {
  const pay = vi.spyOn(services.payment, 'payWithFeexPay').mockRejectedValue(new ApiError('En attente', 'PAYMENT_PENDING_CONFIRMATION', 503));
  vi.spyOn(services.payment, 'getSessionPaymentStatus').mockResolvedValue({ sessionId, status: 'FAILED' });
  mount(); await start(); fireEvent.click(screen.getByRole('button', { name: 'Vérifier maintenant' }));
  await screen.findByText('Paiement non abouti');
  fireEvent.click(screen.getByRole('button', { name: 'Réessayer' }));
  expect(screen.getByRole('button', { name: /Payer .* par Mobile Money/ })).toBeInTheDocument();
  expect(pay).toHaveBeenCalledTimes(1);
});
it('une session sans tentative retourne au formulaire après vérification', async () => {
  rememberSession('payment', 'chez-awa', 1, sessionId);
  vi.spyOn(services.payment, 'getSessionPaymentStatus').mockResolvedValue({ sessionId, status: 'NONE' });
  mount(); fireEvent.click(screen.getByRole('button', { name: 'Vérifier maintenant' }));
  await screen.findByRole('button', { name: /Payer .* par Mobile Money/ });
});
it('un rechargement reprend la vérification et récupère le reçu sans nouveau débit', async () => {
  const pay = vi.spyOn(services.payment, 'payWithFeexPay').mockRejectedValue(new ApiError('En attente', 'PAYMENT_PENDING_CONFIRMATION', 503));
  const first = mount(); await start(); first.unmount();
  const receipt = { reference: 'REF', restaurantName: 'Chez Awa', tableNumber: 1, items: [], subtotalFcfa: 1000, tipFcfa: 0, totalFcfa: 1000, channel: 'feexpay' as const, paidAt: new Date().toISOString() };
  const payment = { ...receipt, id: 'payment', restaurantId: 'resto', sessionId };
  vi.spyOn(services.payment, 'getSessionPaymentStatus').mockResolvedValue({ sessionId, status: 'SUCCESS', payment, receipt });
  const done = vi.fn(); mount(done);
  fireEvent.click(screen.getByRole('button', { name: 'Vérifier maintenant' }));
  await waitFor(() => expect(done).toHaveBeenCalledWith({ payment, receipt }));
  expect(pay).toHaveBeenCalledTimes(1);
  expect(readSession('payment', 'chez-awa', 1)).toBeNull();
});
it('une anomalie conserve le blocage et ne propose aucun nouveau paiement', async () => {
  rememberSession('payment', 'chez-awa', 1, sessionId);
  const pay = vi.spyOn(services.payment, 'payWithFeexPay');
  vi.spyOn(services.payment, 'getSessionPaymentStatus').mockResolvedValue({ sessionId, status: 'REVIEW' });
  mount(); fireEvent.click(screen.getByRole('button', { name: 'Vérifier maintenant' }));
  await screen.findByText(/nécessite une vérification par le personnel/);
  expect(screen.queryByRole('button', { name: 'Réessayer' })).not.toBeInTheDocument();
  expect(pay).not.toHaveBeenCalled();
});
