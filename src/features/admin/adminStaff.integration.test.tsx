import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { services } from '@/services';
import { setMockLatencyMs } from '@/services/mock/services';
import { resetMockStorage } from '@/services/mock/storage';
import { renderApp } from '@/test/renderApp';

async function loginAsAdmin() {
  await services.auth.login({
    email: 'gerant@chezawa.bj',
    password: 'gerant123',
  });
}

describe('Admin Staff management (/admin/personnel)', () => {
  beforeEach(() => {
    setMockLatencyMs(0);
    resetMockStorage();
    window.localStorage.clear();
  });

  it('lists existing staff accounts with name, email, role, and status', async () => {
    await loginAsAdmin();

    renderApp({ initialRoute: '/admin/personnel', resetStorage: false });

    const staffList = await screen.findByRole('list', {
      name: /liste des comptes du personnel/i,
    });
    const items = within(staffList).getAllByRole('listitem');
    expect(items.length).toBeGreaterThanOrEqual(2);

    expect(within(staffList).getByText('Koffi Mensah')).toBeInTheDocument();
    expect(within(staffList).getByText('cuisine@chezawa.bj')).toBeInTheDocument();
    expect(within(staffList).getByText('Nadège Dossou')).toBeInTheDocument();
    expect(within(staffList).getByText('salle@chezawa.bj')).toBeInTheDocument();

    // Roles & active badges
    expect(within(staffList).getByText(/^Cuisine$/i)).toBeInTheDocument();
    expect(within(staffList).getByText(/^Caisse \/ Serveur$/i)).toBeInTheDocument();
    expect(within(staffList).getAllByText(/^Actif$/i).length).toBeGreaterThanOrEqual(2);
  });

  it('creates a new staff account, validates unique email, and allows immediate login on /login with role permissions', async () => {
    const user = userEvent.setup();
    await loginAsAdmin();

    renderApp({ initialRoute: '/admin/personnel', resetStorage: false });

    await screen.findByRole('list', { name: /liste des comptes du personnel/i });

    // Open create modal
    await user.click(screen.getByRole('button', { name: /ajouter un compte/i }));
    const dialog = screen.getByRole('dialog', { name: /nouveau compte personnel/i });

    const nameInput = within(dialog).getByLabelText(/nom complet/i);
    const emailInput = within(dialog).getByLabelText(/adresse email/i);
    const passwordInput = within(dialog).getByLabelText(/^mot de passe$/i);

    // Duplicate email validation
    await user.type(nameInput, 'Sèna Agossou');
    await user.type(emailInput, 'cuisine@chezawa.bj');
    await user.type(passwordInput, 'motdepasse123');
    await user.click(within(dialog).getByRole('radio', { name: /cuisine/i }));
    await user.click(within(dialog).getByRole('button', { name: /créer le compte/i }));

    expect(
      within(dialog).getByText(/un compte avec cet email existe déjà/i),
    ).toBeInTheDocument();

    // Fix email and create account with Cuisine role
    await user.clear(emailInput);
    await user.type(emailInput, 'sena.cuisine@chezawa.bj');
    await user.click(within(dialog).getByRole('button', { name: /créer le compte/i }));

    expect(await screen.findByText(/compte créé pour sèna agossou/i)).toBeInTheDocument();
    const staffList = screen.getByRole('list', {
      name: /liste des comptes du personnel/i,
    });
    expect(within(staffList).getByText('Sèna Agossou')).toBeInTheDocument();
    expect(within(staffList).getByText('sena.cuisine@chezawa.bj')).toBeInTheDocument();

    // Log out and immediately sign in with the newly created account
    await user.click(screen.getByRole('button', { name: /déconnexion/i }));
    await screen.findByRole('heading', { name: /connexion personnel/i });

    await user.type(screen.getByLabelText(/email/i), 'sena.cuisine@chezawa.bj');
    await user.type(screen.getByLabelText(/mot de passe/i), 'motdepasse123');
    await user.click(screen.getByRole('button', { name: /se connecter/i }));

    // Redirected to /cuisine with kitchen permissions
    expect(
      await screen.findByRole('heading', { name: /espace cuisine/i }),
    ).toBeInTheDocument();
  });

  it('edits an existing staff account and deactivates it with confirmation, blocking subsequent login until reactivated', async () => {
    const user = userEvent.setup();
    await loginAsAdmin();

    renderApp({ initialRoute: '/admin/personnel', resetStorage: false });

    const staffList = await screen.findByRole('list', {
      name: /liste des comptes du personnel/i,
    });

    // Edit Koffi Mensah: rename & switch role to Caisse / Serveur
    await user.click(
      within(staffList).getByRole('button', { name: /modifier le compte de koffi mensah/i }),
    );
    const editDialog = screen.getByRole('dialog', {
      name: /modifier le compte personnel/i,
    });
    const nameInput = within(editDialog).getByLabelText(/nom complet/i);
    await user.clear(nameInput);
    await user.type(nameInput, 'Koffi Mensah Junior');
    await user.click(within(editDialog).getByRole('radio', { name: /caisse \/ serveur/i }));
    await user.click(within(editDialog).getByRole('button', { name: /enregistrer/i }));

    expect(await screen.findByText(/compte mis à jour/i)).toBeInTheDocument();
    expect(within(staffList).getByText('Koffi Mensah Junior')).toBeInTheDocument();

    // Deactivate with confirmation modal
    await user.click(
      within(staffList).getByRole('button', {
        name: /désactiver le compte de koffi mensah junior/i,
      }),
    );
    const confirmDialog = screen.getByRole('dialog', { name: /désactiver le compte/i });
    expect(within(confirmDialog).getByText(/koffi mensah junior/i)).toBeInTheDocument();
    await user.click(within(confirmDialog).getByRole('button', { name: /^désactiver$/i }));

    expect(await screen.findByText(/compte désactivé/i)).toBeInTheDocument();
    expect(within(staffList).getByText(/^Désactivé$/i)).toBeInTheDocument();

    // Log out and attempt login with deactivated account -> blocked with clear message
    await user.click(screen.getByRole('button', { name: /déconnexion/i }));
    await screen.findByRole('heading', { name: /connexion personnel/i });

    await user.type(screen.getByLabelText(/email/i), 'cuisine@chezawa.bj');
    await user.type(screen.getByLabelText(/mot de passe/i), 'cuisine123');
    await user.click(screen.getByRole('button', { name: /se connecter/i }));

    expect(
      await screen.findByText(/ce compte est désactivé\. contactez le gérant\./i),
    ).toBeInTheDocument();

    // Log back in as Admin, reactivate in 1 click, then verify account can sign in to /salle
    await user.clear(screen.getByLabelText(/email/i));
    await user.clear(screen.getByLabelText(/mot de passe/i));
    await user.type(screen.getByLabelText(/email/i), 'gerant@chezawa.bj');
    await user.type(screen.getByLabelText(/mot de passe/i), 'gerant123');
    await user.click(screen.getByRole('button', { name: /se connecter/i }));

    await screen.findByRole('heading', { name: /espace administration/i });
    await user.click(screen.getAllByRole('link', { name: /^personnel$/i })[0]);

    const reloadedList = await screen.findByRole('list', {
      name: /liste des comptes du personnel/i,
    });
    await user.click(
      within(reloadedList).getByRole('button', {
        name: /réactiver le compte de koffi mensah junior/i,
      }),
    );

    expect(await screen.findByText(/compte réactivé/i)).toBeInTheDocument();

    // Log out and sign in as Koffi (now role=staff -> /salle)
    await user.click(screen.getByRole('button', { name: /déconnexion/i }));
    await screen.findByRole('heading', { name: /connexion personnel/i });
    await user.type(screen.getByLabelText(/email/i), 'cuisine@chezawa.bj');
    await user.type(screen.getByLabelText(/mot de passe/i), 'cuisine123');
    await user.click(screen.getByRole('button', { name: /se connecter/i }));

    expect(
      await screen.findByRole('heading', { name: /espace caisse \/ serveur/i }),
    ).toBeInTheDocument();
  });
});
