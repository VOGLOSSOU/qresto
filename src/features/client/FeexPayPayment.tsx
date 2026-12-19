import { readSession, rememberSession, forgetPayment } from './paymentStorage';
import { useCallback, useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { Badge, Button, Input } from '@/components/ui';
import { appConfig } from '@/config/env';
import { services } from '@/services';
import { ApiError } from '@/services/api/client';
import type { MobileMoneyOperator, Payment, Receipt } from '@/types/domain';
import { formatFcfa } from '@/utils/format';
import { isValidBeninPhone, normalizeBeninPhone } from '@/utils/validation';
import {
  getMobileMoneyOperatorLabel,
  MOBILE_MONEY_OPERATORS,
} from './billCalculations';

export interface FeexPayPaymentProps {
  slug: string;
  tableNumber: number;
  sessionId?: string;
  totalFcfa: number;
  tipFcfa: number;
  disabled?: boolean;
  useMocks?: boolean;
  onSuccess: (result: { payment: Payment; receipt: Receipt }) => void;
  // Demande au parent de revérifier l'état réel de la table (relecture
  // normale, pas une nouvelle tentative de paiement) — utilisé depuis l'état
  // « vérification en cours » pour ne jamais dépendre uniquement d'un
  // événement temps réel qui pourrait avoir été manqué.
  onCheckStatus?: () => void;
}

type PaymentStep = 'form' | 'pending' | 'verifying' | 'failed' | 'expired';

// Un résultat incertain (timeout réseau, confirmation encore en attente, ou
// une autre tentative déjà en cours côté backend) ne doit jamais s'afficher
// comme un échec : l'argent a peut-être bougé, et "Réessayer" se heurterait
// de toute façon à la protection backend contre une double tentative.
const AMBIGUOUS_ERROR_CODES = new Set([
  'PAYMENT_PENDING_CONFIRMATION',
  'PAYMENT_ATTEMPT_IN_PROGRESS',
  'REQUEST_TIMEOUT',
  'NETWORK_ERROR',
  'FEEXPAY_ERROR',
  'INTERNAL_SERVER_ERROR',
]);

function isAmbiguousOutcome(error: unknown): boolean {
  return error instanceof ApiError && (AMBIGUOUS_ERROR_CODES.has(error.code) || error.status === 0 || error.status >= 500);
}

const INVALID_PHONE_ERROR =
  'Veuillez saisir un numéro béninois valide de 10 chiffres après +229 (ex. +229 01 97 12 34 56).';

export function FeexPayPayment({
  slug,
  tableNumber,
  sessionId,
  totalFcfa,
  tipFcfa,
  disabled = false,
  useMocks = appConfig.useMocks,
  onSuccess,
  onCheckStatus,
}: FeexPayPaymentProps) {
  const headingId = useId();
  const radioGroupName = useId();
  const phoneInputRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState<PaymentStep>('form');
  const [operator, setOperator] = useState<MobileMoneyOperator>('mtn_momo');
  const [phoneInput, setPhoneInput] = useState('');
  const [normalizedPhone, setNormalizedPhone] = useState('');
  const [phoneError, setPhoneError] = useState<string | undefined>(undefined);
  const [isConfirming, setIsConfirming] = useState(false);
  const [isChecking, setIsChecking] = useState(false);
  const checkingRef = useRef(false);
  const generation = useRef(0);
  const [serviceError, setServiceError] = useState<string | undefined>(undefined);

  useEffect(() => {
    generation.current += 1;
    setStep(!useMocks && readSession('payment', slug, tableNumber) ? 'verifying' : 'form');
    return () => { generation.current += 1; };
  }, [slug, tableNumber, useMocks]);

  const checkPayment = useCallback(async () => {
    const target = readSession('payment', slug, tableNumber) ?? sessionId;
    if (useMocks || !target) { onCheckStatus?.(); return; }
    if (checkingRef.current) return;
    const requestGeneration = generation.current;
    checkingRef.current = true;
    setIsChecking(true);
    try {
      const result = await services.payment.getSessionPaymentStatus(slug, target);
      if (requestGeneration !== generation.current) return;
      if (result.status === 'SUCCESS' && result.payment && result.receipt) {
        forgetPayment(slug, tableNumber);
        onSuccess({ payment: result.payment, receipt: result.receipt });
      } else if (result.status === 'FAILED' || result.status === 'NONE') {
        forgetPayment(slug, tableNumber);
        setServiceError(result.status === 'FAILED' ? 'Le paiement a été refusé. Vous pouvez réessayer.' : undefined);
        setStep(result.status === 'FAILED' ? 'failed' : 'form');
      } else {
        setStep('verifying');
        setServiceError(result.status === 'REVIEW' ? 'Ce paiement nécessite une vérification par le personnel. Ne lancez pas un autre règlement.' : undefined);
      }
    } catch (error) {
      if (requestGeneration === generation.current) {
        setStep('verifying');
        setServiceError(error instanceof Error ? error.message : 'Vérification indisponible. Réessayez la vérification.');
      }
    } finally {
      checkingRef.current = false;
      if (requestGeneration === generation.current) setIsChecking(false);
    }
  }, [slug, tableNumber, sessionId, useMocks, onCheckStatus, onSuccess]);

  useEffect(() => {
    if (step !== 'verifying' || useMocks) return;
    const timer = window.setTimeout(() => { void checkPayment(); }, 5000);
    return () => window.clearTimeout(timer);
  }, [step, useMocks, checkPayment, isChecking]);

  const handlePhoneChange = (value: string) => {
    setPhoneInput(value);
    if (phoneError && isValidBeninPhone(value)) {
      setPhoneError(undefined);
    }
  };

  const handlePhoneBlur = () => {
    if (!phoneInput.trim()) return;
    if (!isValidBeninPhone(phoneInput)) {
      setPhoneError(INVALID_PHONE_ERROR);
    } else {
      setPhoneError(undefined);
    }
  };

  const executePayment = async (phoneToCharge: string) => {
    if (isConfirming) return;
    setIsConfirming(true);
    setServiceError(undefined);

    const requestGeneration = generation.current;
    try {
      if (!useMocks && sessionId) rememberSession('payment', slug, tableNumber, sessionId);
      const result = await services.payment.payWithFeexPay(slug, tableNumber, {
        sessionId,
        operator,
        phoneNumber: phoneToCharge,
        tipFcfa,
      });
      if (requestGeneration !== generation.current) return;
      forgetPayment(slug, tableNumber);
      onSuccess(result);
    } catch (err) {
      if (requestGeneration !== generation.current) return;
      if (!isAmbiguousOutcome(err)) forgetPayment(slug, tableNumber);
      setServiceError(
        err instanceof Error
          ? err.message
          : 'Une erreur est survenue lors de la validation du paiement Mobile Money.',
      );
      setStep(isAmbiguousOutcome(err) ? 'verifying' : 'failed');
    } finally {
      if (requestGeneration === generation.current) setIsConfirming(false);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (disabled || totalFcfa <= 0) return;

    if (!isValidBeninPhone(phoneInput)) {
      setPhoneError(INVALID_PHONE_ERROR);
      phoneInputRef.current?.focus();
      return;
    }

    const normalized = normalizeBeninPhone(phoneInput);
    setPhoneError(undefined);
    setServiceError(undefined);
    setNormalizedPhone(normalized);
    setStep('pending');

    if (!useMocks) {
      void executePayment(normalized);
    }
  };

  const handleSimulateSuccess = () => {
    void executePayment(normalizedPhone);
  };

  const handleRetry = () => {
    setServiceError(undefined);
    setStep('form');
  };

  const operatorLabel = getMobileMoneyOperatorLabel(operator);

  return (
    <section
      aria-labelledby={headingId}
      className="rounded-lg border border-divider bg-surface p-lg shadow-sm"
    >
      <div className="mb-md flex items-center justify-between gap-sm">
        <div>
          <h3 id={headingId} className="text-title-large font-semibold text-text-primary">
            Payer par Mobile Money
          </h3>
          <p className="text-body-small text-text-secondary">
            Paiement sécurisé par Mobile Money
          </p>
        </div>
        <Badge variant="primary">Mobile Money</Badge>
      </div>

      {step === 'form' && (
        <form onSubmit={handleSubmit} noValidate className="space-y-lg">
          <fieldset className="space-y-sm" disabled={disabled}>
            <legend className="text-label-large text-text-primary">
              Opérateur Mobile Money
            </legend>
            <div className="grid grid-cols-1 gap-sm sm:grid-cols-3">
              {MOBILE_MONEY_OPERATORS.map((item) => {
                const isSelected = operator === item.id;
                const optionId = `${radioGroupName}-${item.id}`;
                return (
                  <label
                    key={item.id}
                    htmlFor={optionId}
                    className={[
                      'flex min-h-[48px] cursor-pointer items-center gap-sm rounded-lg border px-md py-sm transition-colors',
                      'focus-within:ring-2 focus-within:ring-primary focus-within:ring-offset-2',
                      isSelected
                        ? 'border-primary bg-primary-surface text-primary'
                        : 'border-border bg-surface text-text-primary hover:bg-surface-grey',
                      disabled ? 'cursor-not-allowed opacity-60' : '',
                    ].join(' ')}
                  >
                    <input
                      id={optionId}
                      type="radio"
                      name={radioGroupName}
                      value={item.id}
                      checked={isSelected}
                      onChange={() => setOperator(item.id)}
                      className="h-4 w-4 accent-primary"
                    />
                    <span className="min-w-0">
                      <span className="block text-label-large font-semibold">
                        {item.label}
                      </span>
                      <span className="block text-body-small text-text-secondary">
                        {item.helper}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <Input
            ref={phoneInputRef}
            name="feexpayPhone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            enterKeyHint="done"
            autoCorrect="off"
            spellCheck={false}
            required
            disabled={disabled}
            label="Numéro Mobile Money (+229)"
            placeholder="+229 01 97 12 34 56"
            helperText="10 chiffres après l'indicatif +229 (Bénin)."
            value={phoneInput}
            error={phoneError}
            onChange={(event) => handlePhoneChange(event.target.value)}
            onBlur={handlePhoneBlur}
          />

          <Button
            type="submit"
            variant="primary"
            size="lg"
            fullWidth
            disabled={disabled || totalFcfa <= 0}
          >
            Payer {formatFcfa(totalFcfa)} par Mobile Money
          </Button>
        </form>
      )}

      {step === 'pending' && (
        <div role="status" aria-live="polite" className="space-y-lg py-sm">
          <div className="flex flex-col items-center space-y-md text-center">
            <div
              className="flex h-14 w-14 items-center justify-center rounded-full bg-primary-surface text-primary"
              aria-hidden="true"
            >
              <svg className="h-7 w-7 motion-safe:animate-spin" viewBox="0 0 24 24" fill="none">
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="3"
                />
                <path
                  className="opacity-90"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8v3a5 5 0 00-5 5H4z"
                />
              </svg>
            </div>
            <div className="space-y-xs">
              <h4 className="text-title-large font-semibold text-text-primary">
                En attente de confirmation sur votre téléphone
              </h4>
              <p className="text-body-medium text-text-secondary">
                Validez la demande Mobile Money de{' '}
                <strong className="font-semibold text-accent">
                  {formatFcfa(totalFcfa)}
                </strong>{' '}
                envoyée sur <strong className="font-semibold text-text-primary">{normalizedPhone}</strong>{' '}
                ({operatorLabel}).
              </p>
            </div>
          </div>

          <div className="flex justify-center">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={isConfirming}
              onClick={handleRetry}
            >
              Modifier le numéro ou l&apos;opérateur
            </Button>
          </div>

          {useMocks && (
            <div className="rounded-lg border border-dashed border-border bg-surface-grey/60 p-md">
              <p className="mb-sm text-body-small font-medium text-text-secondary">
                Simulation Mobile Money (mode démo)
              </p>
              <div className="flex flex-wrap gap-sm">
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  isLoading={isConfirming}
                  onClick={() => void handleSimulateSuccess()}
                >
                  Simuler succès
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isConfirming}
                  onClick={() => setStep('failed')}
                >
                  Simuler échec
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isConfirming}
                  onClick={() => setStep('expired')}
                >
                  Simuler expiration
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {step === 'verifying' && (
        <div role="status" aria-live="polite" className="space-y-lg py-sm">
          <div className="flex flex-col items-center space-y-md text-center">
            <div
              className="flex h-14 w-14 items-center justify-center rounded-full bg-primary-surface text-primary"
              aria-hidden="true"
            >
              <svg className="h-7 w-7 motion-safe:animate-spin" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
                <path className="opacity-90" fill="currentColor" d="M4 12a8 8 0 018-8v3a5 5 0 00-5 5H4z" />
              </svg>
            </div>
            <div className="space-y-xs">
              <h4 className="text-title-large font-semibold text-text-primary">
                Vérification du paiement en cours
              </h4>
              <p className="text-body-medium text-text-secondary">
                Nous n&apos;avons pas encore de confirmation définitive, mais votre paiement est
                peut-être déjà en cours de traitement. Ne réessayez pas tout de suite : si
                l&apos;argent a été débité, une nouvelle tentative serait refusée. Le reçu
                apparaîtra automatiquement dès la confirmation, même si vous rechargez la page.
              </p>
            </div>
          </div>

          {serviceError && <p className="text-body-small text-text-secondary">{serviceError}</p>}
          {(onCheckStatus || sessionId) && (
            <div className="flex justify-center">
              <Button type="button" variant="primary" size="md" isLoading={isChecking} onClick={() => void checkPayment()}>
                Vérifier maintenant
              </Button>
            </div>
          )}
        </div>
      )}

      {(step === 'failed' || step === 'expired') && (
        <div role="alert" className="space-y-lg">
          <div className="rounded-lg border border-error/30 bg-error/10 p-md">
            <h4 className="text-title-medium font-semibold text-error">
              {step === 'expired' ? 'Demande de paiement expirée' : 'Paiement non abouti'}
            </h4>
            <p className="mt-xs text-body-medium text-text-primary">
              {serviceError ??
                (step === 'expired'
                  ? 'Le délai de confirmation sur votre téléphone a expiré. Aucun montant n’a été débité.'
                  : 'Le paiement Mobile Money a échoué ou a été refusé. Vérifiez votre solde et réessayez.')}
            </p>
          </div>
          <Button type="button" variant="primary" size="lg" fullWidth onClick={handleRetry}>
            Réessayer
          </Button>
        </div>
      )}
    </section>
  );
}
