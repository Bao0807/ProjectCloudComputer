import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Eye, EyeOff, GraduationCap, LayoutDashboard, Lock, Mail, User } from 'lucide-react';
import { APP_CONFIG, ROUTES, USER_ROLE } from '@common/constants';
import type { UserRole } from '@common/types';

interface AuthFormCardProps {
  isRegister: boolean;
  fullName: string;
  email: string;
  password: string;
  role: UserRole;
  showPwd: boolean;
  submitting: boolean;
  onFullNameChange: (val: string) => void;
  onEmailChange: (val: string) => void;
  onPasswordChange: (val: string) => void;
  onRoleChange: (val: UserRole) => void;
  onTogglePwd: () => void;
  onSubmit: (e: FormEvent) => void;
}

export function AuthFormCard(props: AuthFormCardProps) {
  const { isRegister, submitting } = props;
  return (
    <div className="card auth-card">
      <div style={{ marginBottom: 22 }}>
        <h2 style={{ margin: '0 0 6px', fontSize: '1.5rem', fontWeight: 800, letterSpacing: '-0.02em' }}>
          {isRegister ? 'Tạo tài khoản mới' : `Đăng nhập ${APP_CONFIG.APP_NAME}`}
        </h2>
        <p className="muted" style={{ margin: 0 }}>
          {isRegister
            ? 'Chọn vai trò phù hợp để bắt đầu sử dụng hệ thống.'
            : 'Nhập email và mật khẩu để truy cập khóa học của bạn.'}
        </p>
      </div>

      <form className="form-grid" onSubmit={props.onSubmit}>
        {isRegister && (
          <>
            <div className="field">
              <label htmlFor="auth-fullname">Họ và tên</label>
              <div className="input-with-icon">
                <User size={16} className="left-icon" />
                <input
                  id="auth-fullname"
                  className="input"
                  required
                  minLength={2}
                  maxLength={120}
                  placeholder="Nguyễn Văn A"
                  value={props.fullName}
                  onChange={(e) => props.onFullNameChange(e.target.value)}
                />
              </div>
            </div>

            <div className="field">
              <label>Vai trò tài khoản</label>
              <div className="role-picker" role="radiogroup" aria-label="Vai trò">
                <button
                  type="button"
                  className={`role-option ${props.role === USER_ROLE.STUDENT ? 'selected' : ''}`}
                  onClick={() => props.onRoleChange(USER_ROLE.STUDENT)}
                >
                  <strong><GraduationCap size={16} /> Học viên</strong>
                  <span>Đăng ký & học video</span>
                </button>
                <button
                  type="button"
                  className={`role-option ${props.role === USER_ROLE.INSTRUCTOR ? 'selected' : ''}`}
                  onClick={() => props.onRoleChange(USER_ROLE.INSTRUCTOR)}
                >
                  <strong><LayoutDashboard size={16} /> Giảng viên</strong>
                  <span>Tạo khóa & upload video</span>
                </button>
              </div>
            </div>
          </>
        )}

        <div className="field">
          <label htmlFor="auth-email">Email</label>
          <div className="input-with-icon">
            <Mail size={16} className="left-icon" />
            <input
              id="auth-email"
              type="email"
              className="input"
              required
              autoComplete="email"
              placeholder="name@example.com"
              value={props.email}
              onChange={(e) => props.onEmailChange(e.target.value)}
            />
          </div>
        </div>

        <div className="field">
          <label htmlFor="auth-password">Mật khẩu</label>
          <div className="input-with-icon">
            <Lock size={16} className="left-icon" />
            <input
              id="auth-password"
              type={props.showPwd ? 'text' : 'password'}
              className="input"
              style={{ paddingRight: 40 }}
              required
              minLength={6}
              autoComplete={isRegister ? 'new-password' : 'current-password'}
              placeholder={isRegister ? 'Tối thiểu 6 ký tự' : 'Nhập mật khẩu'}
              value={props.password}
              onChange={(e) => props.onPasswordChange(e.target.value)}
            />
            <button
              type="button"
              className="right-btn"
              onClick={props.onTogglePwd}
              aria-label={props.showPwd ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
            >
              {props.showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={submitting}>
          {submitting ? 'Đang xử lý...' : isRegister ? 'Đăng ký tài khoản' : 'Đăng nhập'}
        </button>
      </form>

      <p className="muted" style={{ margin: '20px 0 0', textAlign: 'center' }}>
        {isRegister ? (
          <>Đã có tài khoản? <Link to={ROUTES.LOGIN} style={{ color: '#0369a1', fontWeight: 700 }}>Đăng nhập</Link></>
        ) : (
          <>Chưa có tài khoản? <Link to={ROUTES.REGISTER} style={{ color: '#0369a1', fontWeight: 700 }}>Đăng ký ngay</Link></>
        )}
      </p>
    </div>
  );
}
