import { PageMeta } from '@common/components';
import { AuthBrandPanel } from './components/AuthBrandPanel';
import { AuthFormCard } from './components/AuthFormCard';
import { useAuthForm } from './hooks/useAuthForm';

interface AuthPageProps {
  mode?: 'login' | 'register';
}

export function AuthPage({ mode = 'login' }: AuthPageProps) {
  const form = useAuthForm(mode);

  return (
    <div className="auth-page">
      <PageMeta title={form.isRegister ? 'Đăng ký' : 'Đăng nhập'} />
      <AuthBrandPanel />
      <section className="auth-form-side">
        <AuthFormCard
          isRegister={form.isRegister}
          fullName={form.fullName}
          email={form.email}
          password={form.password}
          role={form.role}
          showPwd={form.showPwd}
          submitting={form.submitting}
          onFullNameChange={form.setFullName}
          onEmailChange={form.setEmail}
          onPasswordChange={form.setPassword}
          onRoleChange={form.setRole}
          onTogglePwd={() => form.setShowPwd((p) => !p)}
          onSubmit={form.handleSubmit}
        />
      </section>
    </div>
  );
}
