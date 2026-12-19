import type { Order, OrderStatus } from '@/types/domain';
import type { CreateOrderInput, OrderService } from '@/services/types';
import { apiRequest } from './client';

export function createApiOrderService(): OrderService {
  return {
    async getActiveOrders(slug: string): Promise<Order[]> {
      return apiRequest<Order[]>(`/restaurants/${slug}/orders/active`, { slug });
    },

    async getOrdersForTable(slug: string, tableNumber: number): Promise<Order[]> {
      return apiRequest<Order[]>(`/restaurants/${slug}/tables/${tableNumber}/orders`, {
        slug,
        tableNumber,
      });
    },

    async getOrdersForOpenSessions(slug: string): Promise<Order[]> {
      return apiRequest<Order[]>(`/restaurants/${slug}/orders`, { slug });
    },

    async createOrder(slug: string, tableNumber: number, input: CreateOrderInput): Promise<Order> {
      return apiRequest<Order>(`/restaurants/${slug}/tables/${tableNumber}/orders`, {
        method: 'POST',
        body: input,
        slug,
        tableNumber,
      });
    },

    async updateOrderStatus(slug: string, orderId: string, nextStatus: OrderStatus): Promise<Order> {
      return apiRequest<Order>(`/restaurants/${slug}/orders/${orderId}/status`, {
        method: 'PATCH',
        body: { status: nextStatus },
        slug,
      });
    },

    async cancelOrder(slug: string, orderId: string, reason?: string): Promise<Order> {
      return apiRequest<Order>(`/restaurants/${slug}/orders/${orderId}/cancel`, {
        method: 'POST',
        body: { reason },
        slug,
      });
    },
  };
}
