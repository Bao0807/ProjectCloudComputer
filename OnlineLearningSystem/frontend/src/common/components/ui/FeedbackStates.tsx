import type { ReactNode } from 'react';
import { Loader2 } from 'lucide-react';

interface LoadingStateProps {
  message?: string;
  paddingTop?: number;
}

export function LoadingState({ message = 'Đang tải dữ liệu...', paddingTop = 56 }: LoadingStateProps) {
  return (
    <div className="container page-section" style={{ textAlign: 'center', paddingTop }}>
      <Loader2 size={28} className="spin" color="#0369a1" />
      <p className="muted">{message}</p>
    </div>
  );
}

interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  dashed?: boolean;
}

export function EmptyState({ icon, title, description, action, dashed = false }: EmptyStateProps) {
  return (
    <div
      className={dashed ? 'empty-state' : 'card empty-state'}
      style={dashed ? { border: '1px dashed #cbd5e1', borderRadius: 12 } : undefined}
    >
      {icon && <div className="empty-icon">{icon}</div>}
      <h3>{title}</h3>
      {description && <p>{description}</p>}
      {action}
    </div>
  );
}
