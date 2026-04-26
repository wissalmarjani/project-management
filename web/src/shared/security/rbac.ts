import { Permission, Role } from '@/shared/types/rbac';
const rolePermissions: Record<Role, Permission[]> = {
  [Role.Admin]: ['dashboard:view','projects:view','projects:create','tasks:view','tasks:update'],
  [Role.Manager]: ['dashboard:view','projects:view','projects:create','tasks:view','tasks:update'],
  [Role.ChefProjet]: ['dashboard:view','projects:view','projects:create','tasks:view','tasks:update'],
  [Role.Collaborateur]: ['dashboard:view','projects:view','tasks:view','tasks:update'],
  [Role.Externe]: ['dashboard:view','projects:view','tasks:view'],
};
export const hasPermission = (role: Role | null, permission: Permission) => !!role && rolePermissions[role].includes(permission);
