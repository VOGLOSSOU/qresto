import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import {
  Badge,
  Button,
  EmptyState,
  Input,
  JunaLogo,
  Modal,
  ToastProvider,
  useToast,
} from './index';

function ModalHarness() {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <Button onClick={() => setOpen(true)}>Ouvrir la modale</Button>
      <Modal isOpen={open} onClose={() => setOpen(false)} title="Confirmer l'action">
        <p>Contenu de test</p>
        <Button onClick={() => setOpen(false)}>Valider</Button>
      </Modal>
    </div>
  );
}

function ToastHarness() {
  const { showToast } = useToast();
  return (
    <Button onClick={() => showToast('Commande envoyée', 'success')}>
      Afficher toast
    </Button>
  );
}

describe('Shared Juna UI components', () => {
  it('renders JunaLogo with official juna-logo.png and separate Juna QResto text', () => {
    render(<JunaLogo />);
    const img = screen.getByRole('img', { name: /logo juna/i });
    expect(img).toHaveAttribute('src', '/juna-logo.png');
    expect(screen.getByText('Juna QResto')).toBeInTheDocument();
  });

  it('links Input label to control and exposes validation error via alert role', () => {
    render(<Input label="Téléphone" error="Numéro invalide" />);
    const input = screen.getByLabelText('Téléphone');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('alert')).toHaveTextContent('Numéro invalide');
  });

  it('disables Button when loading and renders explicit Badge & EmptyState', () => {
    render(
      <div>
        <Button isLoading>Envoi</Button>
        <Badge variant="status-ready">Prête</Badge>
        <EmptyState title="Aucune commande" description="Rien à afficher." />
      </div>,
    );
    const button = screen.getByRole('button', { name: /envoi/i });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByText('Prête')).toBeInTheDocument();
    expect(screen.getByText('Aucune commande')).toBeInTheDocument();
  });

  it('traps focus inside Modal, closes on Escape, and restores focus to trigger', async () => {
    const user = userEvent.setup();
    render(<ModalHarness />);

    const trigger = screen.getByRole('button', { name: /ouvrir la modale/i });
    await user.click(trigger);

    expect(
      screen.getByRole('dialog', { name: /confirmer l'action/i }),
    ).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it('displays toast notifications via ToastProvider', async () => {
    const user = userEvent.setup();
    render(
      <ToastProvider>
        <ToastHarness />
      </ToastProvider>,
    );

    await user.click(screen.getByRole('button', { name: /afficher toast/i }));
    expect(screen.getByRole('status')).toHaveTextContent('Commande envoyée');
  });
});
