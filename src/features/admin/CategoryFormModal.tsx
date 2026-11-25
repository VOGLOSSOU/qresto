import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { Button, Input, Modal } from '@/components/ui';
import type { Category } from '@/types/domain';
import { validateCategoryForm } from './menuValidation';

export interface CategoryFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  existingCategories: Category[];
  editingCategory: Category | null;
  isSubmitting: boolean;
  onSubmit: (name: string) => Promise<void>;
}

export function CategoryFormModal({
  isOpen,
  onClose,
  existingCategories,
  editingCategory,
  isSubmitting,
  onSubmit,
}: CategoryFormModalProps) {
  const formId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState('');
  const [error, setError] = useState<string | undefined>(undefined);
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setName(editingCategory?.name ?? '');
    setError(undefined);
    setTouched(false);
  }, [isOpen, editingCategory]);

  const runValidation = (nextName: string) =>
    validateCategoryForm(
      { name: nextName },
      {
        existingCategories,
        editingCategoryId: editingCategory?.id,
      },
    ).name;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setTouched(true);
    const nextError = runValidation(name);
    setError(nextError);

    if (nextError) {
      inputRef.current?.focus();
      return;
    }

    await onSubmit(name.trim());
  };

  const isEditing = editingCategory !== null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Renommer la catégorie' : 'Nouvelle catégorie'}
      footer={
        <div className="flex flex-wrap justify-end gap-sm">
          <Button variant="outline" onClick={onClose} disabled={isSubmitting}>
            Annuler
          </Button>
          <Button
            type="submit"
            form={formId}
            variant="primary"
            isLoading={isSubmitting}
          >
            {isEditing ? 'Enregistrer' : 'Créer la catégorie'}
          </Button>
        </div>
      }
    >
      <form id={formId} onSubmit={handleSubmit} noValidate className="space-y-md">
        <Input
          ref={inputRef}
          label="Nom de la catégorie"
          placeholder="Ex. Entrées, Grillades, Boissons"
          value={name}
          error={error}
          onChange={(event) => {
            const nextValue = event.target.value;
            setName(nextValue);
            if (touched) {
              setError(runValidation(nextValue));
            }
          }}
          onBlur={() => {
            setTouched(true);
            setError(runValidation(name));
          }}
          disabled={isSubmitting}
          required
        />
      </form>
    </Modal>
  );
}
