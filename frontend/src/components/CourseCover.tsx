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
} from 'lucide-react';
import { useState } from 'react';
import type { CourseDto } from '@/types';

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
  course: { chapterNumber, shortTitle, thumbnailUrl },
}: {
  course: Pick<CourseDto, 'chapterNumber' | 'shortTitle' | 'thumbnailUrl'>;
}) {
  const [failedUrl, setFailedUrl] = useState<string>();
  if (thumbnailUrl && thumbnailUrl !== failedUrl) {
    return (
      <img
        src={thumbnailUrl}
        alt="Ảnh bìa khóa học"
        onError={() => setFailedUrl(thumbnailUrl)}
        className="aspect-video w-full object-cover"
      />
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
