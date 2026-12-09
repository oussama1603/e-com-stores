import { getLanguage, type StoreStatus } from '@multistore/shared';
import { Badge } from '@/components/ui/Badge';

export function StoreStatusBadge({ status }: { status: StoreStatus }) {
  return status === 'ACTIVE' ? (
    <Badge tone="brand" dot>
      Active
    </Badge>
  ) : (
    <Badge tone="gray" dot>
      Inactive
    </Badge>
  );
}

export function LanguageBadge({ language }: { language: string }) {
  const info = getLanguage(language);
  return (
    <Badge tone="outline">
      {info.name}
      {info.dir === 'rtl' ? <span className="text-slate-400">RTL</span> : null}
    </Badge>
  );
}
