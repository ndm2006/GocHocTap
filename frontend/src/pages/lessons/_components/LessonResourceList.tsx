import { tabSessionUrl } from '@/lib/tab-session';
import { useEffect, useId, useState } from 'react';
import { Download, FileText, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { isHosted } from '@/lib/demo';
import { resourceExtensions, uploadError, uploadForm } from '@/lib/file-upload';
import type { FileDto } from '@/types/file';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const maxResourceSize = isHosted ? 128 * 1024 : 50 * 1024 * 1024;
const resourceSizeLabel = isHosted ? '128 KB' : '50 MB';

export function LessonResourceList({
  resourceUrl,
  editable = false,
}: {
  resourceUrl: string;
  editable?: boolean;
}) {
  const inputId = useId();
  const [resources, setResources] = useState<FileDto[]>([]);
  const [loadFailed, setLoadFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const abort = new AbortController();
    api.get<FileDto[]>(resourceUrl, { signal: abort.signal }).then(
      ({ data }) => {
        if (!abort.signal.aborted) {
          setResources(data);
          setLoadFailed(false);
          setLoaded(true);
        }
      },
      () => {
        if (!abort.signal.aborted) setLoadFailed(true);
      },
    );
    return () => abort.abort();
  }, [resourceUrl]);

  const handleFile = async (file: File) => {
    if (file.size > maxResourceSize) {
      toast.error(`Tài liệu tối đa ${resourceSizeLabel}.`);
      return;
    }

    setBusy(true);
    let upload: FileDto | undefined;
    try {
      const { data } = await api.post<FileDto>('/api/files/upload', uploadForm(file));
      upload = data;
      await api.post(resourceUrl, { fileId: data.id });
      setResources((current) => [...current.filter(({ id }) => id !== data.id), data]);
      toast.success('Đã đính kèm tài liệu.');
    } catch (error) {
      if (upload) await api.delete('/api/files/' + upload.id).catch(() => {});
      toast.error(uploadError(error, 'Không thể đính kèm tài liệu.'));
    } finally {
      setBusy(false);
    }
  };

  const removeResource = async (id: string) => {
    setBusy(true);
    try {
      await api.delete(resourceUrl + '/' + id);
      setResources((current) => current.filter((file) => file.id !== id));
      toast.success('Đã gỡ tài liệu.');
    } catch {
      toast.error('Không thể gỡ tài liệu.');
    } finally {
      setBusy(false);
    }
  };

  if (!editable && !resources.length && !loadFailed) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText aria-hidden="true" className="size-5" />
          Tài liệu đính kèm
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {editable && (
          <div className="space-y-2">
            <Label htmlFor={inputId}>Đính kèm tệp</Label>
            <p className="text-sm text-muted-foreground">
              PDF, TXT, ZIP, PNG, JPEG, WebP hoặc GIF. Tối đa {resourceSizeLabel}.
            </p>
            <Input
              id={inputId}
              type="file"
              className="w-full max-w-72 cursor-pointer"
              accept={resourceExtensions}
              disabled={busy || !loaded}
              onChange={(event) => {
                const file = event.currentTarget.files?.[0];
                event.currentTarget.value = '';
                if (file) void handleFile(file);
              }}
            />
          </div>
        )}
        {loadFailed && <p role="status">Không thể tải danh sách tài liệu.</p>}
        {resources.length > 0 && (
          <ul className="space-y-2">
            {resources.map((file) => (
              <li key={file.id} className="flex flex-wrap items-center gap-2 rounded-lg border p-3">
                <span className="mr-auto min-w-0 break-all text-sm">{file.originalName}</span>
                <Button variant="outline" size="sm" asChild>
                  <a href={tabSessionUrl(file.url)} download>
                    <Download aria-hidden="true" /> Tải xuống
                  </a>
                </Button>
                {editable && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    disabled={busy}
                    aria-label={`Gỡ ${file.originalName}`}
                    onClick={() => removeResource(file.id)}
                  >
                    <Trash2 aria-hidden="true" />
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
