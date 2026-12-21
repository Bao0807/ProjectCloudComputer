export const APP_CONFIG = {
  APP_NAME: 'CloudLearn',
  DEFAULT_API_BASE_URL: (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080').replace(/\/+$/, ''),
  S3_BUCKET_BASE_URL: (import.meta.env.VITE_S3_BUCKET_URL || '').replace(/\/+$/, ''),
  USE_MOCK: String(import.meta.env.VITE_USE_MOCK || '').toLowerCase() === 'true'
} as const;
