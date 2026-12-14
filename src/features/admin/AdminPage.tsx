import { useId, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { StaffShell } from '@/components/layout/StaffShell';
import { Button } from '@/components/ui';
import { AdminDrawer } from './AdminDrawer';
import { AdminMenuSection } from './AdminMenuSection';
import { AdminNavContent } from './AdminNavContent';
import { AdminRevenueSection } from './AdminRevenueSection';
import { AdminStaffSection } from './AdminStaffSection';
import { AdminTablesSection } from './AdminTablesSection';
import { QrBatchPrintView } from './QrBatchPrintView';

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
          <Route path="tables" element={<AdminTablesSection />} />
          <Route path="tables/impression" element={<QrBatchPrintView />} />
          <Route path="personnel" element={<AdminStaffSection />} />
          <Route path="encaissements" element={<AdminRevenueSection />} />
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
