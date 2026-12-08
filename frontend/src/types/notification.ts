import type { UserDto } from './user';

export interface AnnouncementDto {
  id: string;
  courseId: string;
  title: string;
  content: string;
  author: UserDto | null;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationDto {
  id: string;
  courseId: string;
  lessonId: string | null;
  announcementId: string | null;
  kind: 'ANNOUNCEMENT' | 'LESSON' | 'DEADLINE' | 'APPROVED' | 'REJECTED';
  message: string;
  createdAt: string;
  readAt: string | null;
}

export interface NotificationInbox {
  items: NotificationDto[];
  unread: number;
}
