import { Button, Modal } from '@/components/ui';
import { getRoleLabel } from '@/features/auth/roles';
import type { StaffAccount } from '@/types/domain';

export interface DeactivateStaffModalProps {
  account: StaffAccount | null;
  isSubmitting: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void> | void;
}

export function DeactivateStaffModal({
  account,
  isSubmitting,
  onClose,
  onConfirm,
}: DeactivateStaffModalProps) {
  return (
    <Modal
      isOpen={account !== null}
      onClose={onClose}
      title="Désactiver le compte"
      footer={
        <>
          <Button
            type="button"
            variant="ghost"
            onClick={onClose}
            disabled={isSubmitting}
          >
            Annuler
          </Button>
          <Button
            type="button"
            variant="danger"
            isLoading={isSubmitting}
            onClick={() => void onConfirm()}
          >
            Désactiver
          </Button>
        </>
      }
    >
      {account && (
        <div className="space-y-md">
          <p className="text-body-medium text-text-primary">
            Confirmez-vous la désactivation du compte de{' '}
            <strong>{account.name}</strong> ({getRoleLabel(account.role)}) ?
          </p>
          <p className="text-body-small text-text-secondary">
            L&apos;accès à <span className="font-medium text-text-primary">/login</span>{' '}
            sera immédiatement bloqué pour{' '}
            <span className="font-medium text-text-primary">{account.email}</span>.
            Vous pourrez réactiver ce compte à tout moment en un clic.
          </p>
        </div>
      )}
    </Modal>
  );
}
