import { Button, Modal } from '@/components/ui';
import type { Category } from '@/types/domain';

export interface DeleteCategoryModalProps {
  category: Category | null;
  dishCount: number;
  isDeleting: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}

export function DeleteCategoryModal({
  category,
  dishCount,
  isDeleting,
  onClose,
  onConfirm,
}: DeleteCategoryModalProps) {
  const hasDishes = dishCount > 0;

  return (
    <Modal
      isOpen={category !== null}
      onClose={onClose}
      title="Supprimer la catégorie"
      footer={
        <div className="flex flex-wrap justify-end gap-sm">
          <Button variant="outline" onClick={onClose} disabled={isDeleting}>
            Annuler
          </Button>
          <Button
            variant="danger"
            disabled={hasDishes}
            isLoading={isDeleting}
            onClick={() => void onConfirm()}
          >
            Supprimer
          </Button>
        </div>
      }
    >
      {category && (
        <div className="space-y-md">
          {hasDishes ? (
            <div className="rounded-lg border border-warning/40 bg-warning/10 p-md text-body-medium text-text-primary">
              <p className="font-semibold">Suppression impossible</p>
              <p className="mt-xs text-text-secondary">
                La catégorie « {category.name} » contient actuellement {dishCount}{' '}
                {dishCount > 1 ? 'plats' : 'plat'}. Déplacez ou supprimez ces plats avant de
                supprimer la catégorie.
              </p>
            </div>
          ) : (
            <p className="text-body-medium text-text-secondary">
              Voulez-vous vraiment supprimer la catégorie{' '}
              <strong className="text-text-primary">« {category.name} »</strong> ? Cette action
              est définitive.
            </p>
          )}
        </div>
      )}
    </Modal>
  );
}
