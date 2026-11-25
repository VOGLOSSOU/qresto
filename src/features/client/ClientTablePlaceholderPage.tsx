import { useParams } from 'react-router-dom';
import { EmptyState, JunaLogo } from '@/components/ui';

export function ClientTablePlaceholderPage() {
  const { slug, tableNumber } = useParams();

  return (
    <div className="min-h-screen bg-background px-lg py-xl">
      <div className="mx-auto max-w-content">
        <header className="mb-xl flex items-center justify-between">
          <JunaLogo size={40} showWordmark subtitle={slug ?? 'Chez Awa'} />
          <span className="rounded-full bg-primary-surface px-md py-xs text-label-large text-primary">
            Table {tableNumber}
          </span>
        </header>
        <EmptyState
          title={`Menu de la table ${tableNumber}`}
          description="L'espace client complet arrive dans le prochain lot."
        />
      </div>
    </div>
  );
}
