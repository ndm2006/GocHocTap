import { lazy, Suspense, useState } from 'react';
import type { LessonDetailDto } from '@/types';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

const RichTextEditor = lazy(() =>
  import('@/components/rich-text-editor').then(({ RichTextEditor }) => ({
    default: RichTextEditor,
  })),
);

export function BlogLessonForm({
  lesson,
  onChange,
}: {
  lesson: LessonDetailDto;
  onChange: (content: string, richText: boolean) => void;
}) {
  const [initialHtml, setInitialHtml] = useState<string | null>(
    lesson.blog?.richText ? lesson.blog.content : null,
  );
  const [plainText, setPlainText] = useState(lesson.blog?.content ?? '');

  function enableRichText() {
    const paragraphs = plainText.split(/\r?\n/).map((line) => {
      const paragraph = document.createElement('p');
      paragraph.textContent = line;
      return paragraph.outerHTML;
    });
    const html = paragraphs.join('');
    setInitialHtml(html);
    onChange(html, true);
  }

  return (
    <div className="space-y-4">
      {initialHtml === null ? (
        <>
          <Label htmlFor="lesson-content">Nội dung bài học</Label>
          <Textarea
            id="lesson-content"
            rows={12}
            value={plainText}
            onChange={(event) => {
              setPlainText(event.target.value);
              onChange(event.target.value, false);
            }}
          />
          <Button type="button" variant="outline" onClick={enableRichText}>
            Chuyển sang soạn định dạng
          </Button>
          <p className="text-sm text-muted-foreground">
            Chuyển sang định dạng sẽ giữ văn bản. Bảng và cú pháp giáo trình sẽ trở thành văn bản
            thường.
          </p>
        </>
      ) : (
        <>
          <h2 className="text-xl font-semibold">Nội dung bài viết</h2>
          <p className="text-sm text-muted-foreground">
            Gõ <kbd className="rounded bg-muted px-1 font-mono">/</kbd> để chèn khối mã, công thức
            hoặc bảng.
          </p>
          <div className="min-w-0 rounded-lg border border-border">
            <Suspense fallback={<p className="p-4">Đang tải trình soạn thảo…</p>}>
              <RichTextEditor initialHtml={initialHtml} onChange={(html) => onChange(html, true)} />
            </Suspense>
          </div>
        </>
      )}
    </div>
  );
}
