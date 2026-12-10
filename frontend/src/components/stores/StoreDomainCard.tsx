'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { customDomainSchema, type StoreDetail } from '@multistore/shared';
import { ExternalLink, Globe2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { SettingsCard } from '@/components/checkout-settings/SettingsCard';
import { useToast } from '@/components/providers/ToastProvider';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { api } from '@/lib/api-client';
import { applyApiErrors } from '@/lib/form-errors';

const formSchema = z.object({ domain: customDomainSchema.shape.domain.unwrap() });

/** The DNS record that sends a domain to this platform. */
function dnsName(domain: string): string {
  const labels = domain.split('.');
  // shop.example.com -> "shop"; example.com -> "@" (the domain itself).
  return labels.length > 2 ? labels.slice(0, -2).join('.') : '@';
}

/**
 * Connects the owner's own domain. The store keeps answering on its platform
 * address; the domain is an extra address once its DNS points here.
 */
export function StoreDomainCard({
  store,
  dnsTarget,
  protocol,
}: {
  store: StoreDetail;
  /** Host name the domain's CNAME record must point to. */
  dnsTarget: string;
  protocol: 'http' | 'https';
}) {
  const router = useRouter();
  const toast = useToast();
  const [formError, setFormError] = useState<string | null>(null);
  const [removing, setRemoving] = useState(false);
  const connected = store.customDomain;
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isDirty, isSubmitting },
  } = useForm({
    resolver: zodResolver(formSchema),
    defaultValues: { domain: connected ?? '' },
  });

  const save = async (domain: string | null) => {
    setFormError(null);
    try {
      const { data } = await api.put<{ data: StoreDetail }>(`/api/stores/${store.id}/domain`, {
        domain,
      });
      reset({ domain: data.customDomain ?? '' });
      toast.success(domain ? 'Domain connected' : 'Domain disconnected');
      router.refresh();
    } catch (error) {
      setFormError(applyApiErrors(error, setError, ['domain']));
    }
  };

  const onSubmit = handleSubmit(({ domain }) => save(domain));

  return (
    <form noValidate onSubmit={(e) => void onSubmit(e)}>
      <SettingsCard
        title="Custom domain"
        description="Let customers reach this store on a domain you own, such as shop.yourbrand.com. Its platform address keeps working."
        footer={
          <>
            {connected ? (
              <Button
                variant="outline"
                loading={removing}
                disabled={isSubmitting}
                onClick={async () => {
                  setRemoving(true);
                  await save(null);
                  setRemoving(false);
                }}
              >
                Disconnect
              </Button>
            ) : null}
            <Button type="submit" loading={isSubmitting} disabled={!isDirty || removing}>
              {connected ? 'Save domain' : 'Connect domain'}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-5">
          {formError ? <Alert tone="error">{formError}</Alert> : null}
          <TextField
            label="Domain"
            icon={<Globe2 />}
            placeholder="shop.yourbrand.com"
            autoComplete="off"
            spellCheck={false}
            dir="ltr"
            hint="Without https:// or a path. Use a domain you own."
            error={errors.domain?.message}
            {...register('domain')}
          />

          {connected ? (
            <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm">
              <p className="m-0 text-slate-700">
                To finish, add this record where you manage the DNS of{' '}
                <span className="font-medium text-slate-900">{connected}</span> (your domain
                registrar or DNS host):
              </p>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[420px] text-start text-sm">
                  <thead>
                    <tr className="text-xs text-slate-500">
                      <th scope="col" className="py-1 pe-4 text-start font-medium">
                        Type
                      </th>
                      <th scope="col" className="py-1 pe-4 text-start font-medium">
                        Name
                      </th>
                      <th scope="col" className="py-1 text-start font-medium">
                        Value
                      </th>
                    </tr>
                  </thead>
                  <tbody className="font-mono text-slate-900">
                    <tr>
                      <td className="py-1 pe-4">CNAME</td>
                      <td className="py-1 pe-4">{dnsName(connected)}</td>
                      <td className="py-1 break-all">{dnsTarget}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p className="m-0 text-xs text-slate-500">
                {dnsName(connected) === '@'
                  ? 'Many DNS hosts do not allow a CNAME on the domain itself. Use their ALIAS or ANAME record instead, or connect a subdomain such as shop.'
                  : null}{' '}
                DNS changes can take up to a few hours. The secure (https) certificate is set up by
                the platform host.
              </p>
              <a
                href={`${protocol}://${connected}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex w-fit items-center gap-1.5 text-sm font-medium text-violet-700 no-underline hover:underline"
              >
                Open {connected}
                <ExternalLink className="size-3.5" aria-hidden />
              </a>
            </div>
          ) : null}
        </div>
      </SettingsCard>
    </form>
  );
}
