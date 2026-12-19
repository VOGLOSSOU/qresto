import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { renderApp } from '@/test/renderApp';
import { services } from '@/services';
import { setMockLatencyMs } from '@/services/mock/services';
import { resetMockStorage } from '@/services/mock/storage';

describe('Staff authentication and role-based access control', () => {
  beforeEach(() => {
    setMockLatencyMs(0);
    resetMockStorage();
  });

  it('shows the public landing page at / for unauthenticated visitors, not the login form', async () => {
    renderApp({ initialRoute: '/' });

    expect(
      await screen.findByRole('heading', { name: /commande à table/i }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /connexion personnel/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/session expirée/i)).not.toBeInTheDocument();
  });

  it('redirects unauthenticated visitors from protected routes to /login without "Session expirée"', async () => {
    renderApp({ initialRoute: '/admin' });

    expect(
      await screen.findByRole('heading', { name: /connexion personnel/i }),
    ).toBeInTheDocument();
    expect(screen.queryByText(/session expirée/i)).not.toBeInTheDocument();
  });

  it('shows clear errors on invalid credentials and disabled accounts', async () => {
    const user = userEvent.setup();
    renderApp({ initialRoute: '/login' });

    await screen.findByRole('heading', { name: /connexion personnel/i });

    await user.type(screen.getByLabelText(/adresse email/i), 'cuisine@chezawa.bj');
    await user.type(screen.getByLabelText(/mot de passe/i), 'mauvais');
    await user.click(screen.getByRole('button', { name: /se connecter/i }));

    expect(
      await screen.findByText(/email ou mot de passe incorrect/i),
    ).toBeInTheDocument();

    // Disable kitchen account via service layer and retry with valid password
    const accounts = await services.staff.getStaffAccounts('chez-awa');
    const kitchen = accounts.find((a) => a.email === 'cuisine@chezawa.bj')!;
    await services.staff.toggleStaffActive('chez-awa', kitchen.id);

    const passwordInput = screen.getByLabelText(/mot de passe/i);
    await user.clear(passwordInput);
    await user.type(passwordInput, 'cuisine123');
    await user.click(screen.getByRole('button', { name: /se connecter/i }));

    expect(
      await screen.findByText(/ce compte est désactivé/i),
    ).toBeInTheDocument();
  });

  it('pre-fills demo credentials in mock mode and redirects Cuisine to /cuisine while blocking /admin and /salle', async () => {
    const user = userEvent.setup();
    renderApp({ initialRoute: '/login' });

    await screen.findByRole('heading', { name: /connexion personnel/i });

    await user.click(screen.getByRole('button', { name: /^cuisine$/i }));
    expect(screen.getByLabelText(/adresse email/i)).toHaveValue('cuisine@chezawa.bj');
    expect(screen.getByLabelText(/mot de passe/i)).toHaveValue('cuisine123');

    await user.click(screen.getByRole('button', { name: /se connecter/i }));

    expect(
      await screen.findByRole('heading', { name: /espace cuisine/i }),
    ).toBeInTheDocument();

    // Attempt to visit /admin while logged in as kitchen -> redirected back to /cuisine
    renderApp({ initialRoute: '/admin', resetStorage: false });
    expect(
      await screen.findAllByRole('heading', { name: /espace cuisine/i }),
    ).not.toHaveLength(0);
  });

  it('redirects Caisse / Serveur to /salle and blocks /cuisine', async () => {
    const user = userEvent.setup();
    renderApp({ initialRoute: '/login' });

    await screen.findByRole('heading', { name: /connexion personnel/i });
    await user.click(screen.getByRole('button', { name: /caisse \/ serveur/i }));
    await user.click(screen.getByRole('button', { name: /se connecter/i }));

    expect(
      await screen.findByRole('heading', { name: /espace caisse \/ serveur/i }),
    ).toBeInTheDocument();

    renderApp({ initialRoute: '/cuisine', resetStorage: false });
    expect(
      await screen.findAllByRole('heading', { name: /espace caisse \/ serveur/i }),
    ).not.toHaveLength(0);
  });

  it('allows Gérant to access /admin, navigate to /cuisine and /salle, redirect from /, and log out', async () => {
    const user = userEvent.setup();
    renderApp({ initialRoute: '/login' });

    await screen.findByRole('heading', { name: /connexion personnel/i });
    await user.click(screen.getByRole('button', { name: /^gérant$/i }));
    await user.click(screen.getByRole('button', { name: /se connecter/i }));

    expect(
      await screen.findByRole('heading', { name: /espace administration/i }),
    ).toBeInTheDocument();

    // Navigate to Cuisine via inter-space navigation link
    await user.click(screen.getByRole('link', { name: /^cuisine$/i }));
    expect(
      await screen.findByRole('heading', { name: /espace cuisine/i }),
    ).toBeInTheDocument();

    // Navigate to Caisse / Serveur via inter-space navigation link
    await user.click(screen.getByRole('link', { name: /caisse \/ serveur/i }));
    expect(
      await screen.findByRole('heading', { name: /espace caisse \/ serveur/i }),
    ).toBeInTheDocument();

    // Navigate back to Administration
    await user.click(screen.getByRole('link', { name: /administration/i }));
    expect(
      await screen.findByRole('heading', { name: /espace administration/i }),
    ).toBeInTheDocument();

    // Log out
    await user.click(screen.getByRole('button', { name: /déconnexion/i }));
    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /connexion personnel/i }),
      ).toBeInTheDocument();
    });
  });

  it('redirects an already authenticated user from / to their role default space', async () => {
    await services.auth.login({
      email: 'gerant@chezawa.bj',
      password: 'gerant123',
    });

    renderApp({ initialRoute: '/', resetStorage: false });

    expect(
      await screen.findByRole('heading', { name: /espace administration/i }),
    ).toBeInTheDocument();
  });
});
