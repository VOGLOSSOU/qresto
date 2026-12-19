import type { Payment, Receipt } from '@/types/domain';
import type { CashPaymentInput, FeexPayPaymentInput, PaymentService } from '@/services/types';
import { apiRequest, isNotFound } from './client';

export function createApiPaymentService(): PaymentService {
  return {
    async getSessionPaymentStatus(slug, sessionId) {
      return apiRequest<import('@/services/types').SessionPaymentStatus>(`/restaurants/${slug}/sessions/${sessionId}/payment-status`, { slug });
    },
    async payWithFeexPay(slug: string, tableNumber: number, input: FeexPayPaymentInput) {
      return apiRequest<{ payment: Payment; receipt: Receipt }>(
        `/restaurants/${slug}/tables/${tableNumber}/payments/feexpay`,
        { method: 'POST', body: input, slug, tableNumber },
      );
    },

    async markPaidAtCounter(slug: string, tableNumber: number, input: CashPaymentInput) {
      return apiRequest<{ payment: Payment; receipt: Receipt }>(
        `/restaurants/${slug}/tables/${tableNumber}/payments/counter`,
        { method: 'POST', body: input, slug, tableNumber },
      );
    },

    async getDailyPayments(slug: string): Promise<Payment[]> {
      return apiRequest<Payment[]>(`/restaurants/${slug}/payments/daily`, { slug });
    },

    async getReceiptForSession(slug: string, sessionId: string): Promise<Receipt | null> {
      try {
        return await apiRequest<Receipt>(`/restaurants/${slug}/sessions/${sessionId}/receipt`, { slug });
      } catch (error) {
        if (isNotFound(error)) return null;
        throw error;
      }
    },
  };
}
