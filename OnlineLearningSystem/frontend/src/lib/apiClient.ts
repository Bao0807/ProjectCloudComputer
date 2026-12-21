import { APP_CONFIG, STORAGE_KEYS } from '@common/constants';
import type { ApiErrorPayload, ApiResponse } from '@common/types';

export class ApiError extends Error {
  status: number;
  payload?: ApiErrorPayload;

  constructor(message: string, status: number, payload?: ApiErrorPayload) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.payload = payload;
  }
}

export interface RequestOptions extends RequestInit {
  skipAuth?: boolean;
}

class ApiClient {
  private onUnauthorized: (() => void) | null = null;

  setUnauthorizedHandler(handler: () => void): void {
    this.onUnauthorized = handler;
  }

  getBaseUrl(): string {
    return APP_CONFIG.DEFAULT_API_BASE_URL;
  }

  getToken(): string {
    return localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN) || '';
  }

  setToken(token: string): void {
    if (token) {
      localStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, token);
    } else {
      localStorage.removeItem(STORAGE_KEYS.AUTH_TOKEN);
    }
  }

  async request<T>(path: string, options: RequestOptions = {}): Promise<ApiResponse<T>> {
    const { skipAuth = false, headers: customHeaders, ...init } = options;
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(customHeaders as Record<string, string> | undefined)
    };
    const token = this.getToken();
    const sentAuth = Boolean(token && !skipAuth);
    if (sentAuth) {
      headers.Authorization = `Bearer ${token}`;
    }

    const res = await fetch(`${this.getBaseUrl()}${path}`, { ...init, headers });
    const payload = (await res.json().catch(() => ({ message: `HTTP ${res.status}` }))) as ApiResponse<T>;

    if (!res.ok) {
      if (res.status === 401 && sentAuth && this.onUnauthorized) {
        this.onUnauthorized();
      }
      const fieldMsg = payload.errors
        ? Object.entries(payload.errors)
            .map(([k, v]) => `${k}: ${v}`)
            .join(', ')
        : '';
      const message = payload.message
        ? fieldMsg
          ? `${payload.message} (${fieldMsg})`
          : payload.message
        : `HTTP ${res.status}`;
      throw new ApiError(message, res.status, payload);
    }

    return payload;
  }

  async rawGet<T>(path: string): Promise<T> {
    const res = await fetch(`${this.getBaseUrl()}${path}`);
    if (!res.ok) {
      throw new ApiError(`HTTP ${res.status}`, res.status);
    }
    return (await res.json()) as T;
  }
}

export const apiClient = new ApiClient();
