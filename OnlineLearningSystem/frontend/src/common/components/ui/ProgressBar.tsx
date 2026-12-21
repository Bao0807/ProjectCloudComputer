import type { CSSProperties } from 'react';
import { cn } from '../../utils';

interface ProgressBarProps {
  value: number;
  success?: boolean;
  large?: boolean;
  height?: number;
  style?: CSSProperties;
}

export function ProgressBar({ value, success = false, large = false, height, style }: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, value || 0));
  return (
    <div
      className={cn('progress-track', large && 'lg')}
      style={{ ...(height ? { height } : undefined), ...style }}
      role="progressbar"
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div className={cn('progress-fill', success && 'success')} style={{ width: `${clamped}%` }} />
    </div>
  );
}
