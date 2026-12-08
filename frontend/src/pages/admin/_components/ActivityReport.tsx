import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

type Report = {
  learners: number;
  actions: number;
  courses: number;
  daily: { day: string; count: number }[];
};
const dayMs = 86400000;

function today() {
  return new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
}

function range(days: number) {
  const to = today();
  const from = new Date(Date.parse(to) - (days - 1) * dayMs).toISOString().slice(0, 10);
  return { from, to };
}

function format(day: string) {
  return day.split('-').reverse().join('/');
}

export function ActivityReport() {
  const [dates, setDates] = useState(() => range(7));
  const [excludeSimulated, setExcludeSimulated] = useState(true);
  const [outcome, setOutcome] = useState<{ key: string; report?: Report }>();
  const { from, to } = dates;
  const key = [from, to, excludeSimulated].join(':');
  const valid = !!from && !!to && from <= to && Date.parse(to) - Date.parse(from) <= 365 * dayMs;
  useEffect(() => {
    if (!valid) return;
    const request = new AbortController();
    api
      .get<Report>('/api/admin/activity', {
        params: { from, to, excludeSimulated },
        signal: request.signal,
      })
      .then(
        ({ data }) => {
          if (!request.signal.aborted) setOutcome({ key, report: data });
        },
        () => {
          if (!request.signal.aborted) setOutcome({ key });
        },
      );
    return () => request.abort();
  }, [from, to, excludeSimulated, key, valid]);

  const result = outcome?.key === key ? outcome : undefined;
  const report = result?.report;
  const max = Math.max(1, ...(report?.daily.map(({ count }) => count) ?? []));
  return (
    <section className="space-y-4 rounded-xl border bg-card p-4 sm:p-5">
      <div>
        <h2 className="text-lg font-semibold">Báo cáo hoạt động học tập</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Một học viên được tính một lần trong kỳ nếu có hoạt động hoàn thành bài học, nộp quiz hoặc
          nộp bài thực hành. Lượt đăng nhập không được tính.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {[7, 14, 30].map((days) => {
          const choice = range(days);
          const selected = from === choice.from && to === choice.to;
          return (
            <Button
              key={days}
              type="button"
              size="sm"
              aria-pressed={selected}
              variant={selected ? 'default' : 'outline'}
              onClick={() => setDates(choice)}
            >
              {days} ngày
            </Button>
          );
        })}
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <label className="grid min-w-0 gap-1 text-sm">
          Từ ngày
          <Input
            type="date"
            value={from}
            onChange={(event) => setDates({ from: event.target.value, to })}
          />
        </label>
        <label className="grid min-w-0 gap-1 text-sm">
          Đến ngày
          <Input
            type="date"
            value={to}
            onChange={(event) => setDates({ from, to: event.target.value })}
          />
        </label>
        <label className="flex min-h-9 items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={excludeSimulated}
            onChange={(event) => setExcludeSimulated(event.target.checked)}
          />
          Loại hồ sơ mô phỏng
        </label>
      </div>
      {!valid ? (
        <p role="alert" className="text-sm text-destructive">
          Chọn khoảng tối đa 366 ngày với ngày kết thúc từ ngày bắt đầu trở đi.
        </p>
      ) : (
        <>
          <p className="text-sm text-muted-foreground" role="status">
            {format(from)} – {format(to)} (UTC+7) ·{' '}
            {excludeSimulated ? 'Đã loại hồ sơ mô phỏng' : 'Bao gồm hồ sơ mô phỏng'}
          </p>
          {!result ? (
            <p role="status">Đang tải báo cáo…</p>
          ) : !report ? (
            <p role="alert" className="text-sm text-destructive">
              Không thể tải báo cáo hoạt động.
            </p>
          ) : (
            <>
              <dl className="grid gap-2 sm:grid-cols-3">
                {(
                  [
                    ['Học viên hoạt động', report.learners],
                    ['Lượt hoạt động đủ điều kiện', report.actions],
                    ['Khóa có hoạt động', report.courses],
                  ] as const
                ).map(([label, value]) => (
                  <div key={label} className="rounded-lg border bg-muted/40 p-3">
                    <dt className="text-sm">{label}</dt>
                    <dd className="text-2xl font-semibold tabular-nums">{value}</dd>
                  </div>
                ))}
              </dl>
              {!report.actions ? (
                <p className="text-sm text-muted-foreground">
                  Không có hoạt động đủ điều kiện trong phạm vi này.
                </p>
              ) : (
                <div>
                  <h3 className="font-medium">Học viên hoạt động theo ngày</h3>
                  <div className="overflow-x-auto">
                    <div
                      className="mt-2 flex h-24 items-end gap-0.5 border-b"
                      style={{ minWidth: report.daily.length * 5 }}
                      aria-hidden="true"
                    >
                      {report.daily.map(({ day, count }) => (
                        <div
                          title={format(day) + ' · ' + count + ' học viên'}
                          key={day}
                          className="min-w-0 flex-1 rounded-t bg-teal-600"
                          style={{ height: (count / max) * 100 + '%' }}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              )}
              <details>
                <summary className="cursor-pointer text-sm font-medium text-primary">
                  Xem số liệu theo ngày
                </summary>
                <div className="mt-2 max-h-56 overflow-y-auto">
                  <table className="w-full text-sm" aria-label="Số học viên hoạt động từng ngày">
                    <thead>
                      <tr>
                        <th scope="col" className="py-1 text-left">
                          Ngày
                        </th>
                        <th scope="col" className="py-1 text-right">
                          Học viên hoạt động
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {report.daily.map(({ day, count }) => (
                        <tr key={day} className="border-t">
                          <th scope="row" className="py-1 text-left font-normal">
                            {format(day)}
                          </th>
                          <td className="py-1 text-right tabular-nums">{count}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </details>
            </>
          )}
        </>
      )}
    </section>
  );
}
