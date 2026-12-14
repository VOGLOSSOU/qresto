import type { HTMLAttributes, ReactNode } from 'react';

export type BadgeVariant =
  | 'success'
  | 'error'
  | 'warning'
  | 'info'
  | 'neutral'
  | 'outline'
  | 'primary'
  | 'status-pending'
  | 'status-preparing'
  | 'status-ready'
  | 'status-completed'
  | 'status-cancelled';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  /** Explicit text label is mandatory (color alone is never enough). */
  children: ReactNode;
}

const variantClasses: Record<BadgeVariant, string> = {
  success: 'bg-[#E8F5E9] text-success',
  error: 'bg-[#FDECEA] text-error',
  warning: 'bg-[#FFF8E1] text-[#8A5A00]',
  info: 'bg-[#E1F5FE] text-info',
  neutral: 'bg-surface-grey text-text-primary',
  outline: 'border border-border bg-surface text-text-primary',
  primary: 'bg-primary-surface text-primary',
  'status-pending': 'bg-[#F0F0F0] text-[#555555]',
  'status-preparing': 'bg-[#FFF3E0] text-[#B85700]',
  'status-ready': 'bg-[#E8F5E9] text-[#2E7D32]',
  'status-completed': 'bg-primary-surface text-primary',
  'status-cancelled': 'bg-[#FDECEA] text-error',
};

export function Badge({
  variant = 'neutral',
  className = '',
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={[
        'inline-flex items-center gap-1.5 rounded-full px-[10px] py-[2px] text-body-small font-medium leading-5 whitespace-nowrap',
        variantClasses[variant],
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      {children}
    </span>
  );
}
