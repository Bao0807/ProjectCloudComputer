import { useState, type FormEvent } from 'react';
import { getErrorMessage } from '@common/utils';
import { authService } from '@services/authService';
import { useAuthStore } from '@stores/authStore';
import { toast } from '@stores/toastStore';

export function useProfileForms() {
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [savingName, setSavingName] = useState(false);

  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPwd, setSavingPwd] = useState(false);

  async function handleUpdateProfile(e: FormEvent) {
    e.preventDefault();
    setSavingName(true);
    try {
      const updated = await authService.updateProfile({ fullName: fullName.trim() });
      setUser(updated);
      toast.success('Đã cập nhật họ tên thành công.');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSavingName(false);
    }
  }

  async function handleChangePassword(e: FormEvent) {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      toast.error('Mật khẩu mới xác nhận không khớp.');
      return;
    }
    setSavingPwd(true);
    try {
      await authService.changePassword({ oldPassword, newPassword });
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
      toast.success('Đổi mật khẩu thành công.');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSavingPwd(false);
    }
  }

  return {
    user,
    fullName,
    setFullName,
    savingName,
    handleUpdateProfile,
    oldPassword,
    setOldPassword,
    newPassword,
    setNewPassword,
    confirmPassword,
    setConfirmPassword,
    savingPwd,
    handleChangePassword
  };
}
