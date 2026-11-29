import { Navigate, Outlet } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { ROUTES } from '@/lib/routes';
import { PERMISSION, useIsInstructor, usePermission } from '@/lib/permissions';

export function GuestRoute() {
  const auth = useAuth();
  const isInstructor = useIsInstructor();
  const isAdmin = usePermission(PERMISSION.ADMIN);

  if (auth === null) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (auth.isAuthenticated) {
    if (isAdmin) return <Navigate to={ROUTES.ADMIN_USERS} replace />;
    return <Navigate to={isInstructor ? ROUTES.INSTRUCTOR_DASHBOARD : ROUTES.DASHBOARD} replace />;
  }

  return <Outlet />;
}
