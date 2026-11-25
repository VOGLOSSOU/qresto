import { useEffect, useState, type FormEvent } from 'react';
import { Button, Input, Modal } from '@/components/ui';
import { calculateOrderTotalFcfa } from '@/features/client/billCalculations';
import type { Order } from '@/types/domain';
import { formatFcfa } from '@/utils/format';

export interface CancelOrderModalProps {
  order: Order | null;
  isSubmitting: boolean;
  onClose: () => void;
  onConfirm: (order: Order, reason?: string) => void;
}

export function CancelOrderModal({
  order,
  isSubmitting,
  onClose,
  onConfirm,
}: CancelOrderModalProps) {
  const [reason, setReason] = useState('');

  useEffect(() => {
    setReason('');
  }, [order?.id]);

  if (!order) return null;

  const orderTotal = calculateOrderTotalFcfa(order);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;
    onConfirm(order, reason.trim() || undefined);
  };

  return (
    <Modal
      isOpen
      onClose={onClose}
      title={`Annuler / Refuser ${order.orderNumber}`}
      maxWidthClassName="sm:max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-lg">
        <p className="text-body-medium text-text-primary">
          Cette action passera la tournée <strong>{order.orderNumber}</strong> (Table{' '}
          {order.tableNumber}, <strong>{formatFcfa(orderTotal)}</strong>) au statut{' '}
          <strong>Annulée</strong>, la déduira immédiatement de la note et la retirera de la
          file Cuisine.
        </p>

        <Input
          name="cancellationReason"
          type="text"
          label="Motif court (optionnel)"
          placeholder="Ex. Erreur de saisie, rupture de plat"
          maxLength={120}
          enterKeyHint="done"
          value={reason}
          onChange={(event) => setReason(event.target.value)}
        />

        <div className="flex flex-wrap justify-end gap-sm border-t border-divider pt-md">
          <Button
            type="button"
            variant="outline"
            autoFocus
            disabled={isSubmitting}
            onClick={onClose}
          >
            Conserver la tournée
          </Button>
          <Button type="submit" variant="danger" isLoading={isSubmitting}>
            Confirmer l&apos;annulation
          </Button>
        </div>
      </form>
    </Modal>
  );
}
