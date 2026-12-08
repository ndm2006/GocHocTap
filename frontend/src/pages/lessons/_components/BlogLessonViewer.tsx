import { lazy, Suspense } from 'react';

const RichTextViewer = lazy(() =>
  import('@/components/rich-text-editor/RichTextViewer').then(({ RichTextViewer }) => ({
    default: RichTextViewer,
  })),
);

const sourceLink = /^\[(.+)\]\((https:\/\/[^\s)<>]+|\/materials\/[\w.-]+)\)$/;

function LessonChart({ data }: { data: string[] }) {
  const [title, ...rows] = data;
  const entries = rows
    .map((row) => {
      const [label, value] = row.split('|');
      return { label, value: Number(value) };
    })
    .filter(({ label, value }) => label && Number.isFinite(value) && value >= 0);
  if (!entries.length) return null;
  const max = Math.max(1, ...entries.map(({ value }) => value));
  return (
    <figure className="space-y-3 rounded-xl border bg-muted/40 p-4 sm:p-5">
      <figcaption className="font-semibold">{title}</figcaption>
      <ul className="space-y-3">
        {entries.map(({ label, value }, index) => (
          <li key={index}>
            <div className="mb-1 flex justify-between gap-3 text-sm">
              <span>{label}</span>
              <span className="font-medium tabular-nums">{value.toLocaleString('vi-VN')}</span>
            </div>
            <div aria-hidden="true" className="h-2.5 rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-teal-700 dark:bg-teal-400"
                style={{ width: (value * 100) / max + '%' }}
              />
            </div>
          </li>
        ))}
      </ul>
    </figure>
  );
}

function cells(row: string) {
  return row
    .slice(1, -1)
    .split('|')
    .map((cell) => cell.trim());
}

export function BlogLessonViewer({
  content,
  structured = false,
  richText = false,
}: {
  content: string;
  structured?: boolean;
  richText?: boolean;
}) {
  if (richText) {
    return (
      <Suspense fallback={<p>Đang tải nội dung…</p>}>
        <RichTextViewer htmlContent={content} emptyMessage="Bài học này chưa có nội dung." />
      </Suspense>
    );
  }
  if (!structured)
    return <p className="whitespace-pre-wrap break-words leading-relaxed">{content}</p>;

  return (
    <article className="min-w-0 max-w-4xl space-y-4 break-words leading-relaxed">
      {content
        .trim()
        .split(/(```\w*\r?\n[\s\S]*?\r?\n```)/)
        .flatMap((part, index) => (index % 2 ? [part] : part.trim().split(/\r?\n(?:\s*\r?\n)+/)))
        .filter(Boolean)
        .map((block, blockIndex) => {
          const lines = block.split(/\r?\n/);
          if (lines[0] === '```chart' && lines.at(-1) === '```') {
            return <LessonChart key={blockIndex} data={lines.slice(1, -1)} />;
          }
          if (/^```\w*$/.test(lines[0]) && lines.at(-1) === '```') {
            return (
              <pre
                key={blockIndex}
                className="overflow-x-auto rounded-lg border bg-muted p-4 text-sm"
              >
                <code>{lines.slice(1, -1).join('\n')}</code>
              </pre>
            );
          }
          if (
            lines.length >= 3 &&
            lines.every((line) => line.startsWith('|') && line.endsWith('|')) &&
            cells(lines[1]).every((cell) => /^:?-{3,}:?$/.test(cell))
          ) {
            return (
              <div key={blockIndex} className="overflow-x-auto rounded-lg border">
                <table className="w-full text-left text-sm">
                  <thead className="bg-muted">
                    <tr>
                      {cells(lines[0]).map((label, index) => (
                        <th key={index} scope="col" className="p-3">
                          {label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {lines.slice(2).map((row, rowIndex) => (
                      <tr key={rowIndex} className="border-t">
                        {cells(row).map((value, index) => (
                          <td key={index} className="p-3 align-top">
                            {value}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          }
          if (lines.every((line) => line.startsWith('- '))) {
            return (
              <ul key={blockIndex} className="list-disc space-y-1 pl-6">
                {lines.map((line, index) => (
                  <li key={index}>{line.slice(2)}</li>
                ))}
              </ul>
            );
          }
          return (
            <div key={blockIndex} className="space-y-1">
              {lines.map((line, index) => {
                if (line.startsWith('### '))
                  return (
                    <h2 key={index} className="text-lg font-semibold">
                      {line.slice(4)}
                    </h2>
                  );
                const match = line.match(sourceLink);
                if (match) {
                  return (
                    <a
                      key={index}
                      className="block w-fit text-primary underline underline-offset-4"
                      href={match[2]}
                      target={match[2].startsWith('/') ? undefined : '_blank'}
                      rel={match[2].startsWith('/') ? undefined : 'noreferrer'}
                      download={match[2].startsWith('/') || undefined}
                    >
                      {match[1]}
                    </a>
                  );
                }
                return <p key={index}>{line}</p>;
              })}
            </div>
          );
        })}
    </article>
  );
}
