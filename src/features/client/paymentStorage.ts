const key = (kind: string, slug: string, table: number) => `juna-qresto:${kind}:${slug}:${table}`;
export function readSession(kind: 'payment' | 'observed', slug: string, table: number): string | null {
  try { return window.sessionStorage.getItem(key(kind, slug, table)); } catch { return null; }
}
export function rememberSession(kind: 'payment' | 'observed', slug: string, table: number, id: string): void {
  try { window.sessionStorage.setItem(key(kind, slug, table), id); }
  catch (error) { if (kind === 'payment') throw error; }
}
export function forgetPayment(slug: string, table: number): void {
  try { window.sessionStorage.removeItem(key('payment', slug, table)); } catch { /* Rien à effacer. */ }
}

export function forgetObservedSession(slug: string, table: number): void {
  try { window.sessionStorage.removeItem(key('observed', slug, table)); } catch { /* Rien à effacer. */ }
}
