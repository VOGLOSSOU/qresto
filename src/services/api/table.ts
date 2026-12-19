import type { RestaurantTable, TableSession } from '@/types/domain';
import type { TableService } from '@/services/types';
import { apiRequest, isNotFound } from './client';

export function createApiTableService(): TableService {
  return {
    async getTables(slug: string): Promise<RestaurantTable[]> {
      return apiRequest<RestaurantTable[]>(`/restaurants/${slug}/tables`, { slug });
    },

    async getTable(slug: string, tableNumber: number): Promise<RestaurantTable | null> {
      try {
        return await apiRequest<RestaurantTable>(`/restaurants/${slug}/tables/${tableNumber}`, {
          slug,
          tableNumber,
        });
      } catch (error) {
        if (isNotFound(error)) return null;
        throw error;
      }
    },

    async getActiveSession(slug: string, tableNumber: number): Promise<TableSession | null> {
      return apiRequest<TableSession | null>(`/restaurants/${slug}/tables/${tableNumber}/session`, {
        slug,
        tableNumber,
      });
    },

    async requestBill(slug: string, tableNumber: number): Promise<RestaurantTable> {
      return apiRequest<RestaurantTable>(`/restaurants/${slug}/tables/${tableNumber}/request-bill`, {
        method: 'POST',
        slug,
        tableNumber,
      });
    },

    async releaseTable(slug: string, tableNumber: number): Promise<RestaurantTable> {
      return apiRequest<RestaurantTable>(`/restaurants/${slug}/tables/${tableNumber}/release`, {
        method: 'POST',
        slug,
        tableNumber,
      });
    },

    async createTable(slug: string, tableNumber: number): Promise<RestaurantTable> {
      return apiRequest<RestaurantTable>(`/restaurants/${slug}/tables`, {
        method: 'POST',
        body: { tableNumber },
        slug,
      });
    },

    async updateTableNumber(slug: string, tableId: string, nextTableNumber: number): Promise<RestaurantTable> {
      return apiRequest<RestaurantTable>(`/restaurants/${slug}/tables/${tableId}`, {
        method: 'PATCH',
        body: { tableNumber: nextTableNumber },
        slug,
      });
    },

    async deleteTable(slug: string, tableNumber: number): Promise<void> {
      await apiRequest<void>(`/restaurants/${slug}/tables/${tableNumber}`, {
        method: 'DELETE',
        slug,
        tableNumber,
      });
    },
  };
}
