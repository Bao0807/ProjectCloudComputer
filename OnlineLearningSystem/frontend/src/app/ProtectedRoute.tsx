import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { LoadingState } from '@common/components';
import { ROUTES, USER_ROLE } from '@common/constants';
import type { UserRole } from '@common/types';
import { useAuthStore } from '@stores/authStore';

interface ProtectedRouteProps {
  role?: UserRole;
  children: ReactNode;
}

export function ProtectedRoute({ role, children }: ProtectedRouteProps) {
  const user = useAuthStore((s) => s.user);
  const loading = useAuthStore((s) => s.loading);
  const location = useLocation();

  if (loading) {
    return <LoadingState message="Đang kiểm tra phiên đăng nhập..." />;
  }

  if (!user) {
    return <Navigate to={ROUTES.LOGIN} state={{ from: location.pathname }} replace />;
  }

  if (role && user.role !== role) {
    return <Navigate to={user.role === USER_ROLE.INSTRUCTOR ? ROUTES.INSTRUCTOR : ROUTES.MY_LEARNING} replace />;
  }

  return <>{children}</>;
}
