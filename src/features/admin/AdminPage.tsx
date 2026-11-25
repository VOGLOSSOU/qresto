import { useId, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { StaffShell } from '@/components/layout/StaffShell';
import { Button, EmptyState } from '@/components/ui';
import { AdminDrawer } from './AdminDrawer';
import { AdminMenuSection } from './AdminMenuSection';
import { AdminNavContent } from './AdminNavContent';

function AdminSectionPlaceholder({
  heading,
  description,
}: {
  heading: string;
  description: string;
}) {
  return (
    <section className="space-y-lg">
      <h2 className="text-headline-medium text-text-primary">{heading}</h2>
      <EmptyState title="Section en préparation" description={description} />
    </section>
  );
}

export function AdminPage() {
  const drawerId = useId();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const sidebar = (
    <div className="rounded-lg border border-border bg-surface p-lg shadow-sm">
      <AdminNavContent />
    </div>
  );

  const drawerToggle = (
    <Button
      variant="outline"
      size="sm"
      className="lg:hidden"
      aria-label="Ouvrir le menu d'administration"
      aria-expanded={isDrawerOpen}
      aria-controls={drawerId}
      onClick={() => setIsDrawerOpen(true)}
    >
      Menu
    </Button>
  );

  return (
    <>
      <StaffShell
        title="Espace Administration"
        sidebar={sidebar}
        hideSidebarOnMobile
        headerActions={drawerToggle}
      >
        <Routes>
          <Route index element={<AdminMenuSection />} />
          <Route
            path="menu"
            element={<Navigate to="/admin" replace />}
          />
          <Route
            path="tables"
            element={
              <AdminSectionPlaceholder
                heading="Tables & QR"
                description="La gestion des tables et l'impression en lot des codes QR seront disponibles ici."
              />
            }
          />
          <Route
            path="personnel"
            element={
              <AdminSectionPlaceholder
                heading="Gestion du personnel"
                description="La gestion des comptes Cuisine et Caisse / Serveur sera disponible ici."
              />
            }
          />
          <Route
            path="encaissements"
            element={
              <AdminSectionPlaceholder
                heading="Encaissements du jour"
                description="Le suivi temps réel des encaissements Mobile Money et Caisse sera disponible ici."
              />
            }
          />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Routes>
      </StaffShell>

      <AdminDrawer
        id={drawerId}
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
      />
    </>
  );
}
