import type { FormEvent } from 'react';
import { Button, Modal } from '@/components/ui';
import type { RestaurantTable } from '@/types/domain';

export interface ReleaseTableModalProps {
  table: RestaurantTable | null;
  isSubmitting: boolean;
  onClose: () => void;
  onConfirm: (tableNumber: number) => void;
}

export function ReleaseTableModal({
  table,
  isSubmitting,
  onClose,
  onConfirm,
}: ReleaseTableModalProps) {
  if (!table) return null;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;
    onConfirm(table.tableNumber);
  };

  return (
    <Modal
      isOpen
      onClose={onClose}
      title={`Libérer la table ${table.tableNumber}`}
      maxWidthClassName="sm:max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-lg">
        <p className="text-body-medium text-text-primary">
          Confirmez-vous que la <strong>Table {table.tableNumber}</strong> est débarrassée
          et prête pour de nouveaux clients ? Elle repassera au statut{' '}
          <strong>Libre</strong> avec une session vierge.
        </p>

        <div className="flex flex-wrap justify-end gap-sm border-t border-divider pt-md">
          <Button
            type="button"
            variant="outline"
            autoFocus
            disabled={isSubmitting}
            onClick={onClose}
          >
            Annuler
          </Button>
          <Button type="submit" variant="primary" isLoading={isSubmitting}>
            Confirmer la libération
          </Button>
        </div>
      </form>
    </Modal>
  );
}
