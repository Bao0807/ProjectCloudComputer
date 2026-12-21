import { API_ENDPOINTS, APP_CONFIG } from '@common/constants';
import type {
  AuthResponse,
  ChangePasswordRequest,
  LoginRequest,
  RegisterRequest,
  UpdateProfileRequest,
  UserResponse
} from '@common/types';
import { apiClient } from '@lib/apiClient';
import { buildMockToken, getMockUserId, mockAccounts, mockDelay, nowIso } from '@mocks/index';

export const authService = {
  async login(payload: LoginRequest): Promise<AuthResponse> {
    if (APP_CONFIG.USE_MOCK) {
      const found = mockAccounts.find((a) => a.user.email.toLowerCase() === payload.email.toLowerCase());
      if (!found || found.password !== payload.password) {
        throw new Error('Mock: Email hoặc mật khẩu không đúng (gợi ý: demo-password).');
      }
      return mockDelay({
        accessToken: buildMockToken(found.user.id),
        tokenType: 'Bearer',
        expiresInMs: 86_400_000,
        user: { ...found.user }
      });
    }
    const res = await apiClient.request<AuthResponse>(API_ENDPOINTS.AUTH.LOGIN, {
      method: 'POST',
      skipAuth: true,
      body: JSON.stringify(payload)
    });
    return res.data;
  },

  async register(payload: RegisterRequest): Promise<AuthResponse> {
    if (APP_CONFIG.USE_MOCK) {
      const exists = mockAccounts.some((a) => a.user.email.toLowerCase() === payload.email.toLowerCase());
      if (exists) throw new Error('Mock: Email đã tồn tại.');
      const user: UserResponse = {
        id: mockAccounts.length + 1,
        fullName: payload.fullName,
        email: payload.email,
        role: payload.role,
        createdAt: nowIso()
      };
      mockAccounts.push({ user, password: payload.password });
      return mockDelay({
        accessToken: buildMockToken(user.id),
        tokenType: 'Bearer',
        expiresInMs: 86_400_000,
        user
      });
    }
    const res = await apiClient.request<AuthResponse>(API_ENDPOINTS.AUTH.REGISTER, {
      method: 'POST',
      skipAuth: true,
      body: JSON.stringify(payload)
    });
    return res.data;
  },

  async me(): Promise<UserResponse> {
    if (APP_CONFIG.USE_MOCK) {
      const userId = getMockUserId();
      const found = mockAccounts.find((a) => a.user.id === userId);
      if (!found) throw new Error('Mock: Chưa đăng nhập.');
      return mockDelay({ ...found.user }, 100);
    }
    const res = await apiClient.request<UserResponse>(API_ENDPOINTS.AUTH.ME);
    return res.data;
  },

  async updateProfile(payload: UpdateProfileRequest): Promise<UserResponse> {
    if (APP_CONFIG.USE_MOCK) {
      const found = mockAccounts.find((a) => a.user.id === getMockUserId());
      if (!found) throw new Error('Mock: Chưa đăng nhập.');
      found.user = { ...found.user, fullName: payload.fullName };
      return mockDelay({ ...found.user });
    }
    const res = await apiClient.request<UserResponse>(API_ENDPOINTS.AUTH.ME, {
      method: 'PUT',
      body: JSON.stringify(payload)
    });
    return res.data;
  },

  async changePassword(payload: ChangePasswordRequest): Promise<void> {
    if (APP_CONFIG.USE_MOCK) {
      const found = mockAccounts.find((a) => a.user.id === getMockUserId());
      if (!found || found.password !== payload.oldPassword) {
        throw new Error('Mock: Mật khẩu hiện tại không đúng.');
      }
      found.password = payload.newPassword;
      await mockDelay(undefined);
      return;
    }
    await apiClient.request<void>(API_ENDPOINTS.AUTH.PASSWORD, {
      method: 'PUT',
      body: JSON.stringify(payload)
    });
  }
};
