import { useSyncExternalStore } from 'react';
import type { ModuleDto } from '@/types';

const key = 'gochoctap-guest-progress-v1';
const lifetime = 7 * 24 * 60 * 60 * 1000;
const changed = 'gochoctap:guest-progress';

interface GuestProgress {
  expiresAt: number;
  lessons: Record<string, string[]>;
  quizzes?: Record<string, GuestQuizResult>;
}

export interface GuestQuizResult {
  testId: string;
  score: number;
  correctCount: number;
  totalQuestions: number;
}

function read(): GuestProgress | undefined {
  try {
    const progress = JSON.parse(localStorage.getItem(key) ?? 'null') as GuestProgress | null;
    if (progress && progress.expiresAt > Date.now()) return progress;
  } catch {
    return undefined;
  }
}

function write(progress: GuestProgress) {
  localStorage.setItem(key, JSON.stringify(progress));
  window.dispatchEvent(new Event(changed));
}

export function startGuest() {
  if (!read()) write({ expiresAt: Date.now() + lifetime, lessons: {} });
}

export function toggleGuestLesson(courseId: string, lessonId: string) {
  const progress = read();
  if (!progress) throw new Error('Guest session expired');
  const lessons = progress.lessons[courseId] ?? [];
  progress.lessons[courseId] = lessons.includes(lessonId)
    ? lessons.filter((id) => id !== lessonId)
    : [...lessons, lessonId];
  write(progress);
}

export function withGuestProgress(courseId: string, modules: ModuleDto[]) {
  const progress = read();
  const ids = new Set(progress?.lessons[courseId]);
  return modules.map((module) => ({
    ...module,
    lessons: module.lessons.map((lesson) => ({
      ...lesson,
      completed:
        lesson.type === 'test' ? Boolean(progress?.quizzes?.[lesson.id]) : ids.has(lesson.id),
    })),
  }));
}

export function guestQuizResult(testId: string) {
  return read()?.quizzes?.[testId];
}

export function saveGuestQuizResult(result: GuestQuizResult) {
  const progress = read();
  if (!progress) throw new Error('Guest session expired');
  progress.quizzes = { ...progress.quizzes, [result.testId]: result };
  write(progress);
}

function subscribe(update: () => void) {
  window.addEventListener(changed, update);
  window.addEventListener('storage', update);
  return () => {
    window.removeEventListener(changed, update);
    window.removeEventListener('storage', update);
  };
}

export function useGuestProgress() {
  return useSyncExternalStore(subscribe, () => {
    const progress = read();
    return progress ? JSON.stringify(progress) : '';
  });
}
