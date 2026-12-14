import { Link, NavLink } from 'react-router-dom';

export interface AdminNavContentProps {
  onNavigate?: () => void;
  navAriaLabel?: string;
}

const ADMIN_SECTIONS = [
  { to: '/admin', label: 'Menu', end: true },
  { to: '/admin/tables', label: 'Tables & QR', end: false },
  { to: '/admin/personnel', label: 'Personnel', end: false },
  { to: '/admin/encaissements', label: 'Encaissements', end: false },
] as const;

const OPERATIONAL_SHORTCUTS = [
  { to: '/cuisine', label: 'Écran Cuisine' },
  { to: '/salle', label: 'Gestion de salle' },
] as const;

export function AdminNavContent({
  onNavigate,
  navAriaLabel = 'Sections administration',
}: AdminNavContentProps) {
  return (
    <div className="space-y-xl">
      <nav aria-label={navAriaLabel}>
        <p className="mb-sm px-md text-label-small uppercase tracking-wider text-text-secondary">
          Gestion du restaurant
        </p>
        <ul className="space-y-xs">
          {ADMIN_SECTIONS.map((section) => (
            <li key={section.to}>
              <NavLink
                to={section.to}
                end={section.end}
                onClick={onNavigate}
                className={({ isActive }) =>
                  [
                    'flex min-h-[44px] items-center justify-between rounded-lg px-md py-sm text-body-medium font-medium transition-colors duration-200',
                    isActive
                      ? 'bg-primary-surface text-primary'
                      : 'text-text-secondary hover:bg-surface-grey hover:text-text-primary',
                  ].join(' ')
                }
              >
                <span>{section.label}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <div className="border-t border-divider pt-lg">
        <p className="mb-sm px-md text-label-small uppercase tracking-wider text-text-secondary">
          Raccourcis directs
        </p>
        <ul className="space-y-xs">
          {OPERATIONAL_SHORTCUTS.map((shortcut) => (
            <li key={shortcut.to}>
              <Link
                to={shortcut.to}
                onClick={onNavigate}
                className="flex min-h-[44px] items-center justify-between rounded-lg px-md py-sm text-body-medium font-medium text-text-secondary transition-colors duration-200 hover:bg-surface-grey hover:text-text-primary"
              >
                <span>{shortcut.label}</span>
                <span aria-hidden="true" className="text-text-light">
                  →
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
