import type { StaffAccount } from '@/types/domain';
import type { CreateStaffInput, StaffService, UpdateStaffInput } from '@/services/types';
import { apiRequest } from './client';

export function createApiStaffService(): StaffService {
  return {
    async getStaffAccounts(slug: string): Promise<StaffAccount[]> {
      return apiRequest<StaffAccount[]>(`/restaurants/${slug}/staff`, { slug });
    },

    async createStaffAccount(slug: string, input: CreateStaffInput): Promise<StaffAccount> {
      return apiRequest<StaffAccount>(`/restaurants/${slug}/staff`, {
        method: 'POST',
        body: input,
        slug,
      });
    },

    async updateStaffAccount(slug: string, staffId: string, input: UpdateStaffInput): Promise<StaffAccount> {
      return apiRequest<StaffAccount>(`/restaurants/${slug}/staff/${staffId}`, {
        method: 'PATCH',
        body: input,
        slug,
      });
    },

    async toggleStaffActive(slug: string, staffId: string): Promise<StaffAccount> {
      return apiRequest<StaffAccount>(`/restaurants/${slug}/staff/${staffId}/toggle-active`, {
        method: 'PATCH',
        slug,
      });
    },
  };
}
