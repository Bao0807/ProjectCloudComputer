import type { ReactNode } from 'react';

const GRADIENTS = [
  'linear-gradient(135deg, #0f172a 0%, #1e40af 58%, #0284c7 100%)',
  'linear-gradient(135deg, #0f172a 0%, #0f766e 60%, #14b8a6 100%)',
  'linear-gradient(135deg, #1e1b4b 0%, #3730a3 58%, #6366f1 100%)',
  'linear-gradient(135deg, #0c4a6e 0%, #0369a1 58%, #38bdf8 100%)',
  'linear-gradient(135deg, #1e293b 0%, #334155 58%, #0ea5e9 100%)'
];

interface CourseThumbnailProps {
  courseId?: number;
  title?: string;
  badge?: ReactNode;
}

export function CourseThumbnail({ courseId = 1, title = '', badge = null }: CourseThumbnailProps) {
  const gradient = GRADIENTS[Math.abs(Number(courseId) || 0) % GRADIENTS.length];

  return (
    <div className="course-thumb" style={{ background: gradient }}>
      <svg
        aria-hidden="true"
        viewBox="0 0 320 180"
        preserveAspectRatio="xMaxYMin slice"
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0.22 }}
      >
        <circle cx="275" cy="34" r="78" fill="#ffffff" />
        <circle cx="240" cy="148" r="56" fill="#7dd3fc" />
        <path d="M0 150 Q 90 100, 180 140 T 320 120 L 320 180 L 0 180 Z" fill="#0f172a" />
      </svg>
      {badge && <div className="course-thumb-badge">{badge}</div>}
      <div className="course-thumb-title">{title}</div>
    </div>
  );
}
