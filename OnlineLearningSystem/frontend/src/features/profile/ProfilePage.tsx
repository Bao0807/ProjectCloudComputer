import { Badge, PageMeta } from '@common/components';
import { USER_ROLE } from '@common/constants';
import { formatDate, getInitials } from '@common/utils';
import { ChangePasswordCard, ProfileInfoCard } from './components/ProfileCards';
import { useProfileForms } from './hooks/useProfileForms';

export function ProfilePage() {
  const vm = useProfileForms();
  const isInstructor = vm.user?.role === USER_ROLE.INSTRUCTOR;

  return (
    <div className="container page-section" style={{ maxWidth: 820 }}>
      <PageMeta title="Hồ sơ & Bảo mật" />
      <div className="section-head">
        <div>
          <h1 style={{ margin: 0, fontSize: '1.7rem', fontWeight: 800, letterSpacing: '-0.02em' }}>
            Hồ sơ & Bảo mật
          </h1>
          <p>Quản lý thông tin tài khoản và mật khẩu đăng nhập.</p>
        </div>
      </div>

      <div className="card card-pad" style={{ marginBottom: 20 }}>
        <div className="row" style={{ gap: 16 }}>
          <span className={`avatar lg ${isInstructor ? 'brand' : ''}`}>{getInitials(vm.user?.fullName)}</span>
          <div>
            <div style={{ fontSize: '1.2rem', fontWeight: 800 }}>{vm.user?.fullName}</div>
            <div className="muted">{vm.user?.email}</div>
            <div className="row" style={{ marginTop: 6 }}>
              <Badge tone={isInstructor ? 'brand' : 'navy'}>{vm.user?.role}</Badge>
              <span className="text-xs muted">Tham gia: {formatDate(vm.user?.createdAt)}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="stack">
        <ProfileInfoCard
          fullName={vm.fullName}
          saving={vm.savingName}
          onChange={vm.setFullName}
          onSubmit={vm.handleUpdateProfile}
        />
        <ChangePasswordCard
          oldPassword={vm.oldPassword}
          newPassword={vm.newPassword}
          confirmPassword={vm.confirmPassword}
          saving={vm.savingPwd}
          onOldChange={vm.setOldPassword}
          onNewChange={vm.setNewPassword}
          onConfirmChange={vm.setConfirmPassword}
          onSubmit={vm.handleChangePassword}
        />
      </div>
    </div>
  );
}
