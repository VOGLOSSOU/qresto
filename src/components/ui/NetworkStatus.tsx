import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Button } from './Button';

export type RetryHandler = () => void | Promise<void>;

export interface ServiceErrorState {
  id: number;
  message: string;
  onRetry?: RetryHandler;
}

export interface NetworkStatusContextValue {
  isOffline: boolean;
  serviceError: Pick<ServiceErrorState, 'message'> | null;
  reportServiceError: (message: string, onRetry?: RetryHandler) => void;
  clearServiceError: () => void;
  registerRetry: (handler: RetryHandler) => () => void;
}

const DEFAULT_CONTEXT: NetworkStatusContextValue = {
  isOffline: false,
  serviceError: null,
  reportServiceError: () => undefined,
  clearServiceError: () => undefined,
  registerRetry: () => () => undefined,
};

const NetworkStatusContext = createContext<NetworkStatusContextValue>(DEFAULT_CONTEXT);

function readIsOffline(): boolean {
  if (typeof navigator === 'undefined') return false;
  return navigator.onLine === false;
}

export function NetworkStatusProvider({ children }: { children: ReactNode }) {
  const [isOffline, setIsOffline] = useState<boolean>(readIsOffline);
  const [serviceError, setServiceError] = useState<ServiceErrorState | null>(null);
  const [isRetrying, setIsRetrying] = useState(false);

  const errorSeqRef = useRef(0);
  const activeErrorIdRef = useRef<number | null>(null);
  const retryStackRef = useRef<RetryHandler[]>([]);
  const serviceErrorRef = useRef<ServiceErrorState | null>(null);

  useEffect(() => {
    serviceErrorRef.current = serviceError;
  }, [serviceError]);

  const clearServiceError = useCallback(() => {
    activeErrorIdRef.current = null;
    setServiceError(null);
  }, []);

  const reportServiceError = useCallback((message: string, onRetry?: RetryHandler) => {
    const id = ++errorSeqRef.current;
    activeErrorIdRef.current = id;
    setServiceError({ id, message, onRetry });
  }, []);

  const registerRetry = useCallback((handler: RetryHandler) => {
    retryStackRef.current = [...retryStackRef.current, handler];
    return () => {
      retryStackRef.current = retryStackRef.current.filter((item) => item !== handler);
    };
  }, []);

  const getActiveRetryHandler = useCallback((): RetryHandler | undefined => {
    if (serviceErrorRef.current?.onRetry) {
      return serviceErrorRef.current.onRetry;
    }
    const stack = retryStackRef.current;
    return stack.length > 0 ? stack[stack.length - 1] : undefined;
  }, []);

  const runRetry = useCallback(async () => {
    const currentlyOffline = readIsOffline();
    setIsOffline(currentlyOffline);

    const handler = getActiveRetryHandler();
    if (!handler) {
      if (!currentlyOffline) {
        clearServiceError();
      }
      return;
    }

    const errorIdBeforeRetry = activeErrorIdRef.current;
    setIsRetrying(true);
    try {
      await handler();
      if (activeErrorIdRef.current === errorIdBeforeRetry) {
        clearServiceError();
      }
    } catch (err) {
      if (activeErrorIdRef.current === errorIdBeforeRetry) {
        const nextMessage =
          err instanceof Error && err.message.trim().length > 0
            ? err.message
            : serviceErrorRef.current?.message ??
              'La connexion au service a échoué. Veuillez réessayer.';
        reportServiceError(nextMessage, handler);
      }
    } finally {
      setIsRetrying(false);
    }
  }, [clearServiceError, getActiveRetryHandler, reportServiceError]);

  useEffect(() => {
    const handleOffline = () => {
      setIsOffline(true);
    };

    const handleOnline = () => {
      setIsOffline(false);
      const handler = getActiveRetryHandler();
      if (handler) {
        void runRetry();
      } else {
        clearServiceError();
      }
    };

    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);
    return () => {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
    };
  }, [clearServiceError, getActiveRetryHandler, runRetry]);

  const contextValue = useMemo<NetworkStatusContextValue>(
    () => ({
      isOffline,
      serviceError: serviceError ? { message: serviceError.message } : null,
      reportServiceError,
      clearServiceError,
      registerRetry,
    }),
    [clearServiceError, isOffline, registerRetry, reportServiceError, serviceError],
  );

  const showBanner = isOffline || serviceError !== null;
  const bannerMessage = isOffline
    ? 'Connexion interrompue. Vérifiez votre réseau puis réessayez.'
    : serviceError?.message ?? '';

  return (
    <NetworkStatusContext.Provider value={contextValue}>
      {showBanner && (
        <div
          role="alert"
          aria-live="assertive"
          data-testid="network-status-banner"
          className={[
            'no-print sticky top-0 z-50 border-b px-lg py-sm shadow-sm',
            isOffline
              ? 'border-[#E65100]/30 bg-[#FFF3E0] text-text-primary'
              : 'border-error/30 bg-[#FDECEA] text-text-primary',
          ].join(' ')}
        >
          <div className="mx-auto flex max-w-content flex-wrap items-center justify-between gap-sm">
            <div className="flex min-w-0 flex-1 items-center gap-sm">
              <svg
                className={[
                  'h-5 w-5 shrink-0',
                  isOffline ? 'text-accent-accessible' : 'text-error',
                ].join(' ')}
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"
                />
              </svg>
              <p className="min-w-0 text-body-medium font-semibold text-text-primary break-words">
                {bannerMessage}
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-xs">
              <Button
                variant="outline"
                size="sm"
                isLoading={isRetrying}
                onClick={() => void runRetry()}
              >
                Réessayer
              </Button>
              {!isOffline && (
                <button
                  type="button"
                  onClick={clearServiceError}
                  aria-label="Fermer l'alerte"
                  className="inline-flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-lg text-text-secondary hover:bg-black/5 hover:text-text-primary sm:h-8 sm:w-8"
                >
                  <svg
                    className="h-4 w-4"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    aria-hidden="true"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
      {children}
    </NetworkStatusContext.Provider>
  );
}

export function useNetworkStatus(): NetworkStatusContextValue {
  return useContext(NetworkStatusContext);
}

/**
 * Registers the active view's reload function so the global network banner
 * can retry cleanly after an offline drop or service failure.
 */
export function useRegisterRetry(handler: RetryHandler): void {
  const { registerRetry } = useNetworkStatus();
  const handlerRef = useRef(handler);

  useEffect(() => {
    handlerRef.current = handler;
  }, [handler]);

  useEffect(() => {
    return registerRetry(() => handlerRef.current());
  }, [registerRetry]);
}
