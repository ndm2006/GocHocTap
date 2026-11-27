import type { LessonDetailDto } from '@/types';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

export function BlogLessonForm({
  lesson,
  onChange,
}: {
  lesson: LessonDetailDto;
  onChange: (content: string) => void;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor="lesson-content">Nội dung bài học</Label>
      <Textarea
        key={lesson.id}
        id="lesson-content"
        rows={12}
        defaultValue={lesson.blog?.content ?? ''}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}
