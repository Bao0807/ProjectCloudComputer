import { useEffect } from 'react';
import { APP_CONFIG } from '../constants';

export function useDocumentTitle(title?: string, description?: string) {
  useEffect(() => {
    document.title = title ? `${title} — ${APP_CONFIG.APP_NAME}` : `${APP_CONFIG.APP_NAME} — Online Learning System`;
    if (description) {
      let meta = document.querySelector<HTMLMetaElement>('meta[name="description"]');
      if (!meta) {
        meta = document.createElement('meta');
        meta.name = 'description';
        document.head.appendChild(meta);
      }
      meta.content = description;
    }
  }, [title, description]);
}
