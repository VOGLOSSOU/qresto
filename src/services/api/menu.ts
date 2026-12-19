import type { Category, Dish, Restaurant } from '@/types/domain';
import type {
  CreateCategoryInput,
  CreateDishInput,
  MenuService,
  UpdateCategoryInput,
  UpdateDishInput,
} from '@/services/types';
import { apiRequest, isNotFound } from './client';

export function createApiMenuService(): MenuService {
  return {
    async getRestaurant(slug: string): Promise<Restaurant | null> {
      try {
        return await apiRequest<Restaurant>(`/restaurants/${slug}`, { slug });
      } catch (error) {
        if (isNotFound(error)) return null;
        throw error;
      }
    },

    async getCategories(slug: string): Promise<Category[]> {
      return apiRequest<Category[]>(`/restaurants/${slug}/categories`, { slug });
    },

    async getDishes(slug: string): Promise<Dish[]> {
      return apiRequest<Dish[]>(`/restaurants/${slug}/dishes`, { slug });
    },

    async createCategory(slug: string, input: CreateCategoryInput): Promise<Category> {
      return apiRequest<Category>(`/restaurants/${slug}/categories`, {
        method: 'POST',
        body: input,
        slug,
      });
    },

    async updateCategory(slug: string, categoryId: string, input: UpdateCategoryInput): Promise<Category> {
      return apiRequest<Category>(`/restaurants/${slug}/categories/${categoryId}`, {
        method: 'PATCH',
        body: input,
        slug,
      });
    },

    async deleteCategory(slug: string, categoryId: string): Promise<void> {
      await apiRequest<void>(`/restaurants/${slug}/categories/${categoryId}`, {
        method: 'DELETE',
        slug,
      });
    },

    async createDish(slug: string, input: CreateDishInput): Promise<Dish> {
      return apiRequest<Dish>(`/restaurants/${slug}/dishes`, {
        method: 'POST',
        body: input,
        slug,
      });
    },

    async updateDish(slug: string, dishId: string, input: UpdateDishInput): Promise<Dish> {
      return apiRequest<Dish>(`/restaurants/${slug}/dishes/${dishId}`, {
        method: 'PATCH',
        body: input,
        slug,
      });
    },

    async toggleDishAvailability(slug: string, dishId: string): Promise<Dish> {
      return apiRequest<Dish>(`/restaurants/${slug}/dishes/${dishId}/availability`, {
        method: 'PATCH',
        body: {},
        slug,
      });
    },

    async deleteDish(slug: string, dishId: string): Promise<void> {
      await apiRequest<void>(`/restaurants/${slug}/dishes/${dishId}`, {
        method: 'DELETE',
        slug,
      });
    },

    async uploadDishImage(file: File): Promise<string> {
      const formData = new FormData();
      formData.append('file', file);
      const result = await apiRequest<{ imageUrl: string }>('/uploads/dishes', {
        method: 'POST',
        formData,
      });
      return result.imageUrl;
    },
  };
}
