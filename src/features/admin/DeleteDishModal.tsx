import { Button, Modal } from '@/components/ui';
import type { Dish } from '@/types/domain';

export interface DeleteDishModalProps {
  dish: Dish | null;
  isDeleting: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}

export function DeleteDishModal({
  dish,
  isDeleting,
  onClose,
  onConfirm,
}: DeleteDishModalProps) {
  return (
    <Modal
      isOpen={dish !== null}
      onClose={onClose}
      title="Supprimer le plat"
      footer={
        <div className="flex flex-wrap justify-end gap-sm">
          <Button variant="outline" onClick={onClose} disabled={isDeleting}>
            Annuler
          </Button>
          <Button
            variant="danger"
            isLoading={isDeleting}
            onClick={() => void onConfirm()}
          >
            Supprimer
          </Button>
        </div>
      }
    >
      {dish && (
        <p className="text-body-medium text-text-secondary">
          Voulez-vous vraiment supprimer{' '}
          <strong className="text-text-primary">« {dish.name} »</strong> de la carte ? Il ne
          sera plus visible côté Client.
        </p>
      )}
    </Modal>
  );
}
