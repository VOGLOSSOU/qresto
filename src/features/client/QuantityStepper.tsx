export interface QuantityStepperProps {
  itemName: string;
  quantity: number;
  onDecrement: () => void;
  onIncrement: () => void;
  incrementDisabled?: boolean;
}

export function QuantityStepper({
  itemName,
  quantity,
  onDecrement,
  onIncrement,
  incrementDisabled = false,
}: QuantityStepperProps) {
  return (
    <div
      className="inline-flex shrink-0 items-center gap-xs rounded-lg border border-primary/25 bg-primary-surface p-0.5"
      role="group"
      aria-label={`Quantité pour ${itemName}`}
    >
      <button
        type="button"
        onClick={onDecrement}
        aria-label={`Retirer 1 ${itemName}`}
        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md text-title-medium font-bold text-primary transition-colors hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:min-h-[32px] sm:min-w-[32px]"
      >
        -
      </button>
      <span
        aria-live="polite"
        className="min-w-[24px] text-center text-label-large font-semibold text-text-primary"
      >
        {quantity}
      </span>
      <button
        type="button"
        disabled={incrementDisabled}
        onClick={onIncrement}
        aria-label={`Ajouter 1 ${itemName}`}
        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md bg-primary text-title-medium font-bold text-text-on-primary transition-colors hover:bg-primary-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-[32px] sm:min-w-[32px]"
      >
        +
      </button>
    </div>
  );
}
