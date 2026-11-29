import { VideoOff } from 'lucide-react';
import { extractEmbed } from '@/lib/lesson-video';
import type { LessonDetailDto } from '@/types';

export function VideoLessonViewer({ video }: { video: LessonDetailDto['video'] }) {
  const embedUrl = video && extractEmbed(video.providerValue, video.provider)?.embedUrl;
  if (!embedUrl) {
    return (
      <div className="flex min-h-48 flex-col items-center justify-center gap-3 rounded-xl border border-dashed bg-muted/30 p-6 text-center">
        <VideoOff aria-hidden="true" className="h-8 w-8 text-muted-foreground" />
        <p className="text-muted-foreground">Bài học này chưa có liên kết video.</p>
      </div>
    );
  }

  return (
    <div className="aspect-video w-full overflow-hidden rounded-xl bg-black">
      <iframe
        src={embedUrl}
        title="Video bài giảng"
        className="h-full w-full"
        allow="encrypted-media; picture-in-picture"
        referrerPolicy="strict-origin-when-cross-origin"
        allowFullScreen
      />
    </div>
  );
}
