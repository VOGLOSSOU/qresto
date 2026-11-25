import { Button, Modal } from '@/components/ui';
import { getTableStatusMeta } from '@/domain/stateMachine';
import type { RestaurantTable } from '@/types/domain';

export interface DeleteTableModalProps {
  table: RestaurantTable | null;
  isDeleting: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}

export function DeleteTableModal({
  table,
  isDeleting,
  onClose,
  onConfirm,
}: DeleteTableModalProps) {
  const hasActiveSession = table !== null && table.status !== 'free';
  const statusLabel = table ? getTableStatusMeta(table.status).label : '';

  return (
    <Modal
      isOpen={table !== null}
      onClose={onClose}
      title="Supprimer la table"
      footer={
        <div className="flex flex-wrap justify-end gap-sm">
          <Button variant="outline" onClick={onClose} disabled={isDeleting}>
            Annuler
          </Button>
          <Button
            variant="danger"
            disabled={hasActiveSession}
            isLoading={isDeleting}
            onClick={() => void onConfirm()}
          >
            Supprimer
          </Button>
        </div>
      }
    >
      {table && (
        <div className="space-y-md">
          {hasActiveSession ? (
            <div className="rounded-lg border border-warning/40 bg-warning/10 p-md text-body-medium text-text-primary">
              <p className="font-semibold">Suppression impossible</p>
              <p className="mt-xs text-text-secondary">
                La Table {table.tableNumber} a actuellement une session active (
                <strong className="text-text-primary">{statusLabel}</strong>). Encaissez puis
                libérez la table depuis la gestion de salle avant de la supprimer.
              </p>
            </div>
          ) : (
            <p className="text-body-medium text-text-secondary">
              Voulez-vous vraiment supprimer la{' '}
              <strong className="text-text-primary">Table {table.tableNumber}</strong> ? Son code
              QR ne sera plus associé à une table active. Cette action est définitive.
            </p>
          )}
        </div>
      )}
    </Modal>
  );
}
