export function detectVideoDuration(file: File): Promise<number> {
  return new Promise((resolve) => {
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.onloadedmetadata = () => {
      URL.revokeObjectURL(video.src);
      resolve(Math.round(video.duration || 0));
    };
    video.onerror = () => resolve(0);
    video.src = URL.createObjectURL(file);
  });
}
