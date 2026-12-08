import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, CheckCircle2, ClipboardCheck, FileText, Video } from 'lucide-react';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { ROUTES } from '@/lib/routes';
import type { ModuleDto } from '@/types';

export function CourseOutline({
  courseId,
  modules,
  activeLessonId,
  showProgress = false,
}: {
  courseId: string;
  modules: ModuleDto[];
  activeLessonId?: string;
  showProgress?: boolean;
}) {
  const activeModule = modules.find(({ lessons }) =>
    lessons.some(({ id }) => id === activeLessonId),
  );
  const [lastLesson, setLastLesson] = useState(activeLessonId);
  const [expanded, setExpanded] = useState(() => {
    const first = activeModule ?? modules[0];
    return first ? [first.id] : [];
  });
  if (lastLesson !== activeLessonId) {
    setLastLesson(activeLessonId);
    if (activeModule && !expanded.includes(activeModule.id)) {
      setExpanded([...expanded, activeModule.id]);
    }
  }
  const readings = modules.flatMap(({ lessons }) => lessons.filter(({ type }) => type !== 'test'));
  const completed = readings.filter(({ completed }) => completed).length;

  return (
    <nav aria-label="Nội dung khóa học">
      <div className="sticky top-0 z-10 border-b bg-card px-4 py-3.5">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <BookOpen aria-hidden="true" className="size-4 text-teal-700 dark:text-teal-300" />
          Nội dung khóa học
        </h2>
        <p className="mt-1 text-xs tabular-nums text-muted-foreground">
          {showProgress
            ? `${completed}/${readings.length} bài đã học`
            : `${modules.length} phần · ${readings.length} bài học`}
        </p>
      </div>
      {modules.length === 0 ? (
        <p className="p-4 text-sm text-muted-foreground">Giảng viên đang chuẩn bị nội dung.</p>
      ) : (
        <Accordion
          type="multiple"
          value={expanded}
          onValueChange={setExpanded}
          className="gap-1 p-2"
        >
          {modules.map(({ id, title, lessons }) => (
            <AccordionItem key={id} value={id} className="not-last:border-0">
              <AccordionTrigger className="gap-2 bg-muted/60 px-3 hover:no-underline">
                <span className="min-w-0 wrap-break-word">{title}</span>
              </AccordionTrigger>
              <AccordionContent className="ml-3 mt-1 border-l pb-1 pl-2">
                {lessons.length ? (
                  <ul className="space-y-0.5">
                    {lessons.map((lesson) => {
                      const active = lesson.id === activeLessonId;
                      const done = showProgress && lesson.completed;
                      const Icon = done
                        ? CheckCircle2
                        : lesson.type === 'test'
                          ? ClipboardCheck
                          : lesson.type === 'video'
                            ? Video
                            : FileText;
                      return (
                        <li key={lesson.id}>
                          <Link
                            to={ROUTES.LESSON(courseId, lesson.id)}
                            aria-current={active ? 'page' : undefined}
                            className={`flex items-start gap-2 rounded-lg px-2.5 py-2.5 wrap-break-word no-underline transition-colors hover:text-foreground ${active ? 'bg-teal-100 font-semibold text-teal-950 dark:bg-teal-950 dark:text-teal-100' : 'text-muted-foreground hover:bg-muted'}`}
                          >
                            <Icon
                              aria-hidden="true"
                              className={`mt-0.5 size-4 shrink-0 ${done ? 'text-teal-700 dark:text-teal-300' : ''}`}
                            />
                            <span className="min-w-0">
                              {lesson.title}
                              {done && (
                                <span className="sr-only">
                                  {lesson.type === 'test' ? ', đã làm quiz' : ', đã học'}
                                </span>
                              )}
                            </span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className="p-2 text-xs text-muted-foreground">Phần này chưa có bài học.</p>
                )}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      )}
    </nav>
  );
}
