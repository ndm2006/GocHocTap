import { Bell, BellOff } from 'lucide-react';
import { DropdownMenuCheckboxItem } from '@/components/ui/dropdown-menu';
import { Switch } from '@/components/ui/switch';
import { useDesktopPush } from '@/contexts/DesktopPushContext';

export function DesktopPushToggle({ menu = false }: { menu?: boolean }) {
  const push = useDesktopPush();
  if (!push) return null;
  const Icon = push.enabled ? Bell : BellOff;
  if (menu)
    return (
      <>
        <DropdownMenuCheckboxItem
          checked={push.enabled}
          disabled={push.pending || push.unavailable}
          onSelect={(event) => {
            event.preventDefault();
            push.toggle();
          }}
          className="gap-2"
        >
          <Icon className="size-4" aria-hidden="true" />
          <span>Thông báo máy tính</span>
          <span className="ml-auto">{push.enabled ? 'Đang bật' : 'Đã tắt'}</span>
        </DropdownMenuCheckboxItem>
        {push.hint && <p className="px-3 pt-2 text-xs text-muted-foreground">{push.hint}</p>}
      </>
    );
  return (
    <div className="space-y-2">
      <label className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="flex items-center gap-2 font-medium">
          <Icon className="size-4" aria-hidden="true" /> Thông báo máy tính
        </span>
        <span className="flex items-center gap-2">
          <span>{push.enabled ? 'Đang bật' : 'Đã tắt'}</span>
          <Switch
            checked={push.enabled}
            disabled={push.pending || push.unavailable}
            onCheckedChange={push.toggle}
            aria-label="Thông báo máy tính"
          />
        </span>
      </label>
      {push.hint && <p className="text-xs text-muted-foreground">{push.hint}</p>}
    </div>
  );
}
