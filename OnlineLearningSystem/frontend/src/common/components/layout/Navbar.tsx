import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { BookOpen, GraduationCap, LayoutDashboard, LogOut, Menu, User, X } from 'lucide-react';
import { APP_CONFIG, ROUTES, USER_ROLE } from '../../constants';
import { healthService } from '@services/healthService';
import { useAuthStore } from '@stores/authStore';
import { Badge } from '../ui';
import { NavbarUserMenu } from './NavbarUserMenu';

export function Navbar() {
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const navigate = useNavigate();
  const [healthUp, setHealthUp] = useState<boolean | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    let active = true;
    healthService
      .check()
      .then((res) => {
        if (active) setHealthUp(res.status === 'UP');
      })
      .catch(() => {
        if (active) setHealthUp(false);
      });
    return () => {
      active = false;
    };
  }, []);

  function handleLogout() {
    logout();
    setMobileOpen(false);
    navigate(ROUTES.HOME);
  }

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to={ROUTES.HOME} className="brand-link" onClick={() => setMobileOpen(false)}>
          <span className="brand-mark" aria-hidden="true">
            <GraduationCap size={20} />
          </span>
          <span>{APP_CONFIG.APP_NAME}</span>
          <span className="brand-sub">LMS</span>
        </Link>

        <nav className="nav-links" aria-label="Điều hướng chính">
          <NavLink to={ROUTES.HOME} end className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <BookOpen size={16} /> Khóa học
          </NavLink>
          {user?.role === USER_ROLE.STUDENT && (
            <NavLink to={ROUTES.MY_LEARNING} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <GraduationCap size={16} /> Học tập của tôi
            </NavLink>
          )}
          {user?.role === USER_ROLE.INSTRUCTOR && (
            <NavLink to={ROUTES.INSTRUCTOR} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <LayoutDashboard size={16} /> Kênh giảng viên
            </NavLink>
          )}
        </nav>

        <div className="nav-actions">
          {APP_CONFIG.USE_MOCK && <Badge tone="warning">MOCK</Badge>}
          <span className="health-pill" title="Trạng thái kết nối Backend API">
            <span className={`status-dot ${healthUp === true ? 'up' : healthUp === false ? 'down' : ''}`} />
            {healthUp === true ? 'API Online' : healthUp === false ? 'API Offline' : 'Đang kết nối'}
          </span>

          {!user ? (
            <div className="row">
              <Link to={ROUTES.LOGIN} className="btn btn-ghost btn-sm">Đăng nhập</Link>
              <Link to={ROUTES.REGISTER} className="btn btn-primary btn-sm">Đăng ký</Link>
            </div>
          ) : (
            <NavbarUserMenu user={user} onLogout={handleLogout} />
          )}

          <button
            type="button"
            className="mobile-menu-btn"
            onClick={() => setMobileOpen((p) => !p)}
            aria-label={mobileOpen ? 'Đóng menu' : 'Mở menu'}
          >
            {mobileOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="mobile-drawer">
          <div className="stack-sm">
            <Link to={ROUTES.HOME} className="dropdown-item" onClick={() => setMobileOpen(false)}>
              <BookOpen size={16} /> Khóa học
            </Link>
            {user?.role === USER_ROLE.STUDENT && (
              <Link to={ROUTES.MY_LEARNING} className="dropdown-item" onClick={() => setMobileOpen(false)}>
                <GraduationCap size={16} /> Học tập của tôi
              </Link>
            )}
            {user?.role === USER_ROLE.INSTRUCTOR && (
              <Link to={ROUTES.INSTRUCTOR} className="dropdown-item" onClick={() => setMobileOpen(false)}>
                <LayoutDashboard size={16} /> Kênh giảng viên
              </Link>
            )}
            {user ? (
              <>
                <Link to={ROUTES.PROFILE} className="dropdown-item" onClick={() => setMobileOpen(false)}>
                  <User size={16} /> Hồ sơ & Mật khẩu
                </Link>
                <button type="button" className="dropdown-item danger" onClick={handleLogout}>
                  <LogOut size={16} /> Đăng xuất
                </button>
              </>
            ) : (
              <div className="row" style={{ paddingTop: 8 }}>
                <Link to={ROUTES.LOGIN} className="btn btn-outline btn-sm" onClick={() => setMobileOpen(false)}>
                  Đăng nhập
                </Link>
                <Link to={ROUTES.REGISTER} className="btn btn-primary btn-sm" onClick={() => setMobileOpen(false)}>
                  Đăng ký
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
