import { Spinner } from '@/components/ui/spinner';
import { useAuth } from '@/hooks/useAuth';
import { router } from '@inertiajs/react';
import { useEffect } from 'react';

interface ProtectedRouteProps {
    children: React.ReactNode;
    requiredPermissions?: string[];
}

export function ProtectedRoute({
    children,
    requiredPermissions = [],
}: ProtectedRouteProps) {
    const { isAuthenticated, user, isLoading } = useAuth();
    useEffect(() => {
        if (!isLoading && (!isAuthenticated || !user)) {
            router.visit('/login');
        }
    }, [isLoading, isAuthenticated, user]);
    useEffect(() => {
        if (
            !isLoading &&
            isAuthenticated &&
            user &&
            requiredPermissions.length > 0
        ) {
            const hasPermission = requiredPermissions.some((permission) =>
                user.permissions?.includes(permission),
            );

            if (!hasPermission) {
                router.visit('/unauthorized');
            }
        }
    }, [isLoading, isAuthenticated, user, requiredPermissions]);
    if (isLoading) {
        return (
            <div className="flex min-h-screen items-center justify-center">
                <Spinner className="size-8" />
            </div>
        );
    }

    if (!isAuthenticated || !user) {
        return (
            <div className="flex min-h-screen items-center justify-center">
                <Spinner className="size-8" />
            </div>
        );
    }

    if (requiredPermissions.length > 0) {
        const hasPermission = requiredPermissions.some((permission) =>
            user.permissions?.includes(permission),
        );

        if (!hasPermission) {
            return (
                <div className="flex min-h-screen items-center justify-center">
                    <Spinner className="size-8" />
                </div>
            );
        }
    }

    return <>{children}</>;
}

interface PublicRouteProps {
    children: React.ReactNode;
}

export function PublicRoute({ children }: PublicRouteProps) {
    const { isAuthenticated, isLoading } = useAuth();
    useEffect(() => {
        if (!isLoading && isAuthenticated) {
            router.visit('/');
        }
    }, [isLoading, isAuthenticated]);
    if (isLoading) {
        return (
            <div className="flex min-h-screen items-center justify-center">
                <Spinner className="size-8" />
            </div>
        );
    }
    if (isAuthenticated) {
        return (
            <div className="flex min-h-screen items-center justify-center">
                <Spinner className="size-8" />
            </div>
        );
    }
    return <>{children}</>;
}
