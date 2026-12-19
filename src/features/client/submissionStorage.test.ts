import { beforeEach, describe, expect, it } from 'vitest';
import { orderSubmissionId, clearOrderSubmission } from './submissionStorage';
import { saveCart, loadCart } from './cartStorage';

const items = [{ dishId: 'dish-1', dishName: 'Riz', unitPriceFcfa: 1000, quantity: 1 }];
beforeEach(() => localStorage.clear());
describe('reprise persistante des commandes', () => {
  it('conserve le même identifiant quand le panier est restauré après une réponse perdue', () => {
    saveCart('resto', 1, { items, kitchenNote: 'Sans piment' });
    const first = orderSubmissionId('resto', 1, items, 'Sans piment');
    const restored = loadCart('resto', 1);
    expect(orderSubmissionId('resto', 1, restored.items, restored.kitchenNote)).toBe(first);
  });
  it('isole les restaurants et les tables', () => {
    const first = orderSubmissionId('resto', 1, items, '');
    expect(orderSubmissionId('resto', 2, items, '')).not.toBe(first);
    expect(orderSubmissionId('autre', 1, items, '')).not.toBe(first);
  });
  it('une confirmation ancienne ne supprime pas un envoi plus récent', () => {
    const first = orderSubmissionId('resto', 1, items, '');
    const newer = orderSubmissionId('resto', 1, items, 'Autre note');
    clearOrderSubmission('resto', 1, first);
    expect(orderSubmissionId('resto', 1, items, 'Autre note')).toBe(newer);
    clearOrderSubmission('resto', 1, newer);
    expect(orderSubmissionId('resto', 1, items, 'Autre note')).not.toBe(newer);
  });
  it('bloque avant envoi si la persistance est indisponible', () => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = () => { throw new Error('Quota'); };
    try { expect(() => orderSubmissionId('resto', 1, items, '')).toThrow('Quota'); }
    finally { Storage.prototype.setItem = original; }
  });
});
