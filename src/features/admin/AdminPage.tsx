import { StaffShell } from '@/components/layout/StaffShell';
import { Badge, EmptyState } from '@/components/ui';

const ADMIN_SECTIONS = [
  'Menu & Catégories',
  'Tables & QR codes',
  'Personnel',
  'Encaissements du jour',
];

export function AdminPage() {
  const sidebar = (
    <div className="rounded-lg border border-border bg-surface p-lg shadow-sm">
      <p className="mb-md text-label-small uppercase tracking-wider text-text-secondary">
        Gestion du restaurant
      </p>
      <ul className="space-y-xs">
        {ADMIN_SECTIONS.map((section, index) => (
          <li
            key={section}
            className={[
              'flex items-center justify-between rounded-lg px-md py-sm text-body-medium font-medium',
              index === 0
                ? 'bg-primary-surface text-primary'
                : 'text-text-secondary',
            ].join(' ')}
          >
            <span>{section}</span>
            {index === 0 && <Badge variant="primary">Actif</Badge>}
          </li>
        ))}
      </ul>
    </div>
  );

  return (
    <StaffShell title="Espace Administration" sidebar={sidebar}>
      <EmptyState
        title="Tableau de bord Gérant"
        description="Gérez votre carte, vos tables et QR codes, votre équipe et vos encaissements du jour."
      />
    </StaffShell>
  );
}
