import { appConfig } from '@/config/env';
import type { ServiceRegistry } from './types';
import { createMockServices } from './mock/services';

function createServices(): ServiceRegistry {
  if (appConfig.useMocks) {
    return createMockServices();
  }

  // API adapter placeholder — ready to plug in REST + WebSocket adapters without touching UI.
  throw new Error(
    'API mode (VITE_USE_MOCKS=false) is not configured yet. Set VITE_USE_MOCKS=true to use the mock services.',
  );
}

export const services: ServiceRegistry = createServices();

export type { ServiceRegistry } from './types';
