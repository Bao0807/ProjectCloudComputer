import { Navigate, Route, Routes } from 'react-router-dom';
import { ROUTES, USER_ROLE } from '@common/constants';
import { AuthPage } from '@features/auth';
import { CatalogPage } from '@features/catalog';
import { CourseDetailPage } from '@features/course-detail';
import { CourseEditorPage, InstructorDashboardPage } from '@features/instructor-studio';
import { LearningPlayerPage } from '@features/learning';
import { MyLearningPage } from '@features/my-learning';
import { ProfilePage } from '@features/profile';
import { AppLayout } from './AppLayout';
import { ProtectedRoute } from './ProtectedRoute';

export function App() {
  return (
    <AppLayout>
      <Routes>
        <Route path={ROUTES.HOME} element={<CatalogPage />} />
        <Route path="/courses/:courseId" element={<CourseDetailPage />} />
        <Route path={ROUTES.LOGIN} element={<AuthPage mode="login" />} />
        <Route path={ROUTES.REGISTER} element={<AuthPage mode="register" />} />

        <Route
          path={ROUTES.MY_LEARNING}
          element={
            <ProtectedRoute role={USER_ROLE.STUDENT}>
              <MyLearningPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/learn/:courseId"
          element={
            <ProtectedRoute role={USER_ROLE.STUDENT}>
              <LearningPlayerPage />
            </ProtectedRoute>
          }
        />

        <Route
          path={ROUTES.INSTRUCTOR}
          element={
            <ProtectedRoute role={USER_ROLE.INSTRUCTOR}>
              <InstructorDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/instructor/courses/:courseId"
          element={
            <ProtectedRoute role={USER_ROLE.INSTRUCTOR}>
              <CourseEditorPage />
            </ProtectedRoute>
          }
        />

        <Route
          path={ROUTES.PROFILE}
          element={
            <ProtectedRoute>
              <ProfilePage />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<Navigate to={ROUTES.HOME} replace />} />
      </Routes>
    </AppLayout>
  );
}
