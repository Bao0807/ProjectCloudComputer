export function getPublishBlockReason(lessonCount: number, readyVideoCount: number): string | null {
  if (lessonCount <= 0) {
    return 'Cần thêm ít nhất 1 bài học có video READY trước khi xuất bản.';
  }
  const missingCount = lessonCount - readyVideoCount;
  if (missingCount > 0) {
    return `Còn ${missingCount} bài học chưa có video READY. Hãy upload & xác nhận đầy đủ trước khi xuất bản.`;
  }
  return null;
}
