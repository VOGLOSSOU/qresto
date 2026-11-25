import { describe, expect, it } from 'vitest';
import { validateCategoryForm, validateDishForm } from './menuValidation';

describe('validateCategoryForm', () => {
  it('requires a non-empty category name', () => {
    expect(validateCategoryForm({ name: '   ' })).toEqual({
      name: 'Veuillez saisir un nom de catégorie.',
    });
  });

  it('rejects duplicate category names (case-insensitive) while ignoring self on edit', () => {
    const existing = [
      { id: 'cat-1', name: 'Plats' },
      { id: 'cat-2', name: 'Boissons' },
    ];

    expect(
      validateCategoryForm({ name: '  plats  ' }, { existingCategories: existing }),
    ).toEqual({
      name: 'Une catégorie portant ce nom existe déjà.',
    });

    expect(
      validateCategoryForm(
        { name: 'Plats' },
        { existingCategories: existing, editingCategoryId: 'cat-1' },
      ),
    ).toEqual({});
  });

  it('accepts a valid unique category name', () => {
    expect(
      validateCategoryForm(
        { name: 'Entrées' },
        { existingCategories: [{ id: 'cat-1', name: 'Plats' }] },
      ),
    ).toEqual({});
  });
});

describe('validateDishForm', () => {
  it('returns field errors when required fields are empty or price is non-positive', () => {
    expect(
      validateDishForm({
        name: '  ',
        description: '',
        priceInput: '0',
        categoryId: '',
        imageUrl: '',
      }),
    ).toEqual({
      name: 'Veuillez saisir le nom du plat.',
      description: 'Veuillez saisir une description courte.',
      priceFcfa: 'Veuillez saisir un prix positif en FCFA.',
      categoryId: 'Veuillez choisir une catégorie.',
      imageUrl: 'Veuillez ajouter une photo du plat.',
    });
  });

  it('rejects negative, NaN, or non-numeric prices', () => {
    expect(
      validateDishForm({
        name: 'Attiéké poisson',
        description: 'Servi chaud avec oignons et piment.',
        priceInput: '-500',
        categoryId: 'cat-plats',
        imageUrl: 'data:image/jpeg;base64,abc',
      }),
    ).toEqual({
      priceFcfa: 'Veuillez saisir un prix positif en FCFA.',
    });

    expect(
      validateDishForm({
        name: 'Attiéké poisson',
        description: 'Servi chaud avec oignons et piment.',
        priceInput: 'abc',
        categoryId: 'cat-plats',
        imageUrl: 'data:image/jpeg;base64,abc',
      }),
    ).toEqual({
      priceFcfa: 'Veuillez saisir un prix positif en FCFA.',
    });
  });

  it('accepts valid dish form values', () => {
    expect(
      validateDishForm({
        name: 'Attiéké poisson braisé',
        description: 'Attiéké fin accompagné de poisson grillé et légumes frais.',
        priceInput: '3500',
        categoryId: 'cat-plats',
        imageUrl: 'data:image/jpeg;base64,abc',
      }),
    ).toEqual({});
  });
});
