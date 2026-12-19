import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { MarketingShell } from '@/components/layout/MarketingShell';
import { Button, Input } from '@/components/ui';
import { appConfig } from '@/config/env';
import { services } from '@/services';
import { validateLoginForm, type LoginFormErrors } from '@/utils/validation';
import { useAuth } from './AuthContext';
import { getDefaultRouteForRole } from './roles';

export function LoginPage() {
  const { user, isLoading, login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<LoginFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isLoading && user) {
    return <Navigate to={getDefaultRouteForRole(user.role)} replace />;
  }

  const demoAccounts = appConfig.useMocks ? services.auth.getDemoAccounts() : [];

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError(null);

    const errors = validateLoginForm(email, password);
    setFieldErrors(errors);
    if (errors.email || errors.password) {
      return;
    }

    setIsSubmitting(true);
    try {
      const nextSession = await login({ email, password });
      navigate(getDefaultRouteForRole(nextSession.user.role), { replace: true });
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Impossible de vous connecter. Veuillez réessayer.';
      setSubmitError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFillDemo = (demoEmail: string, demoPassword: string) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setFieldErrors({});
    setSubmitError(null);
  };

  return (
    <MarketingShell nav="register-only" contentClassName="items-center justify-center px-lg py-xxxl">
      <div className="w-full max-w-[440px] rounded-lg border border-border bg-surface p-xl shadow-sm sm:p-xxl">
        <div className="mb-xl flex flex-col items-center text-center">
          <h1 className="text-headline-large text-text-primary">
            Connexion personnel
          </h1>
          <p className="mt-xs text-body-medium text-text-secondary">
            Identifiez-vous pour accéder à votre espace de service.
          </p>
        </div>

        {submitError && (
          <div
            role="alert"
            className="mb-lg rounded-md border border-error/30 bg-[#FDECEA] px-lg py-md text-body-medium text-error"
          >
            {submitError}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-lg">
          <Input
            label="Adresse email"
            type="email"
            name="email"
            autoComplete="email"
            placeholder="prenom@chezawa.bj"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              if (fieldErrors.email) {
                setFieldErrors((prev) => ({ ...prev, email: undefined }));
              }
            }}
            error={fieldErrors.email}
            disabled={isSubmitting}
          />

          <Input
            label="Mot de passe"
            type="password"
            name="password"
            autoComplete="current-password"
            placeholder="Votre mot de passe"
            value={password}
            onChange={(event) => {
              setPassword(event.target.value);
              if (fieldErrors.password) {
                setFieldErrors((prev) => ({ ...prev, password: undefined }));
              }
            }}
            error={fieldErrors.password}
            disabled={isSubmitting}
          />

          <Button
            type="submit"
            variant="primary"
            size="lg"
            fullWidth
            isLoading={isSubmitting}
          >
            Se connecter
          </Button>
        </form>

        {appConfig.useMocks && demoAccounts.length > 0 && (
          <section
            aria-label="Pré-remplissage des comptes démo"
            className="mt-xl border-t border-divider pt-lg"
          >
            <p className="mb-sm text-center text-body-small text-text-secondary">
              Pré-remplir un compte démo :
            </p>
            <div className="flex flex-wrap justify-center gap-sm">
              {demoAccounts.map((account) => (
                <Button
                  key={account.role}
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => handleFillDemo(account.email, account.password)}
                >
                  {account.label}
                </Button>
              ))}
            </div>
          </section>
        )}

        <p className="mt-xl text-center text-body-medium text-text-secondary">
          Pas encore de compte ?{' '}
          <Link to="/inscription" className="font-semibold text-primary hover:underline">
            Inscrivez votre restaurant
          </Link>
        </p>
      </div>
    </MarketingShell>
  );
}
