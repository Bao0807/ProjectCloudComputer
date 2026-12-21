import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, GraduationCap, LayoutDashboard, LogOut, User } from 'lucide-react';
import { ROUTES, USER_ROLE } from '../../constants';
import { useClickOutside } from '../../hooks';
import type { UserResponse } from '../../types';
import { getInitials } from '../../utils';
import { Badge } from '../ui';

interface NavbarUserMenuProps {
  user: UserResponse;
  onLogout: () => void;
}

export function NavbarUserMenu({ user, onLogout }: NavbarUserMenuProps) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  useClickOutside(menuRef, () => setOpen(false), open);

  const isInstructor = user.role === USER_ROLE.INSTRUCTOR;

  return (
    <div className="user-menu-wrap" ref={menuRef}>
      <button type="button" className="user-trigger" onClick={() => setOpen((p) => !p)} aria-expanded={open}>
        <span className={`avatar ${isInstructor ? 'brand' : ''}`}>{getInitials(user.fullName)}</span>
        <span>{user.fullName}</span>
        <ChevronDown size={15} />
      </button>

      {open && (
        <div className="dropdown" role="menu">
          <div className="dropdown-header">
            <div className="dropdown-name">{user.fullName}</div>
            <div className="dropdown-email">{user.email}</div>
            <div style={{ marginTop: 6 }}>
              <Badge tone={isInstructor ? 'brand' : 'navy'}>
                {isInstructor ? 'Giảng viên' : 'Học viên'}
              </Badge>
            </div>
          </div>
          <Link to={ROUTES.PROFILE} className="dropdown-item" onClick={() => setOpen(false)}>
            <User size={16} /> Hồ sơ & Mật khẩu
          </Link>
          {user.role === USER_ROLE.STUDENT && (
            <Link to={ROUTES.MY_LEARNING} className="dropdown-item" onClick={() => setOpen(false)}>
              <GraduationCap size={16} /> Học tập của tôi
            </Link>
          )}
          {isInstructor && (
            <Link to={ROUTES.INSTRUCTOR} className="dropdown-item" onClick={() => setOpen(false)}>
              <LayoutDashboard size={16} /> Kênh giảng viên
            </Link>
          )}
          <button
            type="button"
            className="dropdown-item danger"
            onClick={() => {
              setOpen(false);
              onLogout();
            }}
          >
            <LogOut size={16} /> Đăng xuất
          </button>
        </div>
      )}
    </div>
  );
}
