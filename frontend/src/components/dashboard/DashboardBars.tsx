const tones = {
  slate: 'bg-slate-500',
  sky: 'bg-sky-600 dark:bg-sky-400',
  teal: 'bg-teal-600 dark:bg-teal-400',
  amber: 'bg-amber-600 dark:bg-amber-400',
};

export function DashboardBars({
  total,
  rows,
  active,
  onSelect,
}: {
  total: number;
  rows: { id: string; label: string; value: number; tone: keyof typeof tones }[];
  active?: string;
  onSelect?: (id: string) => void;
}) {
  return (
    <ul className="space-y-1">
      {rows.map(({ id, label, value, tone }) => {
        const percent = total > 0 ? Math.round((100 * value) / total) : 0;
        const content = (
          <>
            <span className="flex items-start justify-between gap-2">
              <span>{label}</span>
              <span className="shrink-0 font-semibold tabular-nums">
                {value}/{total}{' '}
                <span className="font-normal text-muted-foreground">· {percent}%</span>
              </span>
            </span>
            <span aria-hidden="true" className="block h-2 overflow-hidden rounded-full bg-muted">
              <span
                className={`block h-full rounded-full ${tones[tone]}`}
                style={{ width: `${percent}%` }}
              />
            </span>
          </>
        );
        const classes = 'grid w-full gap-2 rounded-lg px-2 py-2.5 text-left text-sm';
        return (
          <li key={id}>
            {onSelect ? (
              <button
                type="button"
                aria-pressed={active === id}
                onClick={() => onSelect(id)}
                className={`${classes} hover:bg-muted/70 aria-pressed:bg-muted`}
              >
                {content}
              </button>
            ) : (
              <div className={classes}>{content}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
