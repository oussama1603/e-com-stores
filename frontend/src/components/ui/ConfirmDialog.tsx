'use client';

import { TriangleAlert } from 'lucide-react';
import { useId, useState, type ReactNode } from 'react';
import Modal from 'react-bootstrap/Modal';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { errorMessage } from '@/lib/api-error';

/**
 * A confirmation dialog for destructive actions. `onConfirm` may be async; while it
 * runs the dialog cannot be dismissed, and an error is shown inside the dialog.
 */
export function ConfirmDialog({
  show,
  onHide,
  title,
  children,
  confirmLabel,
  cancelLabel = 'Cancel',
  onConfirm,
}: {
  show: boolean;
  onHide: () => void;
  title: string;
  children: ReactNode;
  confirmLabel: string;
  /** Label of the button that closes the dialog without doing anything. */
  cancelLabel?: string;
  onConfirm: () => Promise<void>;
}) {
  const titleId = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function confirm() {
    setBusy(true);
    setError(null);
    try {
      await onConfirm();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      show={show}
      onHide={busy ? () => undefined : onHide}
      onExited={() => setError(null)}
      centered
      aria-labelledby={titleId}
    >
      <div className="p-6">
        <div className="flex gap-4">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600">
            <TriangleAlert className="size-5" aria-hidden />
          </div>
          <div className="min-w-0">
            <h2 id={titleId} className="text-lg font-semibold text-slate-900">
              {title}
            </h2>
            <div className="mt-2 text-sm text-slate-600">{children}</div>
          </div>
        </div>

        {error ? (
          <Alert tone="error" className="mt-5">
            {error}
          </Alert>
        ) : null}

        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={onHide} disabled={busy}>
            {cancelLabel}
          </Button>
          <Button variant="danger" onClick={() => void confirm()} loading={busy}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
