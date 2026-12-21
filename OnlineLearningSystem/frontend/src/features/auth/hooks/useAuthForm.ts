import { useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ROUTES, USER_ROLE } from '@common/constants';
import type { UserRole } from '@common/types';
import { getErrorMessage } from '@common/utils';
import { useAuthStore } from '@stores/authStore';
import { toast } from '@stores/toastStore';

export function useAuthForm(mode: 'login' | 'register') {
  const isRegister = mode === 'register';
  const login = useAuthStore((s) => s.login);
  const register = useAuthStore((s) => s.register);
  const navigate = useNavigate();
  const location = useLocation();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>(USER_ROLE.STUDENT);
  const [showPwd, setShowPwd] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const loggedUser = isRegister
        ? await register({ fullName: fullName.trim(), email: email.trim(), password, role })
        : await login({ email: email.trim(), password });

      toast.success(
        isRegister
          ? `Tạo tài khoản thành công! Xin chào ${loggedUser.fullName}.`
          : `Đăng nhập thành công! Xin chào ${loggedUser.fullName}.`
      );

      const fallback = loggedUser.role === USER_ROLE.INSTRUCTOR ? ROUTES.INSTRUCTOR : ROUTES.MY_LEARNING;
      const from = (location.state as { from?: string } | null)?.from;
      navigate(from || fallback, { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return {
    isRegister,
    fullName,
    setFullName,
    email,
    setEmail,
    password,
    setPassword,
    role,
    setRole,
    showPwd,
    setShowPwd,
    submitting,
    handleSubmit
  };
}
