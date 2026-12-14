import { useId } from 'react';
import { Badge, Button, Modal } from '@/components/ui';
import { formatFcfa } from '@/utils/format';
import { getCartItemCount, getCartTotalFcfa, type CartItem } from './cartStorage';
import { QuantityStepper } from './QuantityStepper';

export interface CartSheetProps {
  isOpen: boolean;
  onClose: () => void;
  tableNumber: number;
  items: CartItem[];
  kitchenNote: string;
  unavailableDishIds: Set<string>;
  isSubmitting: boolean;
  orderingDisabled?: boolean;
  onChangeQuantity: (dishId: string, nextQuantity: number) => void;
  onChangeKitchenNote: (note: string) => void;
  onSubmitOrder: () => void;
}

export function CartSheet({
  isOpen,
  onClose,
  tableNumber,
  items,
  kitchenNote,
  unavailableDishIds,
  isSubmitting,
  orderingDisabled = false,
  onChangeQuantity,
  onChangeKitchenNote,
  onSubmitOrder,
}: CartSheetProps) {
  const noteInputId = useId();
  const itemCount = getCartItemCount(items);
  const totalFcfa = getCartTotalFcfa(items);
  const hasUnavailableItems = items.some((item) => unavailableDishIds.has(item.dishId));

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Votre panier - Table ${tableNumber}`}
      footer={
        items.length > 0 ? (
          <div className="space-y-md">
            <div className="flex items-center justify-between">
              <span className="text-body-medium font-medium text-text-secondary">
                Total ({itemCount} {itemCount > 1 ? 'articles' : 'article'})
              </span>
              <span className="text-title-large font-bold text-accent">
                {formatFcfa(totalFcfa)}
              </span>
            </div>
            <Button
              variant="primary"
              size="lg"
              fullWidth
              isLoading={isSubmitting}
              disabled={orderingDisabled || hasUnavailableItems || items.length === 0}
              onClick={onSubmitOrder}
            >
              Envoyer en cuisine
            </Button>
          </div>
        ) : undefined
      }
    >
      {items.length === 0 ? (
        <p className="py-lg text-center text-body-medium text-text-secondary">
          Votre panier est vide. Ajoutez des plats depuis le menu pour lancer une tournée.
        </p>
      ) : (
        <div className="space-y-lg">
          {hasUnavailableItems && (
            <div
              role="alert"
              className="rounded-lg border border-error/30 bg-error/10 px-md py-sm text-body-small text-error"
            >
              Un ou plusieurs plats de votre panier sont désormais épuisés. Retirez-les avant
              d&apos;envoyer votre tournée.
            </div>
          )}

          <ul className="divide-y divide-divider">
            {items.map((item) => {
              const isUnavailable = unavailableDishIds.has(item.dishId);
              return (
                <li
                  key={item.dishId}
                  className="flex items-center justify-between gap-md py-md first:pt-0 last:pb-0"
                >
                  <div className="min-w-0 flex-1 space-y-xs">
                    <div className="flex flex-wrap items-center gap-sm">
                      <span className="break-words text-title-medium font-semibold text-text-primary">
                        {item.dishName}
                      </span>
                      {isUnavailable && <Badge variant="error">Épuisé</Badge>}
                    </div>
                    <p className="text-body-small text-text-secondary">
                      {formatFcfa(item.unitPriceFcfa)} × {item.quantity} ={' '}
                      <span className="font-semibold text-accent-accessible">
                        {formatFcfa(item.unitPriceFcfa * item.quantity)}
                      </span>
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-xs">
                    <QuantityStepper
                      itemName={item.dishName}
                      quantity={item.quantity}
                      onDecrement={() => onChangeQuantity(item.dishId, item.quantity - 1)}
                      onIncrement={() => onChangeQuantity(item.dishId, item.quantity + 1)}
                      incrementDisabled={isUnavailable || orderingDisabled}
                    />
                    <button
                      type="button"
                      onClick={() => onChangeQuantity(item.dishId, 0)}
                      aria-label={`Supprimer ${item.dishName}`}
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md text-text-secondary transition-colors hover:bg-error/10 hover:text-error focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-error sm:min-h-[34px] sm:min-w-[34px]"
                    >
                      <svg
                        className="h-4 w-4"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        aria-hidden="true"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                        />
                      </svg>
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>

          <div className="space-y-xs pt-sm">
            <label
              htmlFor={noteInputId}
              className="block text-label-large text-text-primary"
            >
              Note pour la cuisine (optionnel)
            </label>
            <textarea
              id={noteInputId}
              rows={2}
              maxLength={160}
              value={kitchenNote}
              onChange={(event) => onChangeKitchenNote(event.target.value)}
              placeholder="Ex. Sans piment, sauce à part..."
              className="w-full resize-none rounded-lg border border-border bg-surface px-4 py-2.5 text-body-medium text-text-primary placeholder:text-text-secondary/80 transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
        </div>
      )}
    </Modal>
  );
}
