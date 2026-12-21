export type EnrollmentStatus = 'ACTIVE' | 'COMPLETED' | 'CANCELLED';

export interface EnrollmentResponse {
  id: number;
  courseId: number;
  courseTitle: string;
  instructorName: string;
  status: EnrollmentStatus;
  totalLessons: number;
  completedLessons: number;
  completionRate: number;
  enrolledAt: string;
  completedAt: string | null;
}
