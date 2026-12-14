import { useEffect, useId, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Button, Input, Modal } from '@/components/ui';
import { services } from '@/services';
import type { Category, Dish } from '@/types/domain';
import {
  parsePositiveFcfaPrice,
  validateDishForm,
  type DishFormErrors,
  type DishFormValues,
} from './menuValidation';

export interface DishFormSubmitPayload {
  name: string;
  description: string;
  priceFcfa: number;
  categoryId: string;
  imageUrl: string;
}

export interface DishFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  categories: Category[];
  editingDish: Dish | null;
  isSubmitting: boolean;
  onSubmit: (payload: DishFormSubmitPayload) => Promise<void>;
}

type DishFieldKey = keyof DishFormErrors;

export function DishFormModal({
  isOpen,
  onClose,
  categories,
  editingDish,
  isSubmitting,
  onSubmit,
}: DishFormModalProps) {
  const formId = useId();
  const descriptionId = useId();
  const categoryIdField = useId();
  const photoId = useId();

  const nameRef = useRef<HTMLInputElement>(null);
  const descriptionRef = useRef<HTMLTextAreaElement>(null);
  const priceRef = useRef<HTMLInputElement>(null);
  const categoryRef = useRef<HTMLSelectElement>(null);
  const photoRef = useRef<HTMLInputElement>(null);

  const [values, setValues] = useState<DishFormValues>({
    name: '',
    description: '',
    priceInput: '',
    categoryId: '',
    imageUrl: '',
  });
  const [errors, setErrors] = useState<DishFormErrors>({});
  const [touched, setTouched] = useState<Partial<Record<DishFieldKey, boolean>>>({});
  const [isUploadingImage, setIsUploadingImage] = useState(false);

  const defaultCategoryIdRef = useRef(categories[0]?.id ?? '');
  defaultCategoryIdRef.current = categories[0]?.id ?? '';

  useEffect(() => {
    if (!isOpen) return;
    setValues({
      name: editingDish?.name ?? '',
      description: editingDish?.description ?? '',
      priceInput: editingDish ? String(editingDish.priceFcfa) : '',
      categoryId: editingDish?.categoryId ?? defaultCategoryIdRef.current,
      imageUrl: editingDish?.imageUrl ?? '',
    });
    setErrors({});
    setTouched({});
    setIsUploadingImage(false);
  }, [isOpen, editingDish]);

  const updateField = <K extends keyof DishFormValues>(
    field: K,
    nextValue: DishFormValues[K],
    errorKey: DishFieldKey,
  ) => {
    const nextValues = { ...values, [field]: nextValue };
    setValues(nextValues);
    if (touched[errorKey]) {
      const nextErrors = validateDishForm(nextValues);
      setErrors((prev) => ({ ...prev, [errorKey]: nextErrors[errorKey] }));
    }
  };

  const handleBlurField = (errorKey: DishFieldKey) => {
    setTouched((prev) => ({ ...prev, [errorKey]: true }));
    const nextErrors = validateDishForm(values);
    setErrors((prev) => ({ ...prev, [errorKey]: nextErrors[errorKey] }));
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsUploadingImage(true);
    setTouched((prev) => ({ ...prev, imageUrl: true }));
    setErrors((prev) => ({ ...prev, imageUrl: undefined }));

    try {
      const compressedDataUrl = await services.menu.uploadDishImage(file);
      setValues((prev) => ({ ...prev, imageUrl: compressedDataUrl }));
    } catch (err) {
      setErrors((prev) => ({
        ...prev,
        imageUrl:
          err instanceof Error
            ? err.message
            : "Impossible de téléverser l'image sélectionnée.",
      }));
    } finally {
      setIsUploadingImage(false);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isUploadingImage) return;

    setTouched({
      name: true,
      description: true,
      priceFcfa: true,
      categoryId: true,
      imageUrl: true,
    });

    const nextErrors = validateDishForm(values);
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      if (nextErrors.name) nameRef.current?.focus();
      else if (nextErrors.description) descriptionRef.current?.focus();
      else if (nextErrors.priceFcfa) priceRef.current?.focus();
      else if (nextErrors.categoryId) categoryRef.current?.focus();
      else if (nextErrors.imageUrl) photoRef.current?.focus();
      return;
    }

    const parsedPrice = parsePositiveFcfaPrice(values.priceInput);
    if (parsedPrice === null) return;

    await onSubmit({
      name: values.name.trim(),
      description: values.description.trim(),
      priceFcfa: parsedPrice,
      categoryId: values.categoryId,
      imageUrl: values.imageUrl,
    });
  };

  const isEditing = editingDish !== null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Modifier le plat' : 'Nouveau plat'}
      maxWidthClassName="sm:max-w-xl"
      footer={
        <div className="flex flex-wrap justify-end gap-sm">
          <Button
            variant="outline"
            onClick={onClose}
            disabled={isSubmitting || isUploadingImage}
          >
            Annuler
          </Button>
          <Button
            type="submit"
            form={formId}
            variant="primary"
            isLoading={isSubmitting}
            disabled={isUploadingImage}
          >
            {isEditing ? 'Enregistrer' : 'Créer le plat'}
          </Button>
        </div>
      }
    >
      <form id={formId} onSubmit={handleSubmit} noValidate className="space-y-lg">
        <Input
          ref={nameRef}
          label="Nom du plat"
          placeholder="Ex. Riz au gras & Poulet braisé"
          value={values.name}
          error={errors.name}
          onChange={(event) => updateField('name', event.target.value, 'name')}
          onBlur={() => handleBlurField('name')}
          disabled={isSubmitting}
          required
        />

        <div className="w-full min-w-0">
          <label
            htmlFor={descriptionId}
            className="mb-1.5 block text-label-large text-text-primary"
          >
            Description courte
          </label>
          <textarea
            ref={descriptionRef}
            id={descriptionId}
            rows={3}
            placeholder="Décrivez brièvement les ingrédients et l'accompagnement."
            value={values.description}
            aria-invalid={errors.description ? true : undefined}
            aria-describedby={errors.description ? `${descriptionId}-error` : undefined}
            onChange={(event) =>
              updateField('description', event.target.value, 'description')
            }
            onBlur={() => handleBlurField('description')}
            disabled={isSubmitting}
            required
            className={[
              'w-full rounded-lg border bg-surface px-4 py-3 text-body-medium text-text-primary',
              'placeholder:text-text-secondary/70 transition-colors duration-200',
              'focus:outline-none focus:ring-2',
              errors.description
                ? 'border-error focus:border-error focus:ring-error/20'
                : 'border-border focus:border-primary focus:ring-primary/20',
              'disabled:cursor-not-allowed disabled:bg-surface-grey disabled:text-text-secondary',
            ].join(' ')}
          />
          {errors.description && (
            <p
              id={`${descriptionId}-error`}
              role="alert"
              className="mt-1.5 text-body-small text-error"
            >
              {errors.description}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 gap-lg sm:grid-cols-2">
          <Input
            ref={priceRef}
            label="Prix (FCFA)"
            type="text"
            inputMode="numeric"
            placeholder="Ex. 3 500"
            value={values.priceInput}
            error={errors.priceFcfa}
            onChange={(event) => updateField('priceInput', event.target.value, 'priceFcfa')}
            onBlur={() => handleBlurField('priceFcfa')}
            disabled={isSubmitting}
            required
          />

          <div className="w-full min-w-0">
            <label
              htmlFor={categoryIdField}
              className="mb-1.5 block text-label-large text-text-primary"
            >
              Catégorie
            </label>
            <select
              ref={categoryRef}
              id={categoryIdField}
              value={values.categoryId}
              aria-invalid={errors.categoryId ? true : undefined}
              aria-describedby={errors.categoryId ? `${categoryIdField}-error` : undefined}
              onChange={(event) =>
                updateField('categoryId', event.target.value, 'categoryId')
              }
              onBlur={() => handleBlurField('categoryId')}
              disabled={isSubmitting || categories.length === 0}
              required
              className={[
                'h-[44px] w-full rounded-lg border bg-surface px-4 text-body-medium text-text-primary',
                'transition-colors duration-200 focus:outline-none focus:ring-2',
                errors.categoryId
                  ? 'border-error focus:border-error focus:ring-error/20'
                  : 'border-border focus:border-primary focus:ring-primary/20',
                'disabled:cursor-not-allowed disabled:bg-surface-grey disabled:text-text-secondary',
              ].join(' ')}
            >
              {categories.length === 0 ? (
                <option value="">Aucune catégorie disponible</option>
              ) : (
                categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))
              )}
            </select>
            {errors.categoryId && (
              <p
                id={`${categoryIdField}-error`}
                role="alert"
                className="mt-1.5 text-body-small text-error"
              >
                {errors.categoryId}
              </p>
            )}
          </div>
        </div>

        <div className="w-full min-w-0 space-y-sm">
          <label
            htmlFor={photoId}
            className="block text-label-large text-text-primary"
          >
            Photo du plat
          </label>
          <p className="text-body-small text-text-secondary">
            Format conseillé 4:3 (JPG, PNG ou WebP). L'image est compressée automatiquement.
          </p>
          <input
            ref={photoRef}
            id={photoId}
            type="file"
            accept="image/*"
            aria-invalid={errors.imageUrl ? true : undefined}
            aria-describedby={errors.imageUrl ? `${photoId}-error` : undefined}
            onChange={(event) => void handleFileChange(event)}
            disabled={isSubmitting || isUploadingImage}
            className="block w-full text-body-medium text-text-secondary file:mr-md file:min-h-[44px] file:cursor-pointer file:rounded-lg file:border file:border-primary file:bg-primary-surface file:px-md file:py-xs file:text-label-large file:text-primary hover:file:bg-primary/15 sm:file:min-h-[40px]"
          />

          {isUploadingImage && (
            <p className="text-body-small text-text-secondary" role="status">
              Compression de l'image en cours...
            </p>
          )}

          {values.imageUrl && (
            <div className="mt-sm overflow-hidden rounded-lg border border-divider bg-surface-grey max-w-[240px]">
              <div className="aspect-[4/3] w-full">
                <img
                  src={values.imageUrl}
                  alt="Aperçu du plat"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          )}

          {errors.imageUrl && (
            <p
              id={`${photoId}-error`}
              role="alert"
              className="text-body-small text-error"
            >
              {errors.imageUrl}
            </p>
          )}
        </div>
      </form>
    </Modal>
  );
}
