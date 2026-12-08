import type { LucideIcon } from 'lucide-react';

const colors = {
  teal: 'bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-200',
  blue: 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-200',
  amber: 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200',
  purple: 'bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-200',
};

export function DashboardMetrics({
  items,
}: {
  items: { label: string; value: string | number; icon: LucideIcon; color: keyof typeof colors }[];
}) {
  return (
    <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {items.map(({ label, value, icon: Icon, color }) => (
        <div
          key={label}
          className="flex min-w-0 flex-col gap-3 rounded-xl border bg-card p-4 shadow-xs"
        >
          <span className={'grid size-9 place-items-center rounded-lg ' + colors[color]}>
            <Icon aria-hidden="true" size={18} />
          </span>
          <div>
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd className="mt-1 text-2xl font-semibold tabular-nums">{value}</dd>
          </div>
        </div>
      ))}
    </dl>
  );
}
