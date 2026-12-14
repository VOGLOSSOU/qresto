export interface CategoryFormValues {
  name: string;
}

export interface CategoryFormErrors {
  name?: string;
}

export interface CategoryValidationOptions {
  existingCategories?: ReadonlyArray<{ id: string; name: string }>;
  editingCategoryId?: string;
}

export function validateCategoryForm(
  values: CategoryFormValues,
  options: CategoryValidationOptions = {},
): CategoryFormErrors {
  const errors: CategoryFormErrors = {};
  const trimmed = values.name.trim();

  if (!trimmed) {
    errors.name = 'Veuillez saisir un nom de catégorie.';
    return errors;
  }

  const normalized = trimmed.toLowerCase();
  const isDuplicate = (options.existingCategories ?? []).some(
    (category) =>
      category.id !== options.editingCategoryId &&
      category.name.trim().toLowerCase() === normalized,
  );

  if (isDuplicate) {
    errors.name = 'Une catégorie portant ce nom existe déjà.';
  }

  return errors;
}

export interface DishFormValues {
  name: string;
  description: string;
  priceInput: string;
  categoryId: string;
  imageUrl: string;
}

export interface DishFormErrors {
  name?: string;
  description?: string;
  priceFcfa?: string;
  categoryId?: string;
  imageUrl?: string;
}

export function parsePositiveFcfaPrice(raw: string): number | null {
  const cleaned = raw.trim().replace(/\s+/g, '');
  if (!cleaned || !/^\d+$/.test(cleaned)) {
    return null;
  }
  const parsed = Number.parseInt(cleaned, 10);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

export function validateDishForm(values: DishFormValues): DishFormErrors {
  const errors: DishFormErrors = {};

  if (!values.name.trim()) {
    errors.name = 'Veuillez saisir le nom du plat.';
  }

  if (!values.description.trim()) {
    errors.description = 'Veuillez saisir une description courte.';
  }

  if (parsePositiveFcfaPrice(values.priceInput) === null) {
    errors.priceFcfa = 'Veuillez saisir un prix positif en FCFA.';
  }

  if (!values.categoryId.trim()) {
    errors.categoryId = 'Veuillez choisir une catégorie.';
  }

  if (!values.imageUrl.trim()) {
    errors.imageUrl = 'Veuillez ajouter une photo du plat.';
  }

  return errors;
}
