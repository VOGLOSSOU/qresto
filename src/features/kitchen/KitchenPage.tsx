import { StaffShell } from '@/components/layout/StaffShell';
import { EmptyState } from '@/components/ui';

export function KitchenPage() {
  return (
    <StaffShell title="Espace Cuisine">
      <EmptyState
        title="File des commandes en temps réel"
        description="Les nouvelles tournées envoyées par les clients apparaîtront ici dès le début du service."
      />
    </StaffShell>
  );
}
