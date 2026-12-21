import type { FormEvent } from 'react';
import { Lock, Save, User } from 'lucide-react';

interface ProfileInfoCardProps {
  fullName: string;
  saving: boolean;
  onChange: (value: string) => void;
  onSubmit: (e: FormEvent) => void;
}

export function ProfileInfoCard({ fullName, saving, onChange, onSubmit }: ProfileInfoCardProps) {
  return (
    <div className="card card-pad">
      <h2 className="row" style={{ margin: '0 0 16px', fontSize: '1.08rem', fontWeight: 700 }}>
        <User size={18} color="#0369a1" /> Thông tin cá nhân
      </h2>
      <form className="form-grid" onSubmit={onSubmit}>
        <div className="field">
          <label htmlFor="profile-fullname">Họ và tên</label>
          <input
            id="profile-fullname"
            className="input"
            required
            minLength={2}
            maxLength={120}
            value={fullName}
            onChange={(e) => onChange(e.target.value)}
          />
        </div>
        <div>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            <Save size={16} /> {saving ? 'Đang lưu...' : 'Lưu thông tin'}
          </button>
        </div>
      </form>
    </div>
  );
}

interface ChangePasswordCardProps {
  oldPassword: string;
  newPassword: string;
  confirmPassword: string;
  saving: boolean;
  onOldChange: (v: string) => void;
  onNewChange: (v: string) => void;
  onConfirmChange: (v: string) => void;
  onSubmit: (e: FormEvent) => void;
}

export function ChangePasswordCard(props: ChangePasswordCardProps) {
  return (
    <div className="card card-pad">
      <h2 className="row" style={{ margin: '0 0 16px', fontSize: '1.08rem', fontWeight: 700 }}>
        <Lock size={18} color="#0369a1" /> Đổi mật khẩu
      </h2>
      <form className="form-grid" onSubmit={props.onSubmit}>
        <div className="field">
          <label htmlFor="pwd-old">Mật khẩu hiện tại</label>
          <input
            id="pwd-old"
            type="password"
            className="input"
            required
            autoComplete="current-password"
            value={props.oldPassword}
            onChange={(e) => props.onOldChange(e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="pwd-new">Mật khẩu mới</label>
          <input
            id="pwd-new"
            type="password"
            className="input"
            required
            minLength={6}
            autoComplete="new-password"
            value={props.newPassword}
            onChange={(e) => props.onNewChange(e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="pwd-confirm">Nhập lại mật khẩu mới</label>
          <input
            id="pwd-confirm"
            type="password"
            className="input"
            required
            minLength={6}
            autoComplete="new-password"
            value={props.confirmPassword}
            onChange={(e) => props.onConfirmChange(e.target.value)}
          />
        </div>
        <div>
          <button type="submit" className="btn btn-navy" disabled={props.saving}>
            <Lock size={15} /> {props.saving ? 'Đang cập nhật...' : 'Cập nhật mật khẩu'}
          </button>
        </div>
      </form>
    </div>
  );
}
