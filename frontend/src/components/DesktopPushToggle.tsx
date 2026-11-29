import { Bell, BellOff } from 'lucide-react';
import { DropdownMenu } from 'radix-ui';
import { Switch } from '@/components/ui/switch';
import { useDesktopPush } from '@/contexts/DesktopPushContext';

export function DesktopPushToggle({ menu = false }: { menu?: boolean }) {
  const push = useDesktopPush();
  if (!push) return null;

  const Icon = push.enabled ? Bell : BellOff;
  const disabled = push.pending || push.unavailable;
  const control = (
    <Switch
      role={menu ? 'menuitemcheckbox' : 'switch'}
      checked={push.enabled}
      disabled={disabled}
      onCheckedChange={push.toggle}
      aria-label="Thông báo máy tính"
    />
  );

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 rounded-lg border p-3 text-sm">
        <span className="flex min-w-0 items-center gap-2 font-medium">
          <Icon className="size-4 shrink-0" aria-hidden="true" />
          Thông báo máy tính
        </span>
        <span className="ml-auto flex shrink-0 items-center gap-2">
          <span className="text-xs text-muted-foreground" aria-hidden="true">
            {push.pending ? 'Đang xử lý…' : push.enabled ? 'Đang bật' : 'Đã tắt'}
          </span>
          {menu ? (
            <DropdownMenu.Item
              asChild
              disabled={disabled}
              onSelect={(event) => event.preventDefault()}
            >
              {control}
            </DropdownMenu.Item>
          ) : (
            control
          )}
        </span>
      </div>
      {push.hint && <p className="text-xs text-muted-foreground">{push.hint}</p>}
    </div>
  );
}
