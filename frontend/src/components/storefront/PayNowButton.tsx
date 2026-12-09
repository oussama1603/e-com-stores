'use client';

import { CreditCard, Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { storefrontClient } from '@/lib/storefront-client';
import { useStorefront } from './StorefrontProvider';
import { sfButton } from './ui';

/** Sends the shopper back to the open Stripe page of an unpaid card order. */
export function PayNowButton({ token }: { token: string }) {
  const { store, messages } = useStorefront();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  const pay = async () => {
    setBusy(true);
    setError(false);
    try {
      const { paymentUrl } = await storefrontClient.resumePayment(store.slug, token);
      window.location.assign(paymentUrl);
    } catch {
      setBusy(false);
      setError(true);
      // The page may have expired: show the order's current state.
      router.refresh();
    }
  };

  return (
    <div className="flex flex-col items-center gap-2">
      <button
        type="button"
        onClick={() => void pay()}
        disabled={busy}
        className={sfButton({ size: 'lg' })}
      >
        {busy ? (
          <Loader2 className="size-5 animate-spin" aria-hidden />
        ) : (
          <CreditCard className="size-5" aria-hidden />
        )}
        {busy ? messages.checkout.redirecting : messages.confirmation.payNow}
      </button>
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {messages.checkout.paymentUnavailable}
        </p>
      )}
    </div>
  );
}
