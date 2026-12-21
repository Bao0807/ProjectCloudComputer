import { API_ENDPOINTS, APP_CONFIG } from '@common/constants';
import type { HealthResponse } from '@common/types';
import { apiClient } from '@lib/apiClient';
import { mockDelay } from '@mocks/mockUtils';

export const healthService = {
  async check(): Promise<HealthResponse> {
    if (APP_CONFIG.USE_MOCK) {
      return mockDelay({ status: 'UP' }, 80);
    }
    return apiClient.rawGet<HealthResponse>(API_ENDPOINTS.HEALTH);
  }
};
