import type { StaffRole } from '@/types/domain';

const ROLE_CONFIG: Record<StaffRole, { defaultRoute: string; label: string }> = {
  kitchen: { defaultRoute: '/cuisine', label: 'Cuisine' },
  staff: { defaultRoute: '/salle', label: 'Caisse / Serveur' },
  admin: { defaultRoute: '/admin', label: 'Gérant' },
};

export function getDefaultRouteForRole(role: StaffRole): string {
  return ROLE_CONFIG[role].defaultRoute;
}

export function getRoleLabel(role: StaffRole): string {
  return ROLE_CONFIG[role].label;
}

export function isRoleAllowed(
  userRole: StaffRole,
  allowedRoles: readonly StaffRole[],
): boolean {
  return allowedRoles.includes(userRole);
}
