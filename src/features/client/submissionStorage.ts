import type { OrderItem } from '@/types/domain';

export function orderSubmissionId(slug: string, tableNumber: number, items: OrderItem[], kitchenNote: string): string {
  const storageKey = `juna-qresto:pending-order:${slug}:${tableNumber}`;
  const signature = JSON.stringify({ items: items.map(item => [item.dishId, item.quantity]), kitchenNote: kitchenNote.trim() });
  const raw = window.localStorage.getItem(storageKey);
  if (raw) {
    try {
      const saved = JSON.parse(raw);
      if (saved.signature === signature && typeof saved.id === 'string' && /^[0-9a-f-]{36}$/i.test(saved.id)) return saved.id;
    } catch { /* Remplacer uniquement un enregistrement illisible. */ }
  }
  const id = crypto.randomUUID();
  // Si la persistance échoue, aucun envoi n'est effectué : une reprise après
  // rechargement ne doit jamais perdre son identifiant silencieusement.
  window.localStorage.setItem(storageKey, JSON.stringify({ id, signature }));
  return id;
}

export function clearOrderSubmission(slug: string, tableNumber: number, id: string): void {
  const key = `juna-qresto:pending-order:${slug}:${tableNumber}`;
  try {
    if (JSON.parse(window.localStorage.getItem(key) ?? 'null')?.id === id) window.localStorage.removeItem(key);
  } catch { /* La confirmation reçue reste valable. */ }
}
