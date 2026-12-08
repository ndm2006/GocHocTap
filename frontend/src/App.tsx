import { BrowserRouter, Navigate, Routes, Route } from 'react-router-dom';
import { MainLayout } from '@/layouts/MainLayout';
import { LoginPage } from '@/pages/login';
import { CourseListPage } from '@/pages/courses';
import { CourseDetailPage } from '@/pages/course-detail';
import { CourseEditorPage } from '@/pages/instructor/course-editor';
import { InstructorDashboardPage } from '@/pages/instructor';
import { GuestRoute } from '@/components/GuestRoute';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { AuthProvider } from './providers/AuthProvider';
import { DesktopPushProvider } from './providers/DesktopPushProvider';
import { ThemeProvider } from 'next-themes';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Toaster } from '@/components/ui/sonner';
import { StudyEntry } from '@/components/StudyEntry';
import { ROUTES } from '@/lib/routes';
import { PERMISSION } from '@/lib/permissions';
import { AboutPage } from '@/pages/about';
import { PrivacyPage, TermsPage } from '@/pages/legal';
import { ProfilePage } from '@/pages/profile';
import { AdminDashboardPage } from '@/pages/admin';
import { ClassroomPage } from '@/pages/classroom/ClassroomPage';
import { Dashboard } from '@/pages/dashboard';
import { LessonPage } from '@/pages/lessons';
import { LessonEditorPage } from '@/pages/instructor/lesson-editor';
import { TestBuilderPage } from '@/pages/instructor/test-builder';
import { TestTakePage } from '@/pages/test-take';
import { TestResultPage } from '@/pages/test-result';

function App() {
  return (
    <BrowserRouter>
      <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
        <TooltipProvider>
          <AuthProvider>
            <DesktopPushProvider>
              <Routes>
                <Route element={<MainLayout />}>
                  <Route path={ROUTES.HOME} element={<Navigate to={ROUTES.COURSES} replace />} />
                  <Route path={ROUTES.COURSES} element={<CourseListPage />} />
                  <Route path={ROUTES.ABOUT} element={<AboutPage />} />
                  <Route path={ROUTES.TERMS} element={<TermsPage />} />
                  <Route path={ROUTES.PRIVACY} element={<PrivacyPage />} />
                  <Route path={ROUTES.COURSE_DETAIL(':id')} element={<CourseDetailPage />} />
                  <Route element={<StudyEntry />}>
                    <Route path={ROUTES.CLASSROOM(':id')} element={<ClassroomPage />} />
                    <Route
                      path={ROUTES.LESSON(':courseId', ':lessonId')}
                      element={<LessonPage />}
                    />
                  </Route>
                </Route>
                <Route element={<ProtectedRoute />}>
                  <Route element={<MainLayout />}>
                    <Route path={ROUTES.PROFILE} element={<ProfilePage />} />
                    <Route path={ROUTES.TEST_TAKE(':testId')} element={<TestTakePage />} />
                    <Route path={ROUTES.TEST_RESULT(':sessionId')} element={<TestResultPage />} />
                  </Route>
                </Route>
                <Route element={<ProtectedRoute requiredPermission={PERMISSION.ENROLL_COURSE} />}>
                  <Route element={<MainLayout />}>
                    <Route path={ROUTES.DASHBOARD} element={<Dashboard />} />
                  </Route>
                </Route>
                <Route element={<ProtectedRoute requiredPermission={PERMISSION.ADMIN} />}>
                  <Route element={<MainLayout />}>
                    <Route path={ROUTES.ADMIN_DASHBOARD} element={<AdminDashboardPage />} />
                    <Route path={ROUTES.ADMIN_USERS} element={<AdminDashboardPage />} />
                  </Route>
                </Route>
                <Route element={<GuestRoute />}>
                  <Route path={ROUTES.LOGIN} element={<LoginPage />} />
                </Route>
                <Route
                  element={<ProtectedRoute requiredPermission={PERMISSION.MANAGE_OWN_COURSES} />}
                >
                  <Route element={<MainLayout />}>
                    <Route
                      path={ROUTES.INSTRUCTOR_LESSON_EDITOR(':lessonId')}
                      element={<LessonEditorPage />}
                    />
                    <Route
                      path={ROUTES.INSTRUCTOR_TEST_BUILDER(':lessonId')}
                      element={<TestBuilderPage />}
                    />
                    <Route
                      path={ROUTES.INSTRUCTOR_DASHBOARD}
                      element={<InstructorDashboardPage />}
                    />
                    <Route
                      path={ROUTES.INSTRUCTOR_COURSE_EDITOR(':id')}
                      element={<CourseEditorPage />}
                    />
                  </Route>
                </Route>
                <Route path="*" element={<Navigate to={ROUTES.COURSES} replace />} />
              </Routes>
              <Toaster position="bottom-right" richColors closeButton />
            </DesktopPushProvider>
          </AuthProvider>
        </TooltipProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}

export default App;
