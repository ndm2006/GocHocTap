import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { CreateQuestionRequest, TestQuestionDto } from '@/types';

export function TestQuestionItem({
  question,
  onSave,
  onDelete,
}: {
  question?: TestQuestionDto;
  onSave: (request: CreateQuestionRequest) => Promise<boolean>;
  onDelete?: () => Promise<void>;
}) {
  const [statement, setStatement] = useState(question?.statement ?? '');
  const [choices, setChoices] = useState(question?.choices ?? ['', '', '', '']);
  const [correctChoice, setCorrectChoice] = useState(question?.correctChoice ?? 0);
  const [saving, setSaving] = useState(false);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    try {
      const saved = await onSave({
        statement: statement.trim(),
        choices: choices.map((choice) => choice.trim()),
        correctChoice,
      });
      if (saved && !question) {
        setStatement('');
        setChoices(['', '', '', '']);
        setCorrectChoice(0);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="space-y-3 rounded-lg border p-4" onSubmit={submit}>
      <Label htmlFor={'question-' + (question?.id ?? 'new')}>
        {question ? 'Nội dung câu hỏi' : 'Câu hỏi mới'}
      </Label>
      <Input
        id={'question-' + (question?.id ?? 'new')}
        value={statement}
        onChange={(event) => setStatement(event.target.value)}
        required
      />
      <fieldset className="space-y-2">
        <legend className="mb-2 text-sm">Chọn đáp án đúng</legend>
        {choices.map((choice, index) => (
          <div key={index} className="flex items-center gap-3">
            <input
              type="radio"
              name={'correct-' + (question?.id ?? 'new')}
              aria-label={'Đáp án đúng ' + (index + 1)}
              checked={correctChoice === index}
              onChange={() => setCorrectChoice(index)}
            />
            <Input
              aria-label={'Lựa chọn ' + (index + 1)}
              value={choice}
              required
              onChange={(event) =>
                setChoices((current) =>
                  current.map((value, i) => (i === index ? event.target.value : value)),
                )
              }
            />
          </div>
        ))}
      </fieldset>
      <div className="flex gap-2">
        <Button type="submit" disabled={saving}>
          {question ? 'Lưu câu hỏi' : 'Thêm câu hỏi'}
        </Button>
        {onDelete && (
          <Button type="button" variant="outline" disabled={saving} onClick={onDelete}>
            Xóa câu hỏi
          </Button>
        )}
      </div>
    </form>
  );
}
