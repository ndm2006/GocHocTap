import { Navigate, Outlet } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { getRoleHome } from '@/lib/permissions';

export function GuestRoute() {
  const auth = useAuth();

  if (auth === null) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (auth.isAuthenticated) {
    let destination = getRoleHome(auth.user.permissions);
    try {
      const saved = sessionStorage.getItem('gochoctap-login-return');
      if (saved && /^\/courses(?:\/|$)/.test(saved)) destination = saved;
    } catch {
      // The role homepage is the fallback when session storage is disabled.
    }
    return <Navigate to={destination} replace />;
  }

  return <Outlet />;
}
