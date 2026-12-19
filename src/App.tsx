import type { ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useParams } from 'react-router-dom';
import { NetworkStatusProvider, ToastProvider } from '@/components/ui';
import { appConfig } from '@/config/env';
import { AdminPage } from '@/features/admin/AdminPage';
import { AuthProvider } from '@/features/auth/AuthContext';
import { LoginPage } from '@/features/auth/LoginPage';
import { RegisterPage } from '@/features/auth/RegisterPage';
import { RequireRole, RootRedirect } from '@/features/auth/RouteGuards';
import { ClientMenuPage } from '@/features/client/ClientMenuPage';
import { KitchenPage } from '@/features/kitchen/KitchenPage';
import { LandingPage } from '@/features/marketing/LandingPage';
import { StaffRoomPage } from '@/features/staff/StaffRoomPage';

function TableAliasRedirect() {
  const { tableNumber } = useParams();
  return (
    <Navigate
      to={`/r/${appConfig.defaultRestaurantSlug}/t/${tableNumber ?? '1'}`}
      replace
    />
  );
}

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <ToastProvider>
      <NetworkStatusProvider>
        <AuthProvider>{children}</AuthProvider>
      </NetworkStatusProvider>
    </ToastProvider>
  );
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/inscription" element={<RegisterPage />} />

      {/* Espace Client public */}
      <Route path="/table/:tableNumber" element={<TableAliasRedirect />} />
      <Route path="/r/:slug/t/:tableNumber" element={<ClientMenuPage />} />

      {/* Espace Cuisine (kitchen, admin) */}
      <Route element={<RequireRole allowedRoles={['kitchen', 'admin']} />}>
        <Route path="/cuisine" element={<KitchenPage />} />
      </Route>

      {/* Espace Caisse / Serveur (staff, admin) */}
      <Route element={<RequireRole allowedRoles={['staff', 'admin']} />}>
        <Route path="/salle" element={<StaffRoomPage />} />
      </Route>

      {/* Espace Administration (admin) */}
      <Route element={<RequireRole allowedRoles={['admin']} />}>
        <Route path="/admin/*" element={<AdminPage />} />
      </Route>

      <Route path="*" element={<RootRedirect />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppProviders>
        <AppRoutes />
      </AppProviders>
    </BrowserRouter>
  );
}
