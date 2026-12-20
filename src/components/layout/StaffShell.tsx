import type { ReactNode } from 'react';
import { ProductFooter } from './ProductFooter';
import { NavLink, useNavigate } from 'react-router-dom';
import { Badge, Button, JunaLogo } from '@/components/ui';
import { useAuth } from '@/features/auth/AuthContext';
import { getRoleLabel } from '@/features/auth/roles';

interface StaffShellProps {
  title: string;
  children: ReactNode;
  sidebar?: ReactNode;
  hideSidebarOnMobile?: boolean;
  headerActions?: ReactNode;
}

const ADMIN_SPACE_LINKS = [
  { to: '/admin', label: 'Administration' },
  { to: '/cuisine', label: 'Cuisine' },
  { to: '/salle', label: 'Caisse / Serveur' },
];

export function StaffShell({
  title,
  children,
  sidebar,
  hideSidebarOnMobile = false,
  headerActions,
}: StaffShellProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-lg focus:py-sm focus:text-label-large focus:text-text-on-primary focus:shadow-lg"
      >
        Aller au contenu principal
      </a>
      <header className="no-print sticky top-0 z-30 border-b border-border bg-surface">
        <div className="mx-auto flex min-h-navbar max-w-content flex-wrap items-center justify-between gap-sm px-lg py-xs sm:px-xl">
          <div className="flex min-w-0 items-center gap-lg">
            <JunaLogo size={36} showWordmark subtitle="Chez Awa" />
          </div>

          <div className="flex items-center gap-md md:order-3">
            {headerActions}
            {user && (
              <div className="hidden items-center gap-sm sm:flex">
                <span className="text-body-medium font-medium text-text-primary">
                  {user.name}
                </span>
                <Badge variant="primary">{getRoleLabel(user.role)}</Badge>
              </div>
            )}
            <Button variant="outline" size="sm" onClick={handleLogout}>
              Déconnexion
            </Button>
          </div>

          {user?.role === 'admin' && (
            <nav
              aria-label="Navigation entre les espaces"
              className="flex w-full items-center gap-xs overflow-x-auto pb-xs md:order-2 md:w-auto md:pb-0"
            >
              {ADMIN_SPACE_LINKS.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  className={({ isActive }) =>
                    [
                      'inline-flex min-h-[44px] shrink-0 items-center rounded-lg px-md py-sm text-label-large transition-colors duration-200 sm:min-h-[36px]',
                      isActive
                        ? 'bg-primary-surface text-primary'
                        : 'text-text-secondary hover:bg-surface-grey hover:text-text-primary',
                    ].join(' ')
                  }
                >
                  {link.label}
                </NavLink>
              ))}
            </nav>
          )}
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-content flex-1 flex-col gap-xl px-lg py-xl sm:px-xl lg:flex-row">
        {sidebar && (
          <aside
            className={
              hideSidebarOnMobile
                ? 'no-print hidden shrink-0 lg:block lg:w-sidebar'
                : 'no-print w-full shrink-0 lg:w-sidebar'
            }
          >
            {sidebar}
          </aside>
        )}
        <main id="main-content" tabIndex={-1} className="min-w-0 flex-1 focus:outline-none">
          <h1 className="no-print mb-lg text-headline-large text-text-primary">{title}</h1>
          {children}
        </main>
      </div>
      <ProductFooter />
    </div>
  );
}
