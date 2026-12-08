import type { UserDto } from './user';

// ============================================================
// Course DTOs
// ============================================================

/** Thông tin khóa học hiển thị trong danh sách & chi tiết */
export interface CourseDto {
  id: string;
  title: string;
  description: string;
  thumbnailUrl?: string | null;
  chapterNumber?: number | null;
  sampleCatalogPosition?: number | null;
  shortTitle?: string | null;
  sourceUrl?: string | null;
  suggestedLevel?: 'beginner' | 'intermediate' | 'advanced' | null;
  estimatedMinutes?: number | null;
  learningObjectives?: string | null;
  isPublished: boolean;
  requiresApproval: boolean;
  author: UserDto;
  createdAt: string;
  updatedAt: string;
}

/** Request body cho POST /api/courses */
export interface CreateCourseRequest {
  title: string;
  description: string;
}

/** Request body cho PUT/PATCH /api/courses/{id} */
export interface UpdateCourseRequest {
  title?: string;
  description?: string;
  isPublished?: boolean;
  requiresApproval?: boolean;
}

/** Trạng thái truy cập khóa học của user hiện tại */
export type AccessStatus = 'none' | 'requested' | 'rejected' | 'enrolled';

export interface AccessStatusResponse {
  status: AccessStatus;
}

export interface AccessRequestDto {
  userId: string;
  courseId: string;
  userDisplayName: string;
  requestedAt: string;
}

export type AccessRequest = AccessRequestDto & { courseTitle: string };

// ============================================================
// Module & Lesson DTOs
// ============================================================

export type LessonType = 'blog' | 'video' | 'test';

export interface ModuleDto {
  id: string;
  courseId: string;
  title: string;
  order: number;
  lessons: LessonDto[];
  createdAt: string;
  updatedAt: string;
}

export interface LessonDto {
  id: string;
  title: string;
  type: LessonType;
  order: number;
  moduleId: string;
  completed?: boolean; // có khi lấy theo context enrolled student
  createdAt: string;
  updatedAt: string;
}

export interface CreateModuleRequest {
  title: string;
}

export interface CreateLessonRequest {
  title: string;
  type: LessonType;
}

/** Chi tiết bài học văn bản hoặc quiz cuối khóa */
export interface LessonDetailDto extends LessonDto {
  practiceDueAt?: string | null;
  selfChecks?: LessonSelfCheck[] | null;
  acceptsPracticeSubmission?: boolean;
  blog?: { content: string; richText?: boolean } | null;
  video?: { provider: 'youtube' | 'vimeo'; providerValue: string } | null;
  test?: { statement: string; guestPractice?: boolean } | null;
}

// ============================================================
// Progress
// ============================================================

export interface CourseProgressDto {
  completedLessons: number;
  totalLessons: number;
  percent: number;
}

export interface LessonSelfCheck {
  prompt: string;
  options: string[];
  correct: number;
  explanation: string;
}
