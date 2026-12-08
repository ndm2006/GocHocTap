import { useAuth } from '@/contexts/AuthContext';
import { ROUTES } from '@/lib/routes';

/**
 * Hằng số Permission bits — khớp với database `roles.permissions`.
 *
 * Dùng:
 *   import { PERMISSION, usePermission } from '@/lib/permissions';
 *   const canManageCourse = usePermission(PERMISSION.MANAGE_OWN_COURSES);
 *   {canManageCourse && <Button>Tạo khóa học</Button>}
 */
export const PERMISSION = {
  ADMIN: 1n,
  /** Bit 1: Quản lý khóa học của mình */
  MANAGE_OWN_COURSES: 1n << 1n,
  /** Bit 2: Đăng ký khóa học */
  ENROLL_COURSE: 1n << 2n,
  /** Bit 4: Quản lý bài kiểm tra */
  MANAGE_OWN_TESTS: 1n << 4n,
  /** Bit 5: Truy cập bài kiểm tra */
  ACCESS_TESTS: 1n << 5n,
} as const;

/**
 * Hook kiểm tra quyền của user hiện tại.
 *
 * @param bit - Permission bit cần kiểm tra (lấy từ PERMISSION.*)
 * @returns true nếu user có quyền đó
 *
 * Ví dụ:
 *   const canManageCourse = usePermission(PERMISSION.MANAGE_OWN_COURSES);
 */
export function usePermission(bit: bigint): boolean {
  const auth = useAuth();
  if (!auth || !auth.isAuthenticated) return false;
  return (auth.user.permissions & bit) === bit;
}

/**
 * Hook kiểm tra user có phải instructor (teacher) không.
 */
export function useIsInstructor(): boolean {
  return usePermission(PERMISSION.MANAGE_OWN_COURSES);
}

export function getRoleHome(permissions: bigint): string {
  if (permissions & PERMISSION.ADMIN) return ROUTES.ADMIN_DASHBOARD;
  if (permissions & PERMISSION.MANAGE_OWN_COURSES) return ROUTES.INSTRUCTOR_DASHBOARD;
  return ROUTES.DASHBOARD;
}
