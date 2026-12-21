export interface S3UploadResult {
  status: number;
  etag: string;
}

/**
 * Direct-to-S3 PUT upload using Presigned URL (bytes go straight from Browser -> S3).
 */
export function uploadFileToS3(
  uploadUrl: string,
  file: File,
  contentType: string,
  onProgress?: (percent: number) => void
): Promise<S3UploadResult> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', uploadUrl, true);
    xhr.setRequestHeader('Content-Type', contentType);

    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable && onProgress) {
        onProgress(Math.round((ev.loaded / ev.total) * 100));
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve({ status: xhr.status, etag: xhr.getResponseHeader('ETag') || '' });
      } else {
        reject(new Error(`Upload S3 thất bại (HTTP ${xhr.status}). Kiểm tra CORS hoặc URL hết hạn.`));
      }
    };

    xhr.onerror = () => reject(new Error('Lỗi mạng hoặc CORS khi upload trực tiếp lên Amazon S3.'));
    xhr.send(file);
  });
}
