import { NotificationMenu } from '@/components/NotificationMenu';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import type { CurrentUser } from '@/types';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { GocHocTap } from '@/components/GocHocTap';
import { ThemeToggle } from '@/components/ThemeToggle';
import { ROUTES } from '@/lib/routes';
import { isDemo, isHosted } from '@/lib/demo';
import { useGuestProgress } from '@/lib/guest-progress';

import { PERMISSION, useIsInstructor, usePermission } from '@/lib/permissions';

const UserButtonDropdown = ({
  user,
  logout,
}: {
  user: CurrentUser;
  logout: () => Promise<void>;
}) => {
  const isInstructor = useIsInstructor();
  const isAdmin = usePermission(PERMISSION.ADMIN);
  const role = isAdmin ? 'Quản trị viên' : isInstructor ? 'Giảng viên' : 'Học viên';

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="px-2 py-5">
          {user.displayName}
          <Avatar>
            <AvatarImage src={user.avatarUrl || undefined} alt={user.displayName ?? 'Tài khoản'} />
            <AvatarFallback>{(user.displayName || 'U').charAt(0).toUpperCase()}</AvatarFallback>
          </Avatar>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuGroup>
          <DropdownMenuLabel>{role}</DropdownMenuLabel>
          <DropdownMenuItem asChild>
            <Link to={ROUTES.PROFILE}>Hồ sơ cá nhân</Link>
          </DropdownMenuItem>
          {isAdmin && (
            <DropdownMenuItem asChild>
              <Link to={ROUTES.ADMIN_DASHBOARD}>Bảng điều khiển quản trị</Link>
            </DropdownMenuItem>
          )}
          {!isInstructor && !isAdmin && (
            <DropdownMenuItem asChild>
              <Link to={ROUTES.DASHBOARD}>Khóa của tôi</Link>
            </DropdownMenuItem>
          )}
          {isInstructor && (
            <DropdownMenuItem>
              <Link to={ROUTES.INSTRUCTOR_DASHBOARD} className="w-full">
                Bảng điều khiển của giảng viên
              </Link>
            </DropdownMenuItem>
          )}
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem variant="destructive" onSelect={logout}>
            Đăng xuất
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export function MainLayout() {
  const auth = useAuth();
  const guestProgress = useGuestProgress();
  const { pathname } = useLocation();
  const isSignedIn = auth?.isAuthenticated;

  useEffect(() => {
    if (!pathname.startsWith('/courses') || !isSignedIn) return;
    try {
      sessionStorage.removeItem('gochoctap-login-return');
    } catch {
      // Browsing remains available when browser storage is disabled.
    }
  }, [isSignedIn, pathname]);

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground selection:bg-primary/10 font-sans">
      <header className="sticky top-0 z-50 w-full border-b bg-background/80 backdrop-blur-md">
        <div className="container mx-auto flex h-16 items-center justify-between px-4 md:px-8">
          <Link
            to={ROUTES.HOME}
            className="flex items-center gap-2 transition-opacity hover:opacity-80"
          >
            <GocHocTap withLogo className="text-lg font-semibold" />
          </Link>
          <nav className="hidden md:flex gap-6 text-sm font-medium text-muted-foreground">
            <Link to={ROUTES.COURSES} className="hover:text-foreground transition-colors">
              Khóa học
            </Link>
          </nav>
          <div className="flex items-center gap-4">
            <ThemeToggle />
            {auth && auth.isAuthenticated ? (
              <>
                <NotificationMenu key={auth.user.id} />
                <UserButtonDropdown user={auth.user} logout={auth.logout} />
              </>
            ) : (
              <Button asChild className="rounded-full px-6">
                <Link to={ROUTES.LOGIN}>Bắt đầu ngay</Link>
              </Button>
            )}
          </div>
        </div>
      </header>

      {isDemo && (
        <p className="border-b bg-muted px-4 py-2 text-center text-sm text-muted-foreground">
          {isHosted
            ? 'Tài khoản mẫu · Tiến độ thử lưu theo trình duyệt trong 7 ngày'
            : 'Chế độ xem thử · Dữ liệu đặt lại khi khởi động lại frontend'}
        </p>
      )}
      {!isDemo && auth?.isAuthenticated === false && !!guestProgress && (
        <p className="border-b bg-teal-500/10 px-4 py-2 text-center text-sm">
          Chế độ khách · Bài đã học và điểm quiz mẫu lưu tạm trên trình duyệt này.
        </p>
      )}
      <main className="flex-1 flex flex-col">
        <Outlet />
      </main>

      <footer className="border-t bg-muted/40 py-12 md:py-16">
        <div className="container mx-auto px-4 md:px-8 text-center md:text-left flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex items-center gap-2 opacity-80">
            <GocHocTap withLogo className="text-lg font-semibold" />
          </div>
          <nav
            aria-label="Liên kết cuối trang"
            className="flex flex-wrap justify-center gap-4 text-sm text-muted-foreground"
          >
            <Link to={ROUTES.ABOUT} className="hover:text-foreground">
              Giới thiệu · Nhóm 57
            </Link>
            <Link to={ROUTES.TERMS} className="hover:text-foreground">
              Điều khoản dịch vụ
            </Link>
            <Link to={ROUTES.PRIVACY} className="hover:text-foreground">
              Chính sách quyền riêng tư
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
