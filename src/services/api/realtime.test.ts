import { beforeEach, afterEach, expect, it, vi } from 'vitest';
import type { AuthSession } from '@/types/domain';

let sockets: FakeSocket[];
class FakeSocket {
  static CONNECTING = 0;
  static OPEN = 1;
  readyState = 0;
  onopen: (() => void) | null = null;
  onclose: ((event: { code: number }) => void) | null = null;
  constructor(public url: string) { sockets.push(this); }
  close() { this.readyState = 3; }
  open() { this.readyState = 1; this.onopen?.(); }
}
beforeEach(() => {
  vi.resetModules(); localStorage.clear(); sockets = [];
  vi.stubGlobal('WebSocket', FakeSocket);
  vi.stubGlobal('fetch', vi.fn(async () => new Response('[]', { status: 200 })));
});
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });
const account: AuthSession = {
  token: 'admin-token', restaurantSlug: 'chez-awa',
  user: { id: 'admin', restaurantId: 'r', name: 'Admin', email: 'a@example.test', role: 'admin', active: true, createdAt: new Date().toISOString() },
};
it('les lectures de plusieurs tables ne reconnectent pas le personnel et ne bouclent pas sur resynced', async () => {
  const client = await import('./client');
  client.setSessionAndNotify(account);
  await client.apiRequest('/restaurants/chez-awa', { slug: 'chez-awa' });
  const realtime = (await import('./realtime')).createApiRealtimeService();
  let resyncs = 0;
  let loading: Promise<unknown> = Promise.resolve();
  const unsubscribe = realtime.subscribe(event => {
    if (event.type !== 'connection.resynced') return;
    resyncs++;
    loading = Promise.all([1, 2].map(tableNumber => client.apiRequest('/orders', { slug: 'chez-awa', tableNumber })));
  });
  expect(sockets).toHaveLength(1);
  sockets[0].open(); await loading;
  expect(sockets).toHaveLength(1);
  expect(resyncs).toBe(1);
  expect(sockets[0].url).not.toContain('tableNumber=');
  unsubscribe();
});
it('un membre du personnel visitant un autre restaurant conserve son contexte de table public', async () => {
  const client = await import('./client'); client.setSessionAndNotify(account);
  await client.apiRequest('/restaurants/autre/tables/1', { slug: 'autre', tableNumber: 1 });
  const realtime = (await import('./realtime')).createApiRealtimeService();
  const unsubscribe = realtime.subscribe(() => {});
  expect(sockets[0].url).toContain('tableNumber=1');
  await client.apiRequest('/restaurants/autre/tables/2', { slug: 'autre', tableNumber: 2 });
  expect(sockets).toHaveLength(2);
  expect(sockets[1].url).toContain('tableNumber=2');
  unsubscribe();
});
