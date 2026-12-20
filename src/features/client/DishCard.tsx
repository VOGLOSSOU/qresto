import { Badge, Button } from '@/components/ui';
import type { Dish } from '@/types/domain';
import { formatFcfa } from '@/utils/format';
import { QuantityStepper } from './QuantityStepper';

export interface DishCardProps {
  dish: Dish;
  quantity: number;
  onChangeQuantity: (nextQuantity: number) => void;
  /** True for the first 1-2 visible cards (LCP candidates). */
  isPriority?: boolean;
  /** True when the table is already paid and new orders are blocked. */
  orderingDisabled?: boolean;
}

export function DishCard({
  dish,
  quantity,
  onChangeQuantity,
  isPriority = false,
  orderingDisabled = false,
}: DishCardProps) {
  const isUnavailable = !dish.available;

  return (
    <article
      className={[
        'qr-client-dish flex items-stretch gap-md rounded-lg border border-divider bg-surface p-md shadow-sm transition-shadow duration-200',
        'md:flex-col md:gap-0 md:overflow-hidden md:p-0',
        isUnavailable ? 'opacity-65' : 'hover:shadow-md',
      ].join(' ')}
    >
      <div className="qr-dish-image relative aspect-[4/3] w-28 shrink-0 self-center overflow-hidden rounded-md bg-surface-grey md:w-full md:self-auto md:rounded-none">
        <img
          src={dish.imageUrl}
          alt={dish.name}
          width={400}
          height={300}
          fetchPriority={isPriority ? 'high' : undefined}
          loading={isPriority ? undefined : 'lazy'}
          className={[
            'h-full w-full object-cover',
            isUnavailable ? 'grayscale' : '',
          ]
            .filter(Boolean)
            .join(' ')}
        />
        {isUnavailable && (
          <div className="absolute left-2 top-2">
            <Badge variant="neutral">Épuisé</Badge>
          </div>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col justify-between gap-sm md:p-lg">
        <div className="min-w-0 space-y-xs">
          <h3 className="line-clamp-2 break-words text-title-medium font-semibold text-text-primary">
            {dish.name}
          </h3>
          {dish.description && (
            <p className="line-clamp-2 break-words text-body-small text-text-secondary">
              {dish.description}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-sm pt-xs">
          <span className="whitespace-nowrap text-label-large font-semibold text-accent-accessible">
            {formatFcfa(dish.priceFcfa)}
          </span>

          <div className="shrink-0">
            {isUnavailable ? (
              <Button
                variant="secondary"
                size="sm"
                disabled
                aria-label={`Ajouter ${dish.name}`}
              >
                Ajouter
              </Button>
            ) : quantity > 0 ? (
              <QuantityStepper
                itemName={dish.name}
                quantity={quantity}
                onDecrement={() => onChangeQuantity(quantity - 1)}
                onIncrement={() => onChangeQuantity(quantity + 1)}
                incrementDisabled={orderingDisabled}
              />
            ) : (
              <Button
                variant="primary"
                size="sm"
                disabled={orderingDisabled}
                onClick={() => onChangeQuantity(1)}
                aria-label={`Ajouter ${dish.name}`}
              >
                Ajouter
              </Button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
