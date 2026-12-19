import { appConfig } from '@/config/env';
import type { ServiceRegistry } from './types';
import { createMockServices } from './mock/services';
import { createApiServices } from './api/services';

function createServices(): ServiceRegistry {
  if (appConfig.useMocks) {
    return createMockServices();
  }

  return createApiServices();
}

export const services: ServiceRegistry = createServices();

export type { ServiceRegistry } from './types';
