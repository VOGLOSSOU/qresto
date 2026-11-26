interface JunaLogoProps {
  /** Height and width of the square logo artwork in pixels (default 40). */
  size?: number;
  /** Whether to render the separate "Juna QResto" product name beside the logo. */
  showWordmark?: boolean;
  /** Optional subtitle displayed below the product name (e.g. restaurant name). */
  subtitle?: string;
  className?: string;
  titleClassName?: string;
}

export function JunaLogo({
  size = 40,
  showWordmark = true,
  subtitle,
  className = '',
  titleClassName = 'text-title-large',
}: JunaLogoProps) {
  // Charte Juna §1: free clearspace margin >= 1/4 of logo height around the artwork.
  const clearSpace = Math.ceil(size / 4);

  return (
    <div className={`inline-flex items-center gap-sm ${className}`}>
      <div
        className="inline-flex shrink-0 items-center justify-center"
        style={{ padding: `${clearSpace}px` }}
      >
        <img
          src="/juna-logo.png"
          alt="Logo Juna"
          width={size}
          height={size}
          className="object-contain select-none"
          style={{ width: `${size}px`, height: `${size}px` }}
        />
      </div>
      {showWordmark && (
        <div className="min-w-0 leading-tight">
          <span
            className={`block truncate font-bold tracking-tight text-text-primary ${titleClassName}`}
          >
            Juna QResto
          </span>
          {subtitle && (
            <span className="block truncate text-body-small text-text-secondary">
              {subtitle}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
