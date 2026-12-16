import React, { useState } from 'react';
import { apiRequest, setToken } from '../api.js';

export default function AuthPanel({ onAuthSuccess, onNotify }) {
  const [mode, setMode] = useState('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('instructor@lms.edu.vn');
  const [password, setPassword] = useState('LmsPass123');
  const [role, setRole] = useState('INSTRUCTOR');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    try {
      const path = mode === 'login' ? '/api/v1/auth/login' : '/api/v1/auth/register';
      const body =
        mode === 'login'
          ? { email, password }
          : { fullName, email, password, role };

      const res = await apiRequest(path, {
        method: 'POST',
        body: JSON.stringify(body)
      });

      setToken(res.data.accessToken);
      onNotify('success', `${mode === 'login' ? 'Đăng nhập' : 'Đăng ký'} thành công: ${res.data.user.email} (${res.data.user.role})`);
      onAuthSuccess(res.data.user);
    } catch (err) {
      onNotify('error', err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-wrap card">
      <div className="tabs">
        <button
          type="button"
          className={mode === 'login' ? 'active-tab' : 'outline'}
          onClick={() => setMode('login')}
        >
          Đăng nhập
        </button>
        <button
          type="button"
          className={mode === 'register' ? 'active-tab' : 'outline'}
          onClick={() => setMode('register')}
        >
          Đăng ký tài khoản
        </button>
      </div>

      <form className="stack" onSubmit={handleSubmit}>
        {mode === 'register' && (
          <>
            <div>
              <label>Họ và tên</label>
              <input
                required
                placeholder="VD: Trần Như Bảo"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </div>
            <div>
              <label>Vai trò (Role)</label>
              <select value={role} onChange={(e) => setRole(e.target.value)}>
                <option value="INSTRUCTOR">INSTRUCTOR (Giảng viên)</option>
                <option value="STUDENT">STUDENT (Học viên)</option>
              </select>
            </div>
          </>
        )}

        <div>
          <label>Email</label>
          <input
            type="email"
            required
            placeholder="email@lms.edu.vn"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        <div>
          <label>Mật khẩu</label>
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        <button type="submit" disabled={loading}>
          {loading ? 'Đang xử lý...' : mode === 'login' ? 'Đăng nhập (JWT)' : 'Tạo tài khoản mới'}
        </button>
      </form>
    </div>
  );
}
