const DEFAULT_API_BASE =
  import.meta.env.VITE_API_BASE_URL ||
  'http://lms-backend-dev.eba-54fjm5rt.us-east-1.elasticbeanstalk.com';

export function getApiBase() {
  return (localStorage.getItem('lms_api_base') || DEFAULT_API_BASE).replace(/\/+$/, '');
}

export function setApiBase(url) {
  localStorage.setItem('lms_api_base', url.replace(/\/+$/, ''));
}

export function getToken() {
  return localStorage.getItem('lms_token') || '';
}

export function setToken(token) {
  if (token) {
    localStorage.setItem('lms_token', token);
  } else {
    localStorage.removeItem('lms_token');
  }
}

export async function apiRequest(path, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };
  const token = getToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${getApiBase()}${path}`, {
    ...options,
    headers
  });

  const payload = await res.json().catch(() => ({ message: `HTTP ${res.status}` }));
  if (!res.ok) {
    const detail = payload.errors ? ` (${JSON.stringify(payload.errors)})` : '';
    const err = new Error(payload.message ? `${payload.message}${detail}` : `HTTP ${res.status}`);
    err.status = res.status;
    err.payload = payload;
    throw err;
  }
  return payload;
}

export async function checkHealth() {
  const res = await fetch(`${getApiBase()}/actuator/health`);
  if (!res.ok) {
    throw new Error(`Health check failed: HTTP ${res.status}`);
  }
  return res.json();
}

/**
 * Direct-to-S3 PUT upload using Presigned URL (does NOT proxy file bytes through EC2).
 */
export function uploadFileToS3(uploadUrl, file, contentType, onProgress) {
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
        resolve({
          status: xhr.status,
          etag: xhr.getResponseHeader('ETag') || ''
        });
      } else {
        reject(new Error(`S3 upload failed (HTTP ${xhr.status}): ${xhr.responseText || 'Check S3 CORS/URL'}`));
      }
    };

    xhr.onerror = () => reject(new Error('Network or CORS error while uploading directly to S3'));
    xhr.send(file);
  });
}

export function detectVideoDuration(file) {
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
