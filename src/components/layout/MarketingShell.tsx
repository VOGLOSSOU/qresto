import type { ReactNode } from 'react';
import { AuthIntro } from '@/features/auth/AuthIntro';
import { ProductFooter } from './ProductFooter';
import { Link } from 'react-router-dom';
import { JunaLogo, LinkButton } from '@/components/ui';

interface MarketingShellProps {
  children: ReactNode;
  /** Masque les boutons "Se connecter" / "S'inscrire" déjà présents ailleurs sur la page (ex. le formulaire lui-même). */
  nav?: 'both' | 'login-only' | 'register-only' | 'none';
  contentClassName?: string;
  registration?: boolean;
}

export function MarketingShell({ children, nav = 'both', contentClassName = '', registration = false }: MarketingShellProps) {
  return (
    <div className="qr-auth">
      <header className="qr-auth-header">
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

      <main className={`qr-auth-main ${contentClassName}`}>
        <div className="qr-auth-layout">
          <AuthIntro registration={registration} />
          {children}
        </div>
      </main>
      <ProductFooter />
    </div>
  );
}
