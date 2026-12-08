import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import type { LessonSelfCheck } from '@/types/course';

export function SelfCheckEditor({
  checks,
  onChange,
}: {
  checks: LessonSelfCheck[];
  onChange: (checks: LessonSelfCheck[]) => void;
}) {
  function update(index: number, update: Partial<LessonSelfCheck>) {
    onChange(checks.map((item, i) => (i === index ? { ...item, ...update } : item)));
  }
  return (
    <section className="space-y-3 rounded-xl border bg-card p-4">
      <h2 className="text-lg font-semibold">Câu tự kiểm tra</h2>
      <p className="text-sm text-muted-foreground">
        Học viên được thử lại và xem giải thích sau khi kiểm tra đáp án.
      </p>
      {checks.map((check, index) => (
        <fieldset key={index} className="space-y-2 rounded-lg border p-3">
          <legend className="px-1 font-medium">Câu {index + 1}</legend>
          <label className="grid gap-1 text-sm">
            Câu hỏi
            <Input
              value={check.prompt}
              maxLength={500}
              onChange={(event) => update(index, { prompt: event.target.value })}
            />
          </label>
          {check.options.map((option, i) => (
            <label key={i} className="grid gap-1 text-sm">
              Lựa chọn {i + 1}
              <Input
                value={option}
                maxLength={300}
                onChange={(event) => {
                  const options = [...check.options];
                  options[i] = event.target.value;
                  update(index, { options });
                }}
              />
            </label>
          ))}
          <label className="grid gap-1 text-sm">
            Đáp án đúng
            <select
              className="rounded-md border bg-background p-2"
              value={check.correct}
              onChange={(event) => update(index, { correct: Number(event.target.value) })}
            >
              {check.options.map((_, i) => (
                <option key={i} value={i}>
                  Lựa chọn {i + 1}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1 text-sm">
            Giải thích
            <Textarea
              value={check.explanation}
              maxLength={2000}
              onChange={(event) => update(index, { explanation: event.target.value })}
            />
          </label>
          <Button variant="outline" onClick={() => onChange(checks.filter((_, i) => i !== index))}>
            Bỏ câu {index + 1}
          </Button>
        </fieldset>
      ))}
      <Button
        variant="outline"
        disabled={checks.length >= 12}
        onClick={() =>
          onChange([...checks, { prompt: '', options: ['', '', ''], correct: 0, explanation: '' }])
        }
      >
        Thêm câu tự kiểm tra
      </Button>
    </section>
  );
}
