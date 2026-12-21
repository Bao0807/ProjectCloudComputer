import { create } from 'zustand';
import type { LoginRequest, RegisterRequest, UserResponse } from '@common/types';
import { apiClient } from '@lib/apiClient';
import { authService } from '@services/authService';

interface AuthState {
  user: UserResponse | null;
  loading: boolean;
  setUser: (user: UserResponse | null) => void;
  refreshProfile: () => Promise<UserResponse | null>;
  login: (payload: LoginRequest) => Promise<UserResponse>;
  register: (payload: RegisterRequest) => Promise<UserResponse>;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  loading: Boolean(apiClient.getToken()),
  setUser: (user) => set({ user }),
  refreshProfile: async () => {
    if (!apiClient.getToken()) {
      set({ user: null, loading: false });
      return null;
    }
    try {
      const user = await authService.me();
      set({ user, loading: false });
      return user;
    } catch {
      apiClient.setToken('');
      set({ user: null, loading: false });
      return null;
    }
  },
  login: async (payload) => {
    const data = await authService.login(payload);
    apiClient.setToken(data.accessToken);
    set({ user: data.user, loading: false });
    return data.user;
  },
  register: async (payload) => {
    const data = await authService.register(payload);
    apiClient.setToken(data.accessToken);
    set({ user: data.user, loading: false });
    return data.user;
  },
  logout: () => {
    apiClient.setToken('');
    set({ user: null, loading: false });
  }
}));

apiClient.setUnauthorizedHandler(() => {
  useAuthStore.getState().logout();
});
