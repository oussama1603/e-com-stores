'use client';

import type { ApiSuccess, StoreDetail } from '@multistore/shared';
import { ImagePlus, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { SettingsCard } from '@/components/checkout-settings/SettingsCard';
import { useToast } from '@/components/providers/ToastProvider';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { api } from '@/lib/api-client';
import { errorMessage } from '@/lib/api-error';
import { checkImageFile, uploadBrandingImage } from '@/lib/branding';

/** Upload, replace or remove the logo shown in the storefront header. */
export function StoreLogoCard({ store }: { store: StoreDetail }) {
  const router = useRouter();
  const toast = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const [logoUrl, setLogoUrl] = useState(store.logoUrl);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmRemove, setConfirmRemove] = useState(false);

  async function upload(file: File) {
    setError(null);
    const problem = checkImageFile(file);
    if (problem) {
      setError(problem);
      return;
    }
    setBusy(true);
    try {
      const image = await uploadBrandingImage(store.id, file);
      const { data } = await api.put<ApiSuccess<StoreDetail>>(`/api/stores/${store.id}/logo`, {
        storageKey: image.storageKey,
      });
      setLogoUrl(data.logoUrl);
      toast.success(logoUrl ? 'Logo replaced' : 'Logo added');
      router.refresh();
    } catch (err) {
      setError(errorMessage(err, 'The logo could not be saved. Please try again.'));
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  return (
    <SettingsCard
      title="Logo"
      description="Shown in the storefront header instead of the store name. A wide PNG or SVG-like image with a transparent background works best."
    >
      <div className="flex flex-col gap-4">
        {error ? <Alert tone="error">{error}</Alert> : null}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="flex h-24 w-full shrink-0 items-center justify-center rounded-lg border border-dashed border-slate-200 bg-[repeating-conic-gradient(#f8fafc_0%_25%,#fff_0%_50%)] bg-[length:16px_16px] p-3 sm:w-56">
            {logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- uploaded file of any size
              <img
                src={logoUrl}
                alt={`${store.name} logo`}
                className="max-h-full max-w-full object-contain"
              />
            ) : (
              <span className="text-center text-sm font-semibold text-slate-700" dir="auto">
                {store.name}
              </span>
            )}
          </div>
          <div className="flex flex-col gap-2">
            <p className="text-sm text-slate-500">
              {logoUrl
                ? 'Customers see this logo on every page.'
                : 'No logo yet: the storefront shows the store name as text.'}
            </p>
            <div className="flex flex-wrap gap-2">
              <input
                ref={inputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="sr-only"
                tabIndex={-1}
                aria-hidden
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void upload(file);
                }}
              />
              <Button
                variant="outline"
                icon={<ImagePlus />}
                loading={busy}
                onClick={() => inputRef.current?.click()}
              >
                {logoUrl ? 'Replace logo' : 'Upload logo'}
              </Button>
              {logoUrl ? (
                <Button
                  variant="ghost"
                  icon={<Trash2 />}
                  disabled={busy}
                  onClick={() => setConfirmRemove(true)}
                >
                  Remove
                </Button>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      <ConfirmDialog
        show={confirmRemove}
        onHide={() => setConfirmRemove(false)}
        title="Remove the logo?"
        confirmLabel="Remove logo"
        onConfirm={async () => {
          await api.delete(`/api/stores/${store.id}/logo`);
          setLogoUrl(null);
          setConfirmRemove(false);
          toast.success('Logo removed');
          router.refresh();
        }}
      >
        The storefront will show the store name as text instead.
      </ConfirmDialog>
    </SettingsCard>
  );
}
