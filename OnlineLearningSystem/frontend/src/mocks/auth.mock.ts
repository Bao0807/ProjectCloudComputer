import type { UserResponse } from '@common/types';

export interface MockAccount {
  user: UserResponse;
  password: string;
}

export const mockAccounts: MockAccount[] = [
  {
    user: {
      id: 1,
      fullName: 'Giảng viên Demo',
      email: 'instructor@demo.local',
      role: 'INSTRUCTOR',
      createdAt: '2026-12-01T08:00:00Z'
    },
    password: 'demo-password'
  },
  {
    user: {
      id: 2,
      fullName: 'Học viên Demo',
      email: 'student@demo.local',
      role: 'STUDENT',
      createdAt: '2026-12-02T08:00:00Z'
    },
    password: 'demo-password'
  }
];
