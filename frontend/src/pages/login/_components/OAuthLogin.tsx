import { Card, CardHeader, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { BookOpen } from 'lucide-react';
import { GocHocTap } from '@/components/GocHocTap';
import { ROUTES } from '@/lib/routes';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { isD1Preview, isDemo } from '@/lib/demo';
import { startGuest } from '@/lib/guest-progress';
import { toast } from 'sonner';
import { tabSessionUrl } from '@/lib/tab-session';

const loginErrors = new Map([
  ['denied', 'Google chưa cấp quyền đăng nhập. Bạn có thể chọn lại tài khoản và bấm Tiếp tục.'],
  [
    'session',
    'Phiên đăng nhập đã hết hạn hoặc bị gián đoạn. Hãy bắt đầu lại từ nút bên dưới trong cùng một tab.',
  ],
  ['configuration', 'Google từ chối cấu hình đăng nhập của hệ thống. Hãy báo quản trị viên.'],
  ['email', 'Hãy chọn tài khoản Google có địa chỉ email đã xác minh.'],
  ['provider', 'Máy chủ chưa xác nhận được phiên đăng nhập với Google. Hãy thử lại sau.'],
  ['unavailable', 'Máy chủ Góc Học Tập tạm thời mất kết nối. Vui lòng thử lại sau ít phút.'],
]);

export function OAuthLogin() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const redirect = searchParams.get('redirect');
  const studentAction =
    '/api/demo-login/student' + (redirect ? '?' + new URLSearchParams({ redirect }) : '');
  const loginError = isDemo ? null : searchParams.get('error');

  const handleLogin = () => {
    try {
      if (redirect && /^\/courses(?:\/|$)/.test(redirect)) {
        sessionStorage.setItem('gochoctap-login-return', redirect);
      } else {
        sessionStorage.removeItem('gochoctap-login-return');
      }
    } catch {
      // The role homepage is the fallback when session storage is disabled.
    }
    window.location.href = tabSessionUrl('/oauth2/authorization/google');
  };

  return (
    <Card className="w-full shadow-xl border-0 ring-1 ring-border rounded-2xl overflow-hidden backdrop-blur-md bg-background/80">
      <CardHeader className="space-y-2 text-center py-2">
        <div className="flex justify-center mb-4">
          <div className="bg-primary/10 rounded-full p-4">
            <BookOpen className="h-8 w-8 text-primary" />
          </div>
        </div>
        <h1 className="text-2xl font-semibold tracking-tight">
          {isD1Preview ? 'Học với tư cách khách tại ' : 'Đăng nhập vào '}
          <GocHocTap />
        </h1>
        <CardDescription className="text-base">
          {isD1Preview
            ? 'Bạn có thể học các khóa công khai và lưu tiến độ tạm trên trình duyệt.'
            : isDemo
              ? 'Chọn vai trò để dùng tài khoản mẫu'
              : redirect
                ? 'Chọn tài khoản Google để tiếp tục vào khóa học.'
                : 'Dùng tài khoản Google để lưu tiến độ và đồng bộ giữa các thiết bị.'}
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4 px-8 pb-8">
        {loginError !== null && (
          <p role="alert" className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
            {loginErrors.get(loginError) ??
              'Không thể hoàn tất đăng nhập bằng Google. Hãy bấm nút bên dưới để thử lại.'}
          </p>
        )}
        {isDemo ? (
          <>
            <form method="post" action={tabSessionUrl(studentAction)}>
              <Button className="w-full" type="submit">
                Vào vai học viên
              </Button>
            </form>
            <form method="post" action={tabSessionUrl('/api/demo-login/teacher')}>
              <Button className="w-full" variant="outline" type="submit">
                Vào vai giảng viên
              </Button>
            </form>
            <form method="post" action={tabSessionUrl('/api/demo-login/admin')}>
              <Button className="w-full" variant="outline" type="submit">
                Vào vai quản trị viên
              </Button>
            </form>
            <p className="text-center text-sm text-muted-foreground">
              Để thử gửi và duyệt yêu cầu ghi danh, đổi vai trên cùng trình duyệt và cùng hồ sơ thử.
            </p>
            <Link
              to={ROUTES.COURSES}
              className="block text-center text-sm text-muted-foreground underline underline-offset-4"
            >
              Xem khóa học công khai
            </Link>
          </>
        ) : (
          !isD1Preview && (
            <Button
              onClick={handleLogin}
              variant="outline"
              size="lg"
              className="w-full h-12 rounded-xl text-base justify-start px-6 gap-4 hover:bg-accent hover:text-accent-foreground transition-colors shadow-sm"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  fill="#4285F4"
                />
                <path
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  fill="#34A853"
                />
                <path
                  d="M5.84 14.1c-.22-.66-.35-1.36-.35-2.1s.13-1.44.35-2.1V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l3.66-2.84z"
                  fill="#FBBC05"
                />
                <path
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  fill="#EA4335"
                />
              </svg>
              Đăng nhập với Google
            </Button>
          )
        )}
        {!isDemo && !isD1Preview && (
          <p className="text-center text-sm text-muted-foreground">
            Bằng việc đăng nhập, bạn đồng ý với{' '}
            <Link
              className="font-medium text-blue-700 underline underline-offset-4 dark:text-blue-300"
              to={ROUTES.TERMS}
            >
              Điều khoản dịch vụ
            </Link>{' '}
            và{' '}
            <Link
              className="font-medium text-blue-700 underline underline-offset-4 dark:text-blue-300"
              to={ROUTES.PRIVACY}
            >
              Chính sách quyền riêng tư
            </Link>{' '}
            của Góc Học Tập.
          </p>
        )}
        {!isDemo && (
          <Link
            to={ROUTES.COURSES}
            className="block text-center text-sm font-medium text-primary underline underline-offset-4"
          >
            Quay lại danh mục khóa học
          </Link>
        )}
        {!isDemo && (
          <div className="space-y-2">
            <Button
              className="h-12 w-full rounded-xl"
              onClick={() => {
                try {
                  startGuest();
                  navigate(
                    redirect && /^\/courses(?:\/|$)/.test(redirect) ? redirect : ROUTES.COURSES,
                  );
                } catch {
                  toast.error(
                    'Trình duyệt đang chặn lưu trữ. Bạn vẫn có thể mở các bài công khai.',
                  );
                  navigate(ROUTES.COURSES);
                }
              }}
            >
              Tiếp tục với tư cách khách
            </Button>
            <p className="text-center text-sm text-muted-foreground">
              Học các khóa công khai. Tiến độ khách lưu 7 ngày trên trình duyệt này.
              {!isD1Preview && ' Đăng nhập để lưu lâu dài và đồng bộ tiến độ giữa các thiết bị.'}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
