import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { CourseOutline } from '@/pages/classroom/CourseOutline';
import type { ModuleDto } from '@/types';

export function ModuleSidebar({
  courseId,
  showProgress,
}: {
  courseId: string;
  showProgress?: boolean;
}) {
  const [modules, setModules] = useState<ModuleDto[]>();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const request = new AbortController();
    api.get<ModuleDto[]>(`/api/courses/${courseId}/modules`, { signal: request.signal }).then(
      ({ data }) => setModules(data),
      () => {
        if (!request.signal.aborted) setFailed(true);
      },
    );
    return () => request.abort();
  }, [courseId, attempt]);

  if (failed)
    return (
      <div className="space-y-2 p-4">
        <p role="alert" className="text-sm">
          Không thể tải mục lục khóa học.
        </p>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            setFailed(false);
            setAttempt(attempt + 1);
          }}
        >
          Thử lại
        </Button>
      </div>
    );
  if (!modules) return <Skeleton className="m-4 h-24" aria-label="Đang tải mục lục" />;
  return <CourseOutline courseId={courseId} modules={modules} showProgress={showProgress} />;
}
