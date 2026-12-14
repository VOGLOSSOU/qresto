import { Badge, Button, JunaLogo } from '@/components/ui';
import type { Receipt, TableStatus } from '@/types/domain';
import { formatDate, formatFcfa, formatTime } from '@/utils/format';
import { getPaymentChannelLabel } from './billCalculations';

export interface ReceiptViewProps {
  receipt: Receipt;
  tableStatus?: TableStatus | null;
  onBackToMenu: () => void;
}

export function ReceiptView({ receipt, tableStatus, onBackToMenu }: ReceiptViewProps) {
  const channelLabel = getPaymentChannelLabel(receipt.channel, receipt.operator);

  return (
    <div className="receipt-print-container mx-auto max-w-xl space-y-lg print:space-y-0">
      {tableStatus === 'free' && (
        <div
          role="status"
          className="no-print rounded-lg border border-divider bg-surface px-lg py-md text-body-small text-text-secondary"
        >
          La table a été libérée par le serveur. Votre reçu reste consultable dans cet onglet.
        </div>
      )}

      <article
        aria-labelledby="receipt-heading"
        className="receipt-printable rounded-lg border border-divider bg-surface p-xl shadow-sm space-y-lg"
      >
        <div className="flex flex-wrap items-start justify-between gap-md border-b border-divider pb-lg">
          <div className="space-y-xs">
            <JunaLogo size={36} showWordmark subtitle={receipt.restaurantName} />
            <h1 id="receipt-heading" className="pt-xs text-headline-medium text-text-primary">
              Reçu numérique
            </h1>
          </div>
          <Badge variant="success">Payée</Badge>
        </div>

        <dl className="grid grid-cols-1 gap-sm text-body-medium sm:grid-cols-2">
          <div>
            <dt className="text-body-small text-text-secondary">Référence</dt>
            <dd className="font-semibold text-text-primary">{receipt.reference}</dd>
          </div>
          <div>
            <dt className="text-body-small text-text-secondary">Table</dt>
            <dd className="font-semibold text-text-primary">Table {receipt.tableNumber}</dd>
          </div>
          <div>
            <dt className="text-body-small text-text-secondary">Canal de paiement</dt>
            <dd className="font-semibold text-text-primary">{channelLabel}</dd>
          </div>
          <div>
            <dt className="text-body-small text-text-secondary">Date et heure</dt>
            <dd className="font-semibold text-text-primary">
              {formatDate(receipt.paidAt)} - {formatTime(receipt.paidAt)}
            </dd>
          </div>
        </dl>

        <section aria-labelledby="receipt-items-heading" className="border-t border-divider pt-lg">
          <h2
            id="receipt-items-heading"
            className="mb-sm text-title-medium font-semibold text-text-primary"
          >
            Détail des articles
          </h2>
          <ul className="divide-y divide-divider">
            {receipt.items.map((item, idx) => (
              <li
                key={`${item.dishId}-${idx}`}
                className="flex items-baseline justify-between gap-md py-sm text-body-medium"
              >
                <div className="min-w-0">
                  <span className="font-medium text-text-primary">
                    {item.quantity} × {item.dishName}
                  </span>
                  <span className="ml-xs text-body-small text-text-secondary">
                    ({formatFcfa(item.unitPriceFcfa)} / u.)
                  </span>
                </div>
                <span className="shrink-0 font-semibold text-text-primary">
                  {formatFcfa(item.unitPriceFcfa * item.quantity)}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <dl className="space-y-sm border-t border-divider pt-lg text-body-medium">
          <div className="flex items-center justify-between">
            <dt className="text-text-secondary">Sous-total</dt>
            <dd className="font-medium text-text-primary">{formatFcfa(receipt.subtotalFcfa)}</dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="text-text-secondary">Pourboire</dt>
            <dd className="font-medium text-text-primary">{formatFcfa(receipt.tipFcfa)}</dd>
          </div>
          <div className="flex items-center justify-between border-t border-divider pt-sm">
            <dt className="text-title-large font-semibold text-text-primary">Montant total</dt>
            <dd className="text-headline-medium font-bold text-accent">
              {formatFcfa(receipt.totalFcfa)}
            </dd>
          </div>
        </dl>

        <p className="border-t border-divider pt-md text-center text-body-small text-text-secondary">
          Merci pour votre visite — {receipt.restaurantName} · Juna QResto
        </p>
      </article>

      <div className="no-print flex flex-col gap-sm sm:flex-row">
        <Button
          type="button"
          variant="primary"
          size="lg"
          fullWidth
          onClick={() => window.print()}
        >
          Imprimer / Enregistrer en PDF
        </Button>
        <Button
          type="button"
          variant="outline"
          size="lg"
          fullWidth
          onClick={onBackToMenu}
        >
          Retour au menu
        </Button>
      </div>
    </div>
  );
}
