import { useId, useState } from 'react';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { thumbnailExtensions, uploadError, uploadForm } from '@/lib/file-upload';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { CourseCover } from '@/components/CourseCover';
import { isHosted } from '@/lib/demo';

const maxThumbnailSize = isHosted ? 128 * 1024 : 5 * 1024 * 1024;
const thumbnailSizeLabel = isHosted ? '128 KB' : '5 MB';
import type { CourseDto } from '@/types';

export function ThumbnailUpload({
  course,
  onChange,
}: {
  course: CourseDto;
  onChange: (url: string | null) => void;
}) {
  const inputId = useId();
  const [uploading, setUploading] = useState(false);
  const path = '/api/courses/' + course.id + '/thumbnail';

  const handleFile = async (file: File) => {
    if (file.size > maxThumbnailSize) {
      toast.error(`Ảnh bìa tối đa ${thumbnailSizeLabel}.`);
      return;
    }
    setUploading(true);
    try {
      const { data } = await api.put<{ thumbnailUrl: string }>(path, uploadForm(file));
      onChange(data.thumbnailUrl);
      toast.success('Đã cập nhật ảnh bìa khóa học.');
    } catch (error) {
      toast.error(uploadError(error, 'Không thể tải ảnh bìa lên.'));
    } finally {
      setUploading(false);
    }
  };

  const removeThumbnail = async () => {
    setUploading(true);
    try {
      await api.delete(path);
      onChange(null);
      toast.success('Đã khôi phục ảnh bìa mặc định.');
    } catch {
      toast.error('Không thể gỡ ảnh bìa.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <section className="grid items-center gap-4 rounded-xl border bg-card p-4 sm:grid-cols-[10rem_1fr]">
      <div className="overflow-hidden rounded-lg">
        <CourseCover course={course} />
      </div>
      <div className="min-w-0 space-y-2">
        <Label htmlFor={inputId}>Ảnh bìa khóa học</Label>
        <p className="text-sm text-muted-foreground">
          PNG, JPEG, WebP hoặc GIF. Tối đa {thumbnailSizeLabel}.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <Input
            id={inputId}
            type="file"
            className="w-full max-w-72 cursor-pointer"
            accept={thumbnailExtensions}
            disabled={uploading}
            onChange={(event) => {
              const file = event.currentTarget.files?.[0];
              event.currentTarget.value = '';
              if (file) void handleFile(file);
            }}
          />
          {course.thumbnailUrl && (
            <Button type="button" variant="outline" disabled={uploading} onClick={removeThumbnail}>
              Dùng bìa mặc định
            </Button>
          )}
        </div>
        {uploading && (
          <p role="status" className="text-sm text-muted-foreground">
            Đang cập nhật ảnh bìa…
          </p>
        )}
      </div>
    </section>
  );
}
