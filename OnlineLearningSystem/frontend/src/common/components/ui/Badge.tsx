import type { ReactNode } from 'react';
import { cn } from '../../utils';

export type BadgeTone = 'neutral' | 'brand' | 'navy' | 'success' | 'warning' | 'danger';

interface BadgeProps {
  tone?: BadgeTone;
  className?: string;
  children: ReactNode;
}

const TONE_CLASS: Record<BadgeTone, string> = {
  neutral: '',
  brand: 'badge-brand',
  navy: 'badge-navy',
  success: 'badge-success',
  warning: 'badge-warning',
  danger: 'badge-danger'
};

export function Badge({ tone = 'neutral', className, children }: BadgeProps) {
  return <span className={cn('badge', TONE_CLASS[tone], className)}>{children}</span>;
}
