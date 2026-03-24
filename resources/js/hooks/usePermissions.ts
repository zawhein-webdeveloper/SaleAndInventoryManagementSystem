import { useAuth } from './useAuth';

export function usePermissions() {
    const { user, isLoading } = useAuth();

    const hasPermission = (permission: string): boolean => {
        if (isLoading || !user || !user.permissions) {
            return false;
        }
        return user.permissions.includes(permission);
    };

    const hasAnyPermission = (permissions: string[]): boolean => {
        if (isLoading || !user || !user.permissions || permissions.length === 0) {
            return false;
        }
        return permissions.some((permission) => user.permissions?.includes(permission));
    };

    const hasAllPermissions = (permissions: string[]): boolean => {
        if (isLoading || !user || !user.permissions || permissions.length === 0) {
            return false;
        }
        return permissions.every((permission) => user.permissions?.includes(permission));
    };

    const hasRole = (role: string): boolean => {
        if (isLoading || !user || !user.roles) {
            return false;
        }
        return user.roles.includes(role);
    };

    const hasAnyRole = (roles: string[]): boolean => {
        if (isLoading || !user || !user.roles || roles.length === 0) {
            return false;
        }
        return roles.some((role) => user.roles?.includes(role));
    };

    return {
        hasPermission,
        hasAnyPermission,
        hasAllPermissions,
        hasRole,
        hasAnyRole,
        userPermissions: user?.permissions || [],
        userRoles: user?.roles || [],
    };
}

