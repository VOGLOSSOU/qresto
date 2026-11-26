import { useEffect, useId, useState, type FormEvent } from 'react';
import { Button, Modal } from '@/components/ui';
import type { CashPaymentMethod, RestaurantTable } from '@/types/domain';
import { formatFcfa } from '@/utils/format';

export interface CounterCheckoutModalProps {
  table: RestaurantTable | null;
  totalFcfa: number;
  isSubmitting: boolean;
  onClose: () => void;
  onConfirm: (tableNumber: number, method: CashPaymentMethod) => void;
}

const PAYMENT_METHODS: ReadonlyArray<{
  value: CashPaymentMethod;
  label: string;
  description: string;
}> = [
  {
    value: 'cash',
    label: 'Espèces',
    description: 'Règlement en billets / monnaie encaissé en caisse',
  },
  {
    value: 'tpe',
    label: 'Carte',
    description: 'Règlement par carte bancaire sur terminal de paiement',
  },
];

export function CounterCheckoutModal({
  table,
  totalFcfa,
  isSubmitting,
  onClose,
  onConfirm,
}: CounterCheckoutModalProps) {
  const radioGroupName = useId();
  const [method, setMethod] = useState<CashPaymentMethod>('cash');

  useEffect(() => {
    setMethod('cash');
  }, [table?.id]);

  if (!table) return null;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;
    onConfirm(table.tableNumber, method);
  };

  return (
    <Modal
      isOpen
      onClose={onClose}
      title={`Encaissement en caisse - Table ${table.tableNumber}`}
      maxWidthClassName="sm:max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-lg">
        <div className="flex items-center justify-between rounded-lg border border-divider bg-surface-grey/60 px-lg py-md">
          <span className="text-body-medium font-medium text-text-secondary">
            Montant à encaisser
          </span>
          <span className="text-headline-medium font-bold text-accent">
            {formatFcfa(totalFcfa)}
          </span>
        </div>

        <fieldset className="space-y-sm">
          <legend className="text-label-large text-text-primary">
            Mode de règlement en caisse
          </legend>
          <div className="space-y-sm pt-xs">
            {PAYMENT_METHODS.map((option) => {
              const inputId = `${radioGroupName}-${option.value}`;
              const isSelected = method === option.value;
              return (
                <div
                  key={option.value}
                  className={[
                    'flex min-h-[52px] items-start gap-md rounded-lg border px-md py-md transition-colors',
                    isSelected
                      ? 'border-primary bg-primary-surface/60'
                      : 'border-border bg-surface hover:bg-surface-grey',
                  ].join(' ')}
                >
                  <input
                    id={inputId}
                    type="radio"
                    name={radioGroupName}
                    value={option.value}
                    checked={isSelected}
                    onChange={() => setMethod(option.value)}
                    className="mt-1 h-4 w-4 shrink-0 cursor-pointer accent-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                  />
                  <label htmlFor={inputId} className="min-w-0 flex-1 cursor-pointer">
                    <span className="block text-body-large font-semibold text-text-primary">
                      {option.label}
                    </span>
                    <span className="block text-body-small text-text-secondary">
                      {option.description}
                    </span>
                  </label>
                </div>
              );
            })}
          </div>
        </fieldset>

        <p className="text-body-small text-text-secondary">
          La table passera au statut <strong>Payée</strong> et le reçu numérique sera
          immédiatement affiché sur l&apos;écran du client.
        </p>

        <div className="flex flex-wrap justify-end gap-sm border-t border-divider pt-md">
          <Button
            type="button"
            variant="outline"
            disabled={isSubmitting}
            onClick={onClose}
          >
            Annuler
          </Button>
          <Button type="submit" variant="primary" isLoading={isSubmitting}>
            Confirmer l&apos;encaissement ({formatFcfa(totalFcfa)})
          </Button>
        </div>
      </form>
    </Modal>
  );
}
