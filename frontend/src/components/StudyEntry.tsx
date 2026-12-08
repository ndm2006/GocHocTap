import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useGuestProgress } from '@/lib/guest-progress';
import { isDemo } from '@/lib/demo';
import { ROUTES } from '@/lib/routes';

export function StudyEntry() {
  const auth = useAuth();
  const guest = useGuestProgress();
  const { pathname, search, hash } = useLocation();
  if (!auth)
    return (
      <p className="p-6 text-muted-foreground" role="status">
        Đang tải lớp học…
      </p>
    );
  if (auth.isAuthenticated || (!isDemo && guest)) return <Outlet />;
  return (
    <Navigate
      replace
      to={ROUTES.LOGIN + '?' + new URLSearchParams({ redirect: pathname + search + hash })}
    />
  );
}
