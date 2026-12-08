import { NotificationMenu } from '@/components/NotificationMenu';
import { Outlet, Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useEffect } from 'react';
import { Search } from 'lucide-react';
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
import { isD1Preview, isDemo, isHosted } from '@/lib/demo';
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
        <Button variant="ghost" className="rounded-full p-1" aria-label="Menu tài khoản">
          <Avatar>
            <AvatarImage src={user.avatarUrl || undefined} alt={user.displayName ?? 'Tài khoản'} />
            <AvatarFallback>{(user.displayName || 'U').charAt(0).toUpperCase()}</AvatarFallback>
          </Avatar>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="max-w-56 truncate">{user.displayName}</DropdownMenuLabel>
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
            <DropdownMenuItem asChild>
              <Link to={ROUTES.INSTRUCTOR_DASHBOARD}>Bảng điều khiển của giảng viên</Link>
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
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const isSignedIn = auth?.isAuthenticated;
  const canEnroll = usePermission(PERMISSION.ENROLL_COURSE);
  const isInstructor = useIsInstructor();
  const isAdmin = usePermission(PERMISSION.ADMIN);
  const courseQuery =
    pathname === ROUTES.COURSES ? (new URLSearchParams(search).get('q') ?? '') : '';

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
      <header className="relative z-50 w-full border-b border-study-line bg-background/95 backdrop-blur-md lg:sticky lg:top-0">
        <div className="container mx-auto grid min-h-16 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 px-4 py-2 md:px-8 lg:grid-cols-[auto_auto_minmax(0,1fr)_auto] lg:gap-x-6">
          <Link
            to={ROUTES.HOME}
            className="flex min-w-0 items-center gap-2.5 font-bold tracking-tight text-study-accent hover:opacity-80"
          >
            <GocHocTap withLogo className="truncate text-base font-semibold sm:text-lg" />
          </Link>
          <nav
            aria-label="Điều hướng chính"
            className="order-4 col-span-2 flex gap-1 text-sm font-medium text-muted-foreground lg:order-0 lg:col-span-1"
          >
            <NavLink to={ROUTES.COURSES} className="study-nav-link">
              Khám phá
            </NavLink>
            {canEnroll && (
              <NavLink to={ROUTES.DASHBOARD} className="study-nav-link">
                Khóa của tôi
              </NavLink>
            )}
            {isInstructor && (
              <NavLink to={ROUTES.INSTRUCTOR_DASHBOARD} className="study-nav-link">
                Giảng dạy
              </NavLink>
            )}
            {isAdmin && (
              <NavLink to={ROUTES.ADMIN_DASHBOARD} className="study-nav-link">
                Quản trị
              </NavLink>
            )}
          </nav>
          <form
            role="search"
            aria-label="Tìm khóa học"
            className="order-3 col-span-2 my-1 flex w-full max-w-xl items-center gap-2 rounded-xl border border-study-line bg-study-surface py-0.5 pl-3 pr-1 focus-within:border-study-accent lg:order-none lg:col-span-1 lg:my-0"
            onSubmit={(event) => {
              event.preventDefault();
              const q = String(new FormData(event.currentTarget).get('q') ?? '').trim();
              const params = new URLSearchParams(pathname === ROUTES.COURSES ? search : '');
              if (q) params.set('q', q);
              else params.delete('q');
              params.delete('page');
              navigate({ pathname: ROUTES.COURSES, search: params.toString() });
              window.scrollTo({ top: 0 });
            }}
          >
            <input
              key={pathname + ':' + courseQuery}
              name="q"
              type="search"
              aria-label="Tên khóa học hoặc giảng viên"
              placeholder="Tìm khóa học hoặc giảng viên"
              defaultValue={courseQuery}
              className="h-9 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />
            <button
              type="submit"
              aria-label="Tìm kiếm"
              className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#2458b4] text-white transition-colors hover:bg-[#1e4590]"
            >
              <Search aria-hidden="true" size={16} />
            </button>
          </form>
          <div className="flex items-center justify-end gap-1.5 sm:gap-3">
            <ThemeToggle />
            {auth && auth.isAuthenticated ? (
              <>
                <NotificationMenu key={auth.user.id} />
                <UserButtonDropdown user={auth.user} logout={auth.logout} />
              </>
            ) : (
              <Button
                asChild
                variant="outline"
                className="rounded-lg border-study-line px-3 font-semibold text-study-accent sm:px-4"
              >
                <Link to={ROUTES.LOGIN}>{isD1Preview ? 'Học với tư cách khách' : 'Đăng nhập'}</Link>
              </Button>
            )}
          </div>
        </div>
      </header>

      {isD1Preview && (
        <p className="border-b border-study-line bg-study-surface px-4 py-2 text-center text-sm text-study-accent">
          Bản xem trước Cloudflare D1 · Danh mục và bài học công khai
        </p>
      )}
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
