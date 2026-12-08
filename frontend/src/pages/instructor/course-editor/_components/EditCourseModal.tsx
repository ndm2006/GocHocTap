import { useState, useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import type { CourseDto, ApiError } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';

export function EditCourseModal({
  course,
  open,
  onClose,
  onUpdated,
}: {
  course: CourseDto | null;
  open: boolean;
  onClose: () => void;
  onUpdated: (course: CourseDto) => void;
}) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [isPublished, setIsPublished] = useState(false);
  const [requiresApproval, setRequiresApproval] = useState(true);
  const [level, setLevel] = useState('');
  const [minutes, setMinutes] = useState('');
  const [objectives, setObjectives] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (course && open) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setTitle(course.title);
      setDescription(course.description);
      setIsPublished(course.isPublished);
      setLevel(course.suggestedLevel ?? '');
      setMinutes(course.estimatedMinutes?.toString() ?? '');
      setObjectives(course.learningObjectives ?? '');
      setRequiresApproval(course.requiresApproval !== false);
      setErrors({});
    }
  }, [course, open]);

  const submit = async () => {
    if (!course) return;
    setLoading(true);
    setErrors({});
    try {
      const res = await api.patch<CourseDto>(`/api/courses/${course.id}`, {
        title: title.trim(),
        description,
        isPublished,
        requiresApproval,
        suggestedLevel: level,
        estimatedMinutes: Number(minutes),
        learningObjectives: objectives.trim(),
      });
      onUpdated(res.data);
      onClose();
      toast.success('Cập nhật khóa học thành công!');
    } catch (err: unknown) {
      const error = err as { response?: { data?: ApiError } };
      if (error?.response?.data?.errors) {
        setErrors(error.response.data.errors);
      } else {
        toast.error('Cập nhật khóa học thất bại. Vui lòng thử lại.');
      }
    } finally {
      setLoading(false);
    }
  };

  if (!course) return null;

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Cài đặt khóa học</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label htmlFor="edit-course-title">Tên khóa học *</Label>
            <Input
              id="edit-course-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            {errors.title && <p className="mt-1 text-xs text-destructive">{errors.title}</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="edit-course-desc">Mô tả *</Label>
            <Textarea
              id="edit-course-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
            {errors.description && (
              <p className="mt-1 text-xs text-destructive">{errors.description}</p>
            )}
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            <label className="grid gap-1 text-sm">
              Trình độ đề xuất
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value)}
                className="rounded-md border bg-background p-2"
              >
                <option value="">Chưa công bố</option>
                <option value="beginner">Sơ cấp</option>
                <option value="intermediate">Trung cấp</option>
                <option value="advanced">Nâng cao</option>
              </select>
            </label>
            <label className="grid gap-1 text-sm">
              Thời lượng ước tính (phút)
              <Input
                type="number"
                min="1"
                max="100000"
                value={minutes}
                onChange={(e) => setMinutes(e.target.value)}
              />
            </label>
          </div>
          <label className="grid gap-1 text-sm">
            Kết quả học tập (mỗi kết quả một dòng)
            <Textarea
              value={objectives}
              onChange={(e) => setObjectives(e.target.value)}
              maxLength={8000}
            />
          </label>
          <div className="flex items-center justify-between rounded-lg border p-3">
            <div className="space-y-0.5">
              <Label htmlFor="edit-course-published" className="text-base font-medium">
                Xuất bản khóa học
              </Label>
              <p className="text-sm text-muted-foreground">
                Khóa học đã xuất bản sẽ hiển thị cho học viên.
              </p>
            </div>
            <Switch
              id="edit-course-published"
              checked={isPublished}
              onCheckedChange={setIsPublished}
            />
          </div>
          <div className="space-y-2 rounded-lg border p-3">
            <Label htmlFor="edit-course-access" className="text-base font-medium">
              Quyền vào học sau khi xuất bản
            </Label>
            <select
              id="edit-course-access"
              value={requiresApproval ? 'approval' : 'open'}
              onChange={(event) => setRequiresApproval(event.target.value === 'approval')}
              className="w-full rounded-md border bg-background px-3 py-2 text-sm"
            >
              <option value="approval">Giảng viên duyệt ghi danh</option>
              <option value="open">Học công khai</option>
            </select>
            <p className="text-sm text-muted-foreground">
              {requiresApproval
                ? 'Học viên gửi yêu cầu và chờ bạn duyệt trước khi mở bài.'
                : 'Khách có thể xem thông tin khóa học. Khi bắt đầu học, người dùng có thể đăng nhập hoặc chọn chế độ khách.'}
            </p>
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            Hủy
          </Button>
          <Button
            id="btn-submit-edit-course"
            onClick={submit}
            disabled={
              loading ||
              !title.trim() ||
              (minutes !== '' &&
                (!Number.isInteger(Number(minutes)) ||
                  Number(minutes) < 1 ||
                  Number(minutes) > 100000))
            }
          >
            {loading ? <Loader2 size={16} className="animate-spin mr-2" /> : null}
            Lưu thay đổi
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
