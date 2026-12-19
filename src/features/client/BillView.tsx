import { useId, useMemo, useState } from 'react';
import { Badge, Button, EmptyState, Input } from '@/components/ui';
import type { Order, Payment, Receipt, TableStatus } from '@/types/domain';
import { formatFcfa, formatTime } from '@/utils/format';
import {
  calculateBillSubtotalFcfa,
  calculateBillTotalFcfa,
  calculateOrderTotalFcfa,
  calculateTipFcfa,
  getOrderStatusMeta,
  INITIAL_TIP_SELECTION,
  parseCustomTipFcfa,
  type TipMode,
  type TipSelection,
} from './billCalculations';
import { FeexPayPayment } from './FeexPayPayment';

export interface BillViewProps {
  slug: string;
  tableNumber: number;
  tableStatus: TableStatus;
  sessionId?: string;
  orders: Order[];
  isRequestingBill: boolean;
  onBackToMenu: () => void;
  onRequestCounterBill: () => void;
  onFeexPaySuccess: (result: { payment: Payment; receipt: Receipt }) => void;
  onCheckPaymentStatus?: () => void;
}

const TIP_OPTIONS: ReadonlyArray<{ mode: TipMode; label: string }> = [
  { mode: 'none', label: 'Aucun' },
  { mode: 'percent_5', label: '5 %' },
  { mode: 'percent_10', label: '10 %' },
  { mode: 'custom', label: 'Montant libre' },
];

export function BillView({
  slug,
  tableNumber,
  tableStatus,
  sessionId,
  orders,
  isRequestingBill,
  onBackToMenu,
  onRequestCounterBill,
  onFeexPaySuccess,
  onCheckPaymentStatus,
}: BillViewProps) {
  const tipGroupName = useId();
  const [tipSelection, setTipSelection] = useState<TipSelection>(INITIAL_TIP_SELECTION);
  const [customTipText, setCustomTipText] = useState('');

  const subtotalFcfa = useMemo(() => calculateBillSubtotalFcfa(orders), [orders]);
  const tipFcfa = useMemo(
    () => calculateTipFcfa(subtotalFcfa, tipSelection),
    [subtotalFcfa, tipSelection],
  );
  const totalFcfa = useMemo(
    () => calculateBillTotalFcfa(subtotalFcfa, tipFcfa),
    [subtotalFcfa, tipFcfa],
  );

  const handleTipModeChange = (mode: TipMode) => {
    setTipSelection({
      mode,
      customAmountFcfa: mode === 'custom' ? parseCustomTipFcfa(customTipText) : 0,
    });
  };

  const handleCustomTipChange = (raw: string) => {
    setCustomTipText(raw);
    const parsed = parseCustomTipFcfa(raw);
    setTipSelection({
      mode: 'custom',
      customAmountFcfa: parsed,
    });
  };

  const isBillRequested = tableStatus === 'bill_requested';

  return (
    <div className="space-y-xl">
      <div className="flex flex-wrap items-center justify-between gap-md">
        <div>
          <h1 className="text-headline-medium text-text-primary">
            Ma note - Table {tableNumber}
          </h1>
          <p className="text-body-medium text-text-secondary">
            Note partagée en temps réel pour toute la table
          </p>
        </div>
        <Button type="button" variant="outline" size="md" onClick={onBackToMenu}>
          Retour au menu
        </Button>
      </div>

      {isBillRequested && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-lg border border-info/40 bg-info/10 px-lg py-md text-body-medium text-text-primary"
        >
          <p className="font-semibold text-info">Addition demandée en caisse</p>
          <p className="mt-xs text-body-small text-text-primary">
            Un serveur arrive à votre table pour encaisser votre note. Vous pouvez toujours
            régler immédiatement par Mobile Money ou renvoyer une nouvelle tournée depuis le menu.
          </p>
        </div>
      )}

      {orders.length === 0 ? (
        <EmptyState
          title="Aucune tournée sur votre note"
          description="Envoyez une première tournée depuis le menu pour ouvrir la note partagée de votre table."
          action={
            <Button type="button" variant="primary" onClick={onBackToMenu}>
              Voir le menu
            </Button>
          }
        />
      ) : (
        <>
          <section aria-labelledby="bill-rounds-heading" className="space-y-md">
            <h2 id="bill-rounds-heading" className="text-title-large font-semibold text-text-primary">
              Tournées envoyées ({orders.length})
            </h2>

            <ul className="space-y-md">
              {orders.map((order) => {
                const statusMeta = getOrderStatusMeta(order.status);
                const isCancelled = order.status === 'cancelled';
                const orderTotal = calculateOrderTotalFcfa(order);

                return (
                  <li
                    key={order.id}
                    className={[
                      'rounded-lg border border-divider bg-surface p-lg shadow-sm',
                      isCancelled ? 'opacity-75' : '',
                    ].join(' ')}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-sm border-b border-divider pb-sm">
                      <div className="flex items-center gap-sm">
                        <span className="text-title-medium font-semibold text-text-primary">
                          {order.orderNumber}
                        </span>
                        <span className="text-body-small text-text-secondary">
                          {formatTime(order.createdAt)}
                        </span>
                      </div>
                      <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                    </div>

                    <ul className="mt-md space-y-xs">
                      {order.items.map((item, idx) => (
                        <li
                          key={`${order.id}-${item.dishId}-${idx}`}
                          className={[
                            'flex items-baseline justify-between gap-md text-body-medium',
                            isCancelled ? 'line-through text-text-secondary' : 'text-text-primary',
                          ].join(' ')}
                        >
                          <span className="min-w-0 break-words">
                            {item.quantity} × {item.dishName}
                          </span>
                          <span className="shrink-0 font-medium">
                            {formatFcfa(item.unitPriceFcfa * item.quantity)}
                          </span>
                        </li>
                      ))}
                    </ul>

                    {order.kitchenNote && (
                      <p className="mt-sm rounded-md bg-surface-grey px-md py-xs text-body-small text-text-secondary">
                        Note cuisine : {order.kitchenNote}
                      </p>
                    )}

                    {isCancelled && order.cancellationReason && (
                      <p className="mt-sm text-body-small text-error">
                        Motif d&apos;annulation : {order.cancellationReason}
                      </p>
                    )}

                    <div className="mt-md flex items-center justify-between border-t border-divider pt-sm text-body-small">
                      <span className="text-text-secondary">
                        {isCancelled ? 'Exclue de la note' : 'Total de la tournée'}
                      </span>
                      <span
                        className={[
                          'font-semibold',
                          isCancelled ? 'line-through text-text-secondary' : 'text-text-primary',
                        ].join(' ')}
                      >
                        {formatFcfa(orderTotal)}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>

          {subtotalFcfa === 0 ? (
            <div
              role="status"
              className="rounded-lg border border-divider bg-surface p-lg text-center space-y-md"
            >
              <p className="text-body-medium text-text-secondary">
                Toutes les tournées de cette table ont été annulées. Montant à régler :{' '}
                <strong className="font-semibold text-text-primary">0 FCFA</strong>.
              </p>
              <Button type="button" variant="primary" onClick={onBackToMenu}>
                Retour au menu
              </Button>
            </div>
          ) : (
            <>
              <section
                aria-labelledby="bill-summary-heading"
                className="rounded-lg border border-divider bg-surface p-lg shadow-sm space-y-lg"
              >
                <h2
                  id="bill-summary-heading"
                  className="text-title-large font-semibold text-text-primary"
                >
                  Récapitulatif et pourboire
                </h2>

                <fieldset className="space-y-sm">
                  <legend className="text-label-large text-text-primary">
                    Pourboire (optionnel)
                  </legend>
                  <div className="grid grid-cols-2 gap-sm sm:grid-cols-4">
                    {TIP_OPTIONS.map((option) => {
                      const isSelected = tipSelection.mode === option.mode;
                      const optionId = `${tipGroupName}-${option.mode}`;
                      return (
                        <label
                          key={option.mode}
                          htmlFor={optionId}
                          className={[
                            'flex min-h-[44px] cursor-pointer items-center justify-center gap-xs rounded-lg border px-md py-sm text-label-large transition-colors',
                            'focus-within:ring-2 focus-within:ring-primary focus-within:ring-offset-2',
                            isSelected
                              ? 'border-primary bg-primary-surface text-primary'
                              : 'border-border bg-surface text-text-primary hover:bg-surface-grey',
                          ].join(' ')}
                        >
                          <input
                            id={optionId}
                            type="radio"
                            name={tipGroupName}
                            value={option.mode}
                            checked={isSelected}
                            onChange={() => handleTipModeChange(option.mode)}
                            className="sr-only"
                          />
                          <span>{option.label}</span>
                        </label>
                      );
                    })}
                  </div>

                  {tipSelection.mode === 'custom' && (
                    <div className="pt-xs">
                      <Input
                        name="customTipFcfa"
                        type="text"
                        inputMode="numeric"
                        enterKeyHint="done"
                        autoCorrect="off"
                        spellCheck={false}
                        label="Montant du pourboire (FCFA)"
                        placeholder="Ex. 500"
                        value={customTipText}
                        onChange={(event) => handleCustomTipChange(event.target.value)}
                      />
                    </div>
                  )}
                </fieldset>

                <dl className="space-y-sm border-t border-divider pt-md text-body-medium">
                  <div className="flex items-center justify-between">
                    <dt className="text-text-secondary">Sous-total</dt>
                    <dd className="font-medium text-text-primary">{formatFcfa(subtotalFcfa)}</dd>
                  </div>
                  <div className="flex items-center justify-between">
                    <dt className="text-text-secondary">Pourboire</dt>
                    <dd className="font-medium text-text-primary">{formatFcfa(tipFcfa)}</dd>
                  </div>
                  <div className="flex items-center justify-between border-t border-divider pt-sm">
                    <dt className="text-title-medium font-semibold text-text-primary">
                      Total à régler
                    </dt>
                    <dd
                      data-testid="bill-total-amount"
                      className="text-headline-medium font-bold text-accent"
                    >
                      {formatFcfa(totalFcfa)}
                    </dd>
                  </div>
                </dl>
              </section>

              <FeexPayPayment
                sessionId={sessionId}
                slug={slug}
                tableNumber={tableNumber}
                totalFcfa={totalFcfa}
                tipFcfa={tipFcfa}
                onSuccess={onFeexPaySuccess}
                onCheckStatus={onCheckPaymentStatus}
              />

              <section
                aria-labelledby="counter-payment-heading"
                className="rounded-lg border border-divider bg-surface p-lg shadow-sm space-y-md"
              >
                <div>
                  <h3
                    id="counter-payment-heading"
                    className="text-title-large font-semibold text-text-primary"
                  >
                    Ou régler en caisse
                  </h3>
                  <p className="mt-xs text-body-small text-text-secondary">
                    Demandez l&apos;addition pour régler en espèces ou par carte avec un serveur.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  size="lg"
                  fullWidth
                  isLoading={isRequestingBill}
                  disabled={isBillRequested}
                  onClick={onRequestCounterBill}
                >
                  {isBillRequested ? 'Addition déjà demandée' : 'Payer en caisse'}
                </Button>
              </section>
            </>
          )}
        </>
      )}
    </div>
  );
}
