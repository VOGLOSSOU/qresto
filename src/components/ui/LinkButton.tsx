import { Link, type LinkProps } from 'react-router-dom';
import { buttonSizeClasses, buttonVariantClasses, type ButtonSize, type ButtonVariant } from './Button';

export interface LinkButtonProps extends LinkProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
}

// Même apparence que Button, mais pour une vraie navigation (balise <a> via
// react-router) : clic droit / ouverture dans un nouvel onglet fonctionnent,
// contrairement à un <button onClick={navigate(...)}>.
export function LinkButton({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  className = '',
  children,
  ...props
}: LinkButtonProps) {
  return (
    <Link
      className={[
        'inline-flex items-center justify-center gap-sm rounded-lg font-semibold transition-all duration-200',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2',
        buttonVariantClasses[variant],
        buttonSizeClasses[size],
        fullWidth ? 'w-full' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      {children}
    </Link>
  );
}
