import { useId, useState } from 'react';
import { Button } from '@/components/ui/button';
import type { LessonSelfCheck } from '@/types/course';

export function SelfCheck({ check, index }: { check: LessonSelfCheck; index: number }) {
  const group = useId();
  const [selected, setSelected] = useState<number>();
  const [checked, setChecked] = useState(false);
  return (
    <form
      className="space-y-3 rounded-xl border bg-card p-4 sm:p-5"
      onSubmit={(event) => {
        event.preventDefault();
        if (selected !== undefined) setChecked(true);
      }}
    >
      <p className="text-sm font-semibold text-primary">Tự kiểm tra {index + 1}</p>
      <fieldset disabled={checked} className="space-y-2">
        <legend className="mb-2 font-semibold">{check.prompt}</legend>
        {check.options.map((option, index) => (
          <label
            key={index}
            className="flex items-center gap-3 rounded-lg border p-3 has-checked:border-primary has-checked:bg-primary/5"
          >
            <input
              type="radio"
              name={group}
              checked={selected === index}
              onChange={() => setSelected(index)}
            />
            <span>{option}</span>
            {checked && check.correct === index && (
              <span className="ml-auto text-sm font-medium text-primary">Đáp án đúng</span>
            )}
          </label>
        ))}
      </fieldset>
      <div aria-live="polite">
        {checked && (
          <div
            className={`rounded-lg p-3 ${selected === check.correct ? 'bg-teal-500/10' : 'bg-amber-500/10'}`}
          >
            <p className="font-semibold">
              {selected === check.correct ? 'Chính xác' : 'Chưa chính xác'}
            </p>
            <p>{check.explanation}</p>
          </div>
        )}
      </div>
      {checked ? (
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            setSelected(undefined);
            setChecked(false);
          }}
        >
          Thử lại
        </Button>
      ) : (
        <Button type="submit" disabled={selected === undefined}>
          Kiểm tra đáp án
        </Button>
      )}
    </form>
  );
}
