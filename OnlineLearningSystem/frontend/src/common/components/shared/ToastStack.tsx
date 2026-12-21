import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useToastStore } from '@stores/toastStore';

export function ToastStack() {
  const toasts = useToastStore((s) => s.toasts);
  const dismiss = useToastStore((s) => s.dismiss);

  return (
    <div className="toast-stack" role="status" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`toast ${t.type}`}>
          {t.type === 'success' && <CheckCircle2 size={18} color="#059669" style={{ flexShrink: 0, marginTop: 1 }} />}
          {t.type === 'error' && <AlertCircle size={18} color="#dc2626" style={{ flexShrink: 0, marginTop: 1 }} />}
          {t.type === 'info' && <Info size={18} color="#0284c7" style={{ flexShrink: 0, marginTop: 1 }} />}
          <div className="toast-msg">{t.message}</div>
          <button type="button" className="toast-close" onClick={() => dismiss(t.id)} aria-label="Đóng thông báo">
            <X size={16} />
          </button>
        </div>
      ))}
    </div>
  );
}
