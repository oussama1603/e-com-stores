'use client';

import type { OrderSheetInfo, SheetCapabilities } from '@multistore/shared';
import { ExternalLink, FileSpreadsheet, Link2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { SettingsCard } from '@/components/checkout-settings/SettingsCard';
import { useToast } from '@/components/providers/ToastProvider';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { TextField } from '@/components/ui/TextField';
import { api } from '@/lib/api-client';
import { ApiError, errorMessage } from '@/lib/api-error';
import { formatDate } from '@/lib/format';
import { SheetSetupSteps } from './SheetSetupSteps';

/** Connect, change or remove the Google Sheet that receives the store's orders. */
export function OrderSheetCard({
  storeId,
  sheet,
  capabilities,
}: {
  storeId: string;
  sheet: OrderSheetInfo | null;
  capabilities: SheetCapabilities;
}) {
  const router = useRouter();
  const toast = useToast();
  const [editing, setEditing] = useState(sheet === null);
  const [url, setUrl] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState(false);

  const connect = async () => {
    setSaving(true);
    setError(null);
    try {
      await api.put(`/api/stores/${storeId}/order-sheet`, { url });
      toast.success('Google Sheet connected', 'New orders will appear in the Orders tab.');
      setEditing(false);
      setUrl('');
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? (err.fields?.url?.[0] ?? err.message) : errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <SettingsCard
      title="Orders in Google Sheets"
      description="Optional. Each new order is added as a row: cash on delivery orders when they are placed, card orders once paid."
      action={
        sheet ? (
          <Badge tone="brand" dot>
            Connected
          </Badge>
        ) : (
          <Badge>Off</Badge>
        )
      }
    >
      {!capabilities.available || !capabilities.serviceAccountEmail ? (
        <Alert tone="info">
          Not set up on this server. Add GOOGLE_SERVICE_ACCOUNT_KEY_FILE to backend/.env and restart
          the API (see the README).
        </Alert>
      ) : (
        <div className="flex flex-col gap-5">
          {sheet ? (
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center gap-3 rounded-lg border border-slate-200 px-4 py-3">
                <FileSpreadsheet className="size-5 shrink-0 text-green-600" aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-slate-900" dir="auto">
                    {sheet.title}
                  </p>
                  <p className="text-sm text-slate-500">
                    Tab &quot;{sheet.tabTitle}&quot; · orders since {formatDate(sheet.connectedAt)}
                  </p>
                </div>
                <a
                  href={sheet.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-sm font-medium"
                >
                  Open <ExternalLink className="size-3.5" aria-hidden />
                </a>
              </div>
              {sheet.lastError ? (
                <Alert tone="warning" title="Orders could not be added to the sheet">
                  {sheet.lastError} They are sent again automatically every few minutes.
                </Alert>
              ) : null}
              {!editing ? (
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    icon={<Link2 className="size-4" />}
                    onClick={() => setEditing(true)}
                  >
                    Use another sheet
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setRemoving(true)}>
                    Disconnect
                  </Button>
                </div>
              ) : null}
            </div>
          ) : null}

          {editing ? (
            <div className="flex flex-col gap-4">
              <SheetSetupSteps email={capabilities.serviceAccountEmail}>
                <TextField
                  label="Google Sheet link"
                  className="[&_label]:sr-only"
                  placeholder="https://docs.google.com/spreadsheets/d/..."
                  dir="ltr"
                  value={url}
                  error={error ?? undefined}
                  onChange={(e) => setUrl(e.target.value)}
                />
              </SheetSetupSteps>
              <div className="flex flex-wrap justify-end gap-2">
                {sheet ? (
                  <Button variant="outline" disabled={saving} onClick={() => setEditing(false)}>
                    Cancel
                  </Button>
                ) : null}
                <Button loading={saving} disabled={!url.trim()} onClick={() => void connect()}>
                  Connect sheet
                </Button>
              </div>
            </div>
          ) : null}
        </div>
      )}

      <ConfirmDialog
        show={removing}
        onHide={() => setRemoving(false)}
        title="Disconnect the Google Sheet?"
        confirmLabel="Disconnect"
        onConfirm={async () => {
          await api.delete(`/api/stores/${storeId}/order-sheet`);
          setRemoving(false);
          setEditing(true);
          toast.success('Google Sheet disconnected');
          router.refresh();
        }}
      >
        New orders will no longer be added to it. The rows already in the sheet stay there.
      </ConfirmDialog>
    </SettingsCard>
  );
}
