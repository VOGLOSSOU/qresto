import type { ReactNode } from 'react';

export interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: ReactNode;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({
  title,
  description,
  icon,
  action,
  className = '',
}: EmptyStateProps) {
  return (
    <div
      className={[
        'flex flex-col items-center justify-center rounded-lg border border-border bg-surface px-xl py-xxl text-center',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {icon && (
        <div
          className="mb-lg flex h-12 w-12 items-center justify-center rounded-full bg-primary-surface text-primary"
          aria-hidden="true"
        >
          {icon}
        </div>
      )}
      <h3 className="text-title-large text-text-primary">{title}</h3>
      {description && (
        <p className="mt-sm max-w-md text-body-medium leading-relaxed text-text-secondary">
          {description}
        </p>
      )}
      {action && <div className="mt-xl">{action}</div>}
    </div>
  );
}
