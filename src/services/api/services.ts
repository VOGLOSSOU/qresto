import type { ServiceRegistry } from '@/services/types';
import { createApiAuthService } from './auth';
import { createApiMenuService } from './menu';
import { createApiTableService } from './table';
import { createApiOrderService } from './order';
import { createApiPaymentService } from './payment';
import { createApiStaffService } from './staff';
import { createApiRealtimeService } from './realtime';

export function createApiServices(): ServiceRegistry {
  return {
    auth: createApiAuthService(),
    menu: createApiMenuService(),
    table: createApiTableService(),
    order: createApiOrderService(),
    payment: createApiPaymentService(),
    staff: createApiStaffService(),
    realtime: createApiRealtimeService(),
  };
}
