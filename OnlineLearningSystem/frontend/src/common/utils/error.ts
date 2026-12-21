export function getErrorMessage(err: unknown, fallback = 'Đã xảy ra lỗi. Vui lòng thử lại.'): string {
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return fallback;
}
