import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppProviders, AppRoutes } from '@/App';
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

describe('Admin layout and Menu CRUD (/admin)', () => {
  beforeEach(() => {
    setMockLatencyMs(0);
    resetMockStorage();
    window.localStorage.clear();
  });

  it('provides sidebar navigation to all 4 Admin sections, mobile drawer toggle, and shortcuts to Cuisine and Salle', async () => {
    const user = userEvent.setup();
    await loginAsAdmin();

    renderApp({ initialRoute: '/admin', resetStorage: false });

    expect(
      await screen.findByRole('heading', { name: /espace administration/i }),
    ).toBeInTheDocument();

    const sidebarNav = screen.getByRole('navigation', { name: /sections administration/i });
    expect(within(sidebarNav).getByRole('link', { name: /^menu$/i })).toBeInTheDocument();
    expect(within(sidebarNav).getByRole('link', { name: /tables & qr/i })).toBeInTheDocument();
    expect(within(sidebarNav).getByRole('link', { name: /personnel/i })).toBeInTheDocument();
    expect(within(sidebarNav).getByRole('link', { name: /encaissements/i })).toBeInTheDocument();

    // Navigate across the 4 admin sections
    await user.click(within(sidebarNav).getByRole('link', { name: /tables & qr/i }));
    expect(await screen.findByRole('heading', { name: /tables & qr/i })).toBeInTheDocument();

    await user.click(within(sidebarNav).getByRole('link', { name: /personnel/i }));
    expect(await screen.findByRole('heading', { name: /gestion du personnel/i })).toBeInTheDocument();

    await user.click(within(sidebarNav).getByRole('link', { name: /encaissements/i }));
    expect(
      await screen.findByRole('heading', { name: /encaissements du jour/i }),
    ).toBeInTheDocument();

    await user.click(within(sidebarNav).getByRole('link', { name: /^menu$/i }));
    expect(await screen.findByRole('heading', { name: /gestion du menu/i })).toBeInTheDocument();

    // Open and close mobile drawer
    const openDrawerBtn = screen.getByRole('button', {
      name: /ouvrir le menu d'administration/i,
    });
    await user.click(openDrawerBtn);
    const drawer = screen.getByRole('dialog', { name: /navigation administration/i });
    expect(drawer).toBeInTheDocument();
    await user.click(within(drawer).getByRole('button', { name: /fermer le menu/i }));

    // Direct shortcuts to /cuisine and /salle exist
    expect(screen.getByRole('link', { name: /^cuisine$/i })).toHaveAttribute('href', '/cuisine');
    expect(screen.getByRole('link', { name: /caisse \/ serveur/i })).toHaveAttribute(
      'href',
      '/salle',
    );
  });

  it('creates, validates, renames, reorders, and guards deletion of menu categories with toast feedback', async () => {
    const user = userEvent.setup();
    await loginAsAdmin();

    renderApp({ initialRoute: '/admin', resetStorage: false });

    const categoriesList = await screen.findByRole('list', { name: /liste des catégories/i });
    const getCategoryOrder = () =>
      within(categoriesList)
        .getAllByRole('listitem')
        .map((item) => item.getAttribute('data-category-name'));

    expect(getCategoryOrder()).toEqual(['Plats', 'Boissons', 'Desserts']);

    // Create category with empty validation error first
    await user.click(screen.getByRole('button', { name: /ajouter une catégorie/i }));
    const createDialog = screen.getByRole('dialog', { name: /nouvelle catégorie/i });
    await user.click(within(createDialog).getByRole('button', { name: /créer la catégorie/i }));
    expect(
      within(createDialog).getByText(/veuillez saisir un nom de catégorie/i),
    ).toBeInTheDocument();

    // Valid creation
    await user.type(within(createDialog).getByLabelText(/nom de la catégorie/i), 'Entrées');
    await user.click(within(createDialog).getByRole('button', { name: /créer la catégorie/i }));

    expect(await screen.findByText(/catégorie « entrées » ajoutée/i)).toBeInTheDocument();
    expect(getCategoryOrder()).toEqual(['Plats', 'Boissons', 'Desserts', 'Entrées']);

    // Rename "Entrées" -> "Entrées chaudes"
    await user.click(
      within(categoriesList).getByRole('button', { name: /renommer entrées/i }),
    );
    const editDialog = screen.getByRole('dialog', { name: /renommer la catégorie/i });
    const nameInput = within(editDialog).getByLabelText(/nom de la catégorie/i);
    await user.clear(nameInput);
    await user.type(nameInput, 'Entrées chaudes');
    await user.click(within(editDialog).getByRole('button', { name: /enregistrer/i }));

    expect(
      await screen.findByText(/catégorie renommée en « entrées chaudes »/i),
    ).toBeInTheDocument();
    expect(getCategoryOrder()).toEqual(['Plats', 'Boissons', 'Desserts', 'Entrées chaudes']);

    // Move "Entrées chaudes" up once -> before "Desserts"
    await user.click(
      within(categoriesList).getByRole('button', { name: /monter entrées chaudes/i }),
    );
    expect(await screen.findByText(/ordre des catégories mis à jour/i)).toBeInTheDocument();
    expect(getCategoryOrder()).toEqual(['Plats', 'Boissons', 'Entrées chaudes', 'Desserts']);

    // Guard when attempting to delete a category that still has dishes ("Plats")
    await user.click(within(categoriesList).getByRole('button', { name: /supprimer plats/i }));
    const blockedDialog = screen.getByRole('dialog', { name: /supprimer la catégorie/i });
    expect(
      within(blockedDialog).getByText(/contient .* plat/i),
    ).toBeInTheDocument();
    expect(
      within(blockedDialog).getByRole('button', { name: /^supprimer$/i }),
    ).toBeDisabled();
    await user.click(within(blockedDialog).getByRole('button', { name: /annuler/i }));

    // Delete empty category "Entrées chaudes" after confirmation
    await user.click(
      within(categoriesList).getByRole('button', { name: /supprimer entrées chaudes/i }),
    );
    const deleteDialog = screen.getByRole('dialog', { name: /supprimer la catégorie/i });
    await user.click(within(deleteDialog).getByRole('button', { name: /^supprimer$/i }));

    expect(
      await screen.findByText(/catégorie « entrées chaudes » supprimée/i),
    ).toBeInTheDocument();
    expect(getCategoryOrder()).toEqual(['Plats', 'Boissons', 'Desserts']);
  });

  it('creates, validates, uploads photo preview (4:3), edits, and deletes a dish with toast notifications', async () => {
    const user = userEvent.setup();
    const uploadSpy = vi.spyOn(services.menu, 'uploadDishImage');
    await loginAsAdmin();

    renderApp({ initialRoute: '/admin', resetStorage: false });

    const dishesList = await screen.findByRole('list', { name: /liste des plats/i });
    expect(within(dishesList).getByText('Riz au gras & Poulet braisé')).toBeInTheDocument();

    // Open Create Dish modal and submit empty form to verify field-level validation
    await user.click(screen.getByRole('button', { name: /ajouter un plat/i }));
    const createDialog = screen.getByRole('dialog', { name: /nouveau plat/i });
    await user.click(within(createDialog).getByRole('button', { name: /créer le plat/i }));

    expect(within(createDialog).getByText(/veuillez saisir le nom du plat/i)).toBeInTheDocument();
    expect(
      within(createDialog).getByText(/veuillez saisir une description courte/i),
    ).toBeInTheDocument();
    expect(
      within(createDialog).getByText(/veuillez saisir un prix positif en fcfa/i),
    ).toBeInTheDocument();
    expect(
      within(createDialog).getByText(/veuillez ajouter une photo du plat/i),
    ).toBeInTheDocument();

    // Fill invalid price first
    await user.type(within(createDialog).getByLabelText(/nom du plat/i), 'Yassa Poulet');
    await user.type(
      within(createDialog).getByLabelText(/description courte/i),
      'Poulet mariné aux oignons caramélisés et citron vert.',
    );
    const priceInput = within(createDialog).getByLabelText(/prix \(fcfa\)/i);
    await user.type(priceInput, '-200');
    await user.click(within(createDialog).getByRole('button', { name: /créer le plat/i }));
    expect(
      within(createDialog).getByText(/veuillez saisir un prix positif en fcfa/i),
    ).toBeInTheDocument();

    // Fix price and upload image via menuService.uploadDishImage
    await user.clear(priceInput);
    await user.type(priceInput, '3800');
    await user.selectOptions(within(createDialog).getByLabelText(/catégorie/i), 'cat-plats');

    const pngBytes = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
    const imageFile = new File([pngBytes], 'yassa.png', { type: 'image/png' });
    const fileInput = within(createDialog).getByLabelText(/photo du plat/i);
    await user.upload(fileInput, imageFile);

    await waitFor(() => {
      expect(uploadSpy).toHaveBeenCalledWith(imageFile);
    });
    const previewImg = await within(createDialog).findByAltText(/aperçu du plat/i);
    expect(previewImg.getAttribute('src')).toMatch(/^data:image\//);

    // Submit valid dish
    await user.click(within(createDialog).getByRole('button', { name: /créer le plat/i }));
    expect(await screen.findByText(/plat « yassa poulet » ajouté/i)).toBeInTheDocument();
    expect(within(dishesList).getByText('Yassa Poulet')).toBeInTheDocument();
    expect(within(dishesList).getByText('3 800 FCFA')).toBeInTheDocument();

    // Edit dish
    await user.click(
      within(dishesList).getByRole('button', { name: /modifier yassa poulet/i }),
    );
    const editDialog = screen.getByRole('dialog', { name: /modifier le plat/i });
    const editName = within(editDialog).getByLabelText(/nom du plat/i);
    const editPrice = within(editDialog).getByLabelText(/prix \(fcfa\)/i);
    await user.clear(editName);
    await user.type(editName, 'Yassa Poulet Royal');
    await user.clear(editPrice);
    await user.type(editPrice, '4100');
    await user.click(within(editDialog).getByRole('button', { name: /enregistrer/i }));

    expect(
      await screen.findByText(/plat « yassa poulet royal » mis à jour/i),
    ).toBeInTheDocument();
    expect(within(dishesList).getByText('Yassa Poulet Royal')).toBeInTheDocument();
    expect(within(dishesList).getByText('4 100 FCFA')).toBeInTheDocument();

    // Delete dish after confirmation
    await user.click(
      within(dishesList).getByRole('button', { name: /supprimer yassa poulet royal/i }),
    );
    const deleteDialog = screen.getByRole('dialog', { name: /supprimer le plat/i });
    await user.click(within(deleteDialog).getByRole('button', { name: /^supprimer$/i }));

    expect(
      await screen.findByText(/plat « yassa poulet royal » supprimé/i),
    ).toBeInTheDocument();
    expect(within(dishesList).queryByText('Yassa Poulet Royal')).not.toBeInTheDocument();

    uploadSpy.mockRestore();
  });

  it('toggles dish availability in one click and propagates Disponible / Épuisé in real time to an open Client menu tab', async () => {
    const user = userEvent.setup();
    await loginAsAdmin();

    // Mount Admin view and Client view simultaneously (simulating two open tabs)
    const adminView = render(
      <MemoryRouter initialEntries={['/admin']}>
        <AppProviders>
          <AppRoutes />
        </AppProviders>
      </MemoryRouter>,
    );

    const clientView = render(
      <MemoryRouter initialEntries={['/r/chez-awa/t/4']}>
        <AppProviders>
          <AppRoutes />
        </AppProviders>
      </MemoryRouter>,
    );

    const dishName = 'Riz au gras & Poulet braisé';
    const clientAddButton = await within(clientView.container).findByRole('button', {
      name: `Ajouter ${dishName}`,
    });
    expect(clientAddButton).toBeEnabled();

    const availabilitySwitch = await within(adminView.container).findByRole('switch', {
      name: new RegExp(`disponibilité de ${dishName}`, 'i'),
    });
    expect(availabilitySwitch).toBeChecked();

    // Toggle to Épuisé in Admin
    await user.click(availabilitySwitch);

    expect(
      await within(adminView.container).findByText(
        new RegExp(`« ${dishName} » marqué épuisé`, 'i'),
      ),
    ).toBeInTheDocument();
    expect(availabilitySwitch).not.toBeChecked();

    // Client tab reflects Épuisé in real time without reload
    await waitFor(() => {
      expect(
        within(clientView.container).getByRole('button', { name: `Ajouter ${dishName}` }),
      ).toBeDisabled();
    });

    // Toggle back to Disponible in Admin
    await user.click(availabilitySwitch);

    expect(
      await within(adminView.container).findByText(
        new RegExp(`« ${dishName} » marqué disponible`, 'i'),
      ),
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(
        within(clientView.container).getByRole('button', { name: `Ajouter ${dishName}` }),
      ).toBeEnabled();
    });

    adminView.unmount();
    clientView.unmount();
  });
});
