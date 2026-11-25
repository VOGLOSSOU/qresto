import { Navigate, Outlet } from 'react-router-dom';
import { Skeleton } from '@/components/ui';
import type { StaffRole } from '@/types/domain';
import { useAuth } from './AuthContext';
import { getDefaultRouteForRole, isRoleAllowed } from './roles';

function AuthLoadingScreen() {
  return (
    <div
      className="flex min-h-screen items-center justify-center bg-background p-xl"
      aria-label="Chargement de la session"
    >
      <div className="w-full max-w-md space-y-md rounded-lg border border-border bg-surface p-xl shadow-sm">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-11 w-full rounded-lg" />
      </div>
    </div>
  );
}

export function RootRedirect() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return <AuthLoadingScreen />;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <Navigate to={getDefaultRouteForRole(user.role)} replace />;
}

export function RequireRole({
  allowedRoles,
}: {
  allowedRoles: readonly StaffRole[];
}) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return <AuthLoadingScreen />;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!isRoleAllowed(user.role, allowedRoles)) {
    return <Navigate to={getDefaultRouteForRole(user.role)} replace />;
  }

  return <Outlet />;
}
