export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  timestamp: string;
  errors?: Record<string, string>;
}

export interface HealthResponse {
  status: 'UP' | 'DOWN' | string;
}

export interface ApiErrorPayload {
  message?: string;
  errors?: Record<string, string>;
}
