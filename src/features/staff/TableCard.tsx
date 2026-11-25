import { Badge } from '@/components/ui';
import {
  getTableStatusMeta,
  type TableOrdersSummary,
} from '@/domain/stateMachine';
import type { RestaurantTable } from '@/types/domain';
import { formatFcfa } from '@/utils/format';

export interface TableCardProps {
  table: RestaurantTable;
  summary: TableOrdersSummary;
  isPriority: boolean;
  isSelected: boolean;
  onSelect: (tableNumber: number) => void;
}

export function TableCard({
  table,
  summary,
  isPriority,
  isSelected,
  onSelect,
}: TableCardProps) {
  const statusMeta = getTableStatusMeta(table.status);
  const isBillRequested = table.status === 'bill_requested';
  const hasReady = summary.readyCount > 0;

  const readyLabel =
    summary.readyCount === 1 ? '1 prête' : `${summary.readyCount} prêtes`;

  return (
    <button
      type="button"
      data-priority={isPriority ? 'true' : 'false'}
      aria-pressed={isSelected}
      onClick={() => onSelect(table.tableNumber)}
      className={[
        'group flex min-h-[144px] w-full flex-col justify-between rounded-lg border bg-surface p-lg text-left transition-all',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2',
        isSelected ? 'ring-2 ring-primary ring-offset-1' : '',
        isBillRequested
          ? 'border-accent bg-[#FFF6F2] shadow-md hover:border-accent-hover'
          : hasReady
            ? 'border-status-ready bg-[#F3FAF4] shadow-md hover:border-primary'
            : table.status === 'paid'
              ? 'border-primary/40 bg-primary-surface/40 shadow-sm hover:border-primary'
              : 'border-border shadow-sm hover:border-primary/50 hover:shadow-md',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div className="flex w-full items-start justify-between gap-sm">
        <div className="min-w-0">
          <span className="block text-headline-medium font-bold text-text-primary">
            Table {table.tableNumber}
          </span>
          {isPriority && (
            <span
              className={[
                'mt-xs inline-flex items-center gap-1 text-body-small font-semibold',
                isBillRequested ? 'text-accent-accessible' : 'text-primary',
              ].join(' ')}
            >
              <span
                className={[
                  'inline-block h-2 w-2 rounded-full',
                  isBillRequested ? 'bg-accent' : 'bg-status-ready',
                ].join(' ')}
                aria-hidden="true"
              />
              {isBillRequested ? 'Action prioritaire' : 'Prête à servir'}
            </span>
          )}
        </div>

        <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
      </div>

      <div className="mt-md flex w-full flex-wrap items-end justify-between gap-sm border-t border-divider/70 pt-sm">
        <div>
          <span className="block text-body-small text-text-secondary">Note en cours</span>
          <span
            className={[
              'text-title-large font-bold',
              summary.billableTotalFcfa > 0 ? 'text-accent' : 'text-text-secondary',
            ].join(' ')}
          >
            {formatFcfa(summary.billableTotalFcfa)}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-xs">
          {hasReady ? (
            <Badge variant="status-ready">{readyLabel}</Badge>
          ) : (
            <span className="text-body-small text-text-secondary">0 prête</span>
          )}
        </div>
      </div>
    </button>
  );
}
