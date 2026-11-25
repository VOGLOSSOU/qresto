import { StaffShell } from '@/components/layout/StaffShell';
import { EmptyState } from '@/components/ui';

export function StaffRoomPage() {
  return (
    <StaffShell title="Espace Caisse / Serveur">
      <EmptyState
        title="Plan des tables en temps réel"
        description="Suivez l'état de chaque table, servez les commandes prêtes et encaissez les additions depuis cet espace."
      />
    </StaffShell>
  );
}
