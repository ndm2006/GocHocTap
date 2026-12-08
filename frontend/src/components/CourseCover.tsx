import { tabSessionUrl } from '@/lib/tab-session';
import {
  Activity,
  BookOpen,
  Boxes,
  Braces,
  ClipboardCheck,
  Database,
  GitBranch,
  Layers,
  ListChecks,
  Puzzle,
  ShieldCheck,
  Smartphone,
  Sparkles,
  TableProperties,
  Wallet,
} from 'lucide-react';
import { useState } from 'react';
import type { CourseDto } from '@/types';
import { isDemo } from '@/lib/demo';

const styles = [
  ['#173c68', '#99e1ff', GitBranch],
  ['#36346a', '#d1c5ff', ClipboardCheck],
  ['#164c46', '#a7f3d0', Braces],
  ['#57356b', '#f3c9ff', Puzzle],
  ['#653b22', '#ffdb9e', ListChecks],
  ['#17475d', '#a6e7fa', Boxes],
  ['#29476e', '#bad9ff', Activity],
  ['#41502d', '#d7eea7', Database],
  ['#593555', '#ffc9eb', Sparkles],
  ['#23466a', '#b9dffc', Layers],
  ['#683936', '#ffd2c6', ShieldCheck],
  ['#334078', '#d0d8ff', Smartphone],
] as const;

export function CourseCover({
  course: { id, chapterNumber, sampleCatalogPosition, shortTitle, thumbnailUrl },
  compact = false,
}: {
  course: Pick<
    CourseDto,
    'id' | 'chapterNumber' | 'sampleCatalogPosition' | 'shortTitle' | 'thumbnailUrl'
  >;
  compact?: boolean;
}) {
  const [failedUrl, setFailedUrl] = useState<string>();
  if (thumbnailUrl && thumbnailUrl !== failedUrl) {
    return (
      <img
        src={tabSessionUrl(thumbnailUrl)}
        alt=""
        onError={() => setFailedUrl(thumbnailUrl)}
        className={
          compact ? 'aspect-square w-full object-cover' : 'aspect-video w-full object-cover'
        }
      />
    );
  }
  const sampleNumber =
    sampleCatalogPosition ??
    (isDemo && /^demo-course-\d+$/.test(id) ? Number(id.split('-').at(-1)) : 0);
  if (compact) {
    const styleIndex = (sampleNumber || chapterNumber || 1) - 1;
    const [background, color, TopicIcon] = styles[styleIndex % styles.length] ?? styles[0];
    const Icon = sampleNumber === 1 ? TableProperties : sampleNumber === 2 ? Wallet : TopicIcon;
    return (
      <div
        aria-hidden="true"
        className="grid aspect-square place-items-center"
        style={{ background, color }}
      >
        <Icon className="size-1/2" strokeWidth={1.4} />
      </div>
    );
  }
  if (sampleNumber) {
    const first = sampleNumber === 1;
    const second = sampleNumber === 2;
    const [background, accent, TopicIcon] = styles[(sampleNumber - 1) % styles.length];
    const Icon = first ? TableProperties : second ? Wallet : TopicIcon;
    return (
      <div
        className={
          '@container relative flex aspect-[2.4] items-center overflow-hidden px-[7%] text-white ' +
          (first
            ? 'bg-linear-to-br from-[#104653] to-[#147973]'
            : second
              ? 'bg-linear-to-br from-[#3b2859] to-[#6b4588]'
              : '')
        }
        style={sampleNumber > 2 ? { backgroundColor: background, color: accent } : undefined}
      >
        <span className="relative z-10 max-w-[70%] text-[clamp(1.15rem,6cqw,2.2rem)] font-bold leading-tight">
          {shortTitle}
        </span>
        <div
          aria-hidden="true"
          className="absolute -right-[3%] -top-[20%] aspect-square w-[45%] rounded-full border border-white/30 bg-white/5"
        />
        <div
          aria-hidden="true"
          className="absolute right-[8%] grid size-[23cqw] rotate-9 place-items-center rounded-[20%] border border-white/40 bg-white/10 text-white"
        >
          <Icon className="size-1/2" strokeWidth={1.35} />
        </div>
      </div>
    );
  }
  const style = chapterNumber ? styles[chapterNumber - 1] : undefined;
  if (!style || !shortTitle) {
    return (
      <div className="relative grid aspect-video place-items-center overflow-hidden bg-[#173c68] text-[#b7e8ff]">
        <div
          aria-hidden="true"
          className="absolute size-2/3 rounded-full border border-current opacity-20"
        />
        <div
          aria-hidden="true"
          className="absolute size-5/6 rounded-full border border-current opacity-15"
        />
        <BookOpen aria-hidden="true" className="relative size-1/4" strokeWidth={1.4} />
      </div>
    );
  }
  const [background, accent, Icon] = style;
  return (
    <div
      className="@container relative flex aspect-video items-center overflow-hidden px-[7%] text-white"
      style={{ backgroundColor: background }}
    >
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-20"
        viewBox="0 0 320 180"
        preserveAspectRatio="none"
      >
        <path d="M174 180 319 6M207 180 320 45M243 180 320 88" fill="none" stroke={accent} />
        <circle cx="271" cy="90" r="53" fill="none" stroke={accent} />
        <circle cx="271" cy="90" r="72" fill="none" stroke={accent} />
      </svg>
      <div className="relative z-10 w-[73%]">
        <p
          className="mb-2 text-xs font-bold tracking-wider @min-[300px]:text-sm"
          style={{ color: accent }}
        >
          Chương {String(chapterNumber).padStart(2, '0')}
        </p>
        <p className="text-[clamp(1rem,7cqw,2.35rem)] leading-tight font-bold break-words">
          {shortTitle}
        </p>
      </div>
      <Icon
        aria-hidden="true"
        className="absolute right-[7%] top-1/2 size-[15%] -translate-y-1/2 opacity-85"
        style={{ color: accent }}
      />
    </div>
  );
}
