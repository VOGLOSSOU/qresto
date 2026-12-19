import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { JunaLogo, LinkButton } from '@/components/ui';

interface MarketingShellProps {
  children: ReactNode;
  /** Masque les boutons "Se connecter" / "S'inscrire" déjà présents ailleurs sur la page (ex. le formulaire lui-même). */
  nav?: 'both' | 'login-only' | 'register-only' | 'none';
  contentClassName?: string;
}

export function MarketingShell({ children, nav = 'both', contentClassName = '' }: MarketingShellProps) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="border-b border-divider bg-surface">
        <div className="mx-auto flex max-w-content items-center justify-between px-lg py-md">
          <Link to="/" aria-label="Retour à l'accueil Juna QResto">
            <JunaLogo size={36} showWordmark />
          </Link>
          {nav !== 'none' && (
            <nav className="flex items-center gap-sm">
              {nav !== 'register-only' && (
                <LinkButton to="/login" variant="ghost" size="md">
                  Se connecter
                </LinkButton>
              )}
              {nav !== 'login-only' && (
                <LinkButton to="/inscription" variant="primary" size="md">
                  S&apos;inscrire
                </LinkButton>
              )}
            </nav>
          )}
        </div>
      </header>

      <main className={`flex flex-1 flex-col ${contentClassName}`}>{children}</main>

      <footer className="border-t border-divider bg-surface py-lg">
        <div className="mx-auto flex max-w-content flex-col items-center justify-between gap-sm px-lg text-body-small text-text-secondary sm:flex-row">
          <JunaLogo size={24} showWordmark />
          <p>&copy; {new Date().getFullYear()} Juna QResto. Tous droits réservés.</p>
        </div>
      </footer>
    </div>
  );
}
