import { lazy, Suspense } from 'react';

const RichTextViewer = lazy(() =>
  import('@/components/rich-text-editor/RichTextViewer').then(({ RichTextViewer }) => ({
    default: RichTextViewer,
  })),
);

const sourceLink =
  /^\[(.+)\]\((https:\/\/fossbk-spec\.github\.io\/ktpmud-book\/[\w-]+(?:#[^\s)]*)?)\)$/;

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
                      target="_blank"
                      rel="noreferrer"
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
