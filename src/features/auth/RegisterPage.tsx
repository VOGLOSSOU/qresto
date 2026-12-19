import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Button, Input, JunaLogo } from '@/components/ui';
import { validateRegisterForm, type RegisterFormErrors } from '@/utils/validation';
import { useAuth } from './AuthContext';
import { getDefaultRouteForRole } from './roles';

export function RegisterPage() {
  const { user, isLoading, register } = useAuth();
  const navigate = useNavigate();

  const [restaurantName, setRestaurantName] = useState('');
  const [adminName, setAdminName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<RegisterFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isLoading && user) {
    return <Navigate to={getDefaultRouteForRole(user.role)} replace />;
  }

  const clearFieldError = (field: keyof RegisterFormErrors) => {
    setFieldErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError(null);

    const errors = validateRegisterForm({
      restaurantName,
      adminName,
      email,
      password,
      confirmPassword,
    });
    setFieldErrors(errors);
    if (Object.values(errors).some(Boolean)) {
      return;
    }

    setIsSubmitting(true);
    try {
      const nextSession = await register({
        restaurantName: restaurantName.trim(),
        adminName: adminName.trim(),
        email: email.trim(),
        password,
      });
      navigate(getDefaultRouteForRole(nextSession.user.role), { replace: true });
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Impossible de créer votre compte. Veuillez réessayer.";
      setSubmitError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background px-lg py-xl">
      <div className="w-full max-w-[460px] rounded-lg border border-border bg-surface p-xl shadow-sm sm:p-xxl">
        <div className="mb-xl flex flex-col items-center text-center">
          <Link to="/">
            <JunaLogo size={48} showWordmark />
          </Link>
          <h1 className="mt-lg text-headline-large text-text-primary">
            Créez votre compte restaurant
          </h1>
          <p className="mt-xs text-body-medium text-text-secondary">
            Quelques informations suffisent pour commencer à encaisser dès aujourd&apos;hui.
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
            label="Nom du restaurant"
            type="text"
            name="restaurantName"
            autoComplete="organization"
            placeholder="Chez Awa"
            value={restaurantName}
            onChange={(event) => {
              setRestaurantName(event.target.value);
              clearFieldError('restaurantName');
            }}
            error={fieldErrors.restaurantName}
            disabled={isSubmitting}
          />

          <Input
            label="Votre nom"
            type="text"
            name="adminName"
            autoComplete="name"
            placeholder="Awa Houngbédji"
            value={adminName}
            onChange={(event) => {
              setAdminName(event.target.value);
              clearFieldError('adminName');
            }}
            error={fieldErrors.adminName}
            disabled={isSubmitting}
          />

          <Input
            label="Adresse email"
            type="email"
            name="email"
            autoComplete="email"
            placeholder="vous@votrerestaurant.bj"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              clearFieldError('email');
            }}
            error={fieldErrors.email}
            disabled={isSubmitting}
          />

          <Input
            label="Mot de passe"
            type="password"
            name="password"
            autoComplete="new-password"
            placeholder="6 caractères minimum"
            value={password}
            onChange={(event) => {
              setPassword(event.target.value);
              clearFieldError('password');
            }}
            error={fieldErrors.password}
            disabled={isSubmitting}
          />

          <Input
            label="Confirmer le mot de passe"
            type="password"
            name="confirmPassword"
            autoComplete="new-password"
            placeholder="Ressaisissez le même mot de passe"
            value={confirmPassword}
            onChange={(event) => {
              setConfirmPassword(event.target.value);
              clearFieldError('confirmPassword');
            }}
            error={fieldErrors.confirmPassword}
            disabled={isSubmitting}
          />

          <Button type="submit" variant="primary" size="lg" fullWidth isLoading={isSubmitting}>
            Créer mon compte
          </Button>
        </form>

        <p className="mt-xl text-center text-body-medium text-text-secondary">
          Déjà inscrit ?{' '}
          <Link to="/login" className="font-semibold text-primary hover:underline">
            Connectez-vous
          </Link>
        </p>
      </div>
    </main>
  );
}
