import type { HTMLAttributes } from 'react';

export interface SkeletonProps extends HTMLAttributes<HTMLDivElement> {
  variant?: 'text' | 'card' | 'circle';
}

export function Skeleton({
  variant = 'text',
  className = '',
  ...props
}: SkeletonProps) {
  const baseClass =
    variant === 'circle'
      ? 'rounded-full'
      : variant === 'card'
        ? 'rounded-lg'
        : 'rounded-sm h-4';

  return (
    <div
      aria-hidden="true"
      className={['motion-safe:animate-pulse bg-surface-grey', baseClass, className]
        .filter(Boolean)
        .join(' ')}
      {...props}
    />
  );
}
