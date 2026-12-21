import { apiClient } from '@lib/apiClient';

export function mockDelay<T>(value: T, ms = 180): Promise<T> {
  return new Promise((resolve) => window.setTimeout(() => resolve(value), ms));
}

export function getMockUserId(): number {
  const token = apiClient.getToken();
  const match = token.match(/^mock-token-(\d+)$/);
  return match ? Number(match[1]) : 0;
}

export function buildMockToken(userId: number): string {
  return `mock-token-${userId}`;
}

export function nowIso(): string {
  return new Date().toISOString();
}
