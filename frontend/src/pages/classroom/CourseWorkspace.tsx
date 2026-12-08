import { useState, type ReactNode } from 'react';
import { ListTree } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PageShell } from '@/components/PageShell';

export function CourseWorkspace({
  outline,
  children,
}: {
  outline: ReactNode;
  children: ReactNode;
}) {
  const [showOutline, setShowOutline] = useState(false);

  return (
    <PageShell className="lg:py-8">
      <div className="grid min-w-0 gap-5 lg:grid-cols-[minmax(15rem,1fr)_minmax(0,3fr)] lg:gap-8">
        <aside className="min-w-0 lg:sticky lg:top-20 lg:self-start">
          <Button
            variant="outline"
            className="mb-2 w-full justify-start lg:hidden"
            aria-expanded={showOutline}
            aria-controls="course-outline-panel"
            onClick={() => setShowOutline(!showOutline)}
          >
            <ListTree aria-hidden="true" /> Mục lục khóa học
          </Button>
          <div
            id="course-outline-panel"
            className={`${showOutline ? 'block' : 'hidden'} max-h-[55dvh] overflow-y-auto overscroll-y-contain rounded-2xl border bg-card shadow-xs lg:block lg:max-h-[calc(100dvh-6.5rem)]`}
            onClick={(event) => {
              if (event.target instanceof Element && event.target.closest('a'))
                setShowOutline(false);
            }}
          >
            {outline}
          </div>
        </aside>
        <div className="min-w-0 rounded-2xl border bg-card p-4 sm:p-7 lg:p-8">{children}</div>
      </div>
    </PageShell>
  );
}
