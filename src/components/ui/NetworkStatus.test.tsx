import { useState } from 'react';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  Button,
  NetworkStatusProvider,
  useNetworkStatus,
  useRegisterRetry,
} from './index';

function setNavigatorOnline(online: boolean) {
  Object.defineProperty(window.navigator, 'onLine', {
    configurable: true,
    value: online,
  });
}

function NetworkHarness({
  onPageReload,
  onActionRetry,
}: {
  onPageReload?: () => Promise<void> | void;
  onActionRetry?: () => Promise<void> | void;
}) {
  const { reportServiceError, clearServiceError } = useNetworkStatus();
  const [attempts, setAttempts] = useState(0);

  useRegisterRetry(async () => {
    setAttempts((count) => count + 1);
    await onPageReload?.();
  });

  return (
    <div>
      <span data-testid="reload-count">{attempts}</span>
      <Button
        onClick={() =>
          reportServiceError(
            'Impossible de joindre le service des commandes.',
            async () => {
              await onActionRetry?.();
            },
          )
        }
      >
        Déclencher erreur
      </Button>
      <Button onClick={clearServiceError}>Effacer erreur</Button>
    </div>
  );
}

describe('NetworkStatusProvider & non-blocking top banner', () => {
  afterEach(() => {
    setNavigatorOnline(true);
  });

  it('displays a non-blocking offline banner when connection drops and retries the registered reload handler', async () => {
    const user = userEvent.setup();
    const reloadSpy = vi.fn().mockResolvedValue(undefined);

    render(
      <NetworkStatusProvider>
        <NetworkHarness onPageReload={reloadSpy} />
      </NetworkStatusProvider>,
    );

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    act(() => {
      setNavigatorOnline(false);
      window.dispatchEvent(new Event('offline'));
    });

    const banner = screen.getByRole('alert');
    expect(banner).toHaveTextContent(/connexion interrompue/i);

    const retryButton = screen.getByRole('button', { name: /réessayer/i });
    await user.click(retryButton);

    await waitFor(() => {
      expect(reloadSpy).toHaveBeenCalledTimes(1);
    });
    expect(screen.getByTestId('reload-count')).toHaveTextContent('1');

    // Coming back online clears the banner and refreshes automatically
    act(() => {
      setNavigatorOnline(true);
      window.dispatchEvent(new Event('online'));
    });

    await waitFor(() => {
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });
    expect(reloadSpy).toHaveBeenCalledTimes(2);
  });

  it('displays a service error banner with Réessayer button that relaunches the failed action and clears on success', async () => {
    const user = userEvent.setup();
    const retrySpy = vi.fn().mockResolvedValue(undefined);

    render(
      <NetworkStatusProvider>
        <NetworkHarness onActionRetry={retrySpy} />
      </NetworkStatusProvider>,
    );

    await user.click(screen.getByRole('button', { name: /déclencher erreur/i }));

    const banner = screen.getByRole('alert');
    expect(banner).toHaveTextContent(/impossible de joindre le service des commandes/i);

    await user.click(screen.getByRole('button', { name: /réessayer/i }));

    await waitFor(() => {
      expect(retrySpy).toHaveBeenCalledTimes(1);
    });
    await waitFor(() => {
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });
  });

  it('allows dismissing a non-offline service error banner via its accessible close button', async () => {
    const user = userEvent.setup();

    render(
      <NetworkStatusProvider>
        <NetworkHarness />
      </NetworkStatusProvider>,
    );

    await user.click(screen.getByRole('button', { name: /déclencher erreur/i }));
    expect(screen.getByRole('alert')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /fermer l'alerte/i }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
