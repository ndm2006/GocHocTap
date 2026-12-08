import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import type { ModuleDto } from '@/types';

const labels: Record<string, string> = {
  'gioi-thieu': 'Giới thiệu',
  'ket-qua': 'Kết quả',
  'noi-dung': 'Khóa học',
};

export function CourseContents({ sections }: { sections: string[] }) {
  const [active, setActive] = useState('gioi-thieu');
  const sectionIds = sections.join(',');
  useEffect(() => {
    const ids = sectionIds.split(',');
    const sync = () => {
      const atBottom =
        window.scrollY > 0 &&
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      setActive(
        atBottom
          ? ids.at(-1)!
          : (ids.findLast(
              (id) => (document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) <= 144,
            ) ?? ids[0]),
      );
    };
    sync();
    window.addEventListener('scroll', sync, { passive: true });
    window.addEventListener('resize', sync);
    return () => {
      window.removeEventListener('scroll', sync);
      window.removeEventListener('resize', sync);
    };
  }, [sectionIds]);
  return (
    <nav
      className="sticky top-0 z-10 flex gap-1 border-b bg-background/95 py-1 backdrop-blur sm:gap-3 lg:top-16"
      aria-label="Mục lục trang khóa học"
    >
      {sections.map((id) => (
        <button
          key={id}
          type="button"
          aria-current={active === id ? 'location' : undefined}
          className="border-b-2 border-transparent px-3 py-2 text-sm font-medium aria-[current=location]:border-primary aria-[current=location]:text-primary"
          onClick={() =>
            document.getElementById(id)?.scrollIntoView({
              behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
                ? 'auto'
                : 'smooth',
            })
          }
        >
          {labels[id]}
        </button>
      ))}
    </nav>
  );
}

export function PublicOutline({ courseId }: { courseId: string }) {
  const [modules, setModules] = useState<ModuleDto[]>();
  const [error, setError] = useState(false);
  useEffect(() => {
    const request = new AbortController();
    api.get<ModuleDto[]>(`/api/courses/${courseId}/modules`, { signal: request.signal }).then(
      ({ data }) => setModules(data),
      () => {
        if (!request.signal.aborted) setError(true);
      },
    );
    return () => request.abort();
  }, [courseId]);
  if (error) return <p role="alert">Không thể tải mục lục khóa học.</p>;
  if (!modules) return <p role="status">Đang tải mục lục…</p>;
  if (!modules.length) return <p>Khóa học chưa có chương.</p>;
  return (
    <div className="space-y-2">
      <p className="text-sm text-muted-foreground">
        {modules.length} chương · {modules.flatMap(({ lessons }) => lessons).length} bài
      </p>
      {modules.map((module, index) => (
        <details className="rounded-lg border bg-card" key={module.id} open={index === 0}>
          <summary className="cursor-pointer px-4 py-3 font-medium">
            {module.title} · {module.lessons.length} bài
          </summary>
          <ol className="list-decimal space-y-2 px-8 pb-3 text-sm">
            {module.lessons.map((lesson) => (
              <li key={lesson.id}>
                {lesson.title}{' '}
                <span className="text-muted-foreground">
                  · {{ blog: 'Bài đọc', video: 'Video', test: 'Quiz' }[lesson.type]}
                </span>
              </li>
            ))}
          </ol>
        </details>
      ))}
    </div>
  );
}
