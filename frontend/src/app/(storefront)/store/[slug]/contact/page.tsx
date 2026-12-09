import { Mail, MapPin, Phone } from 'lucide-react';
import type { Metadata } from 'next';
import { container, headingFont, sfCard } from '@/components/storefront/ui';
import { cn } from '@/lib/cn';
import { stagger } from '@/lib/motion';
import { getStorefront } from '@/lib/storefront-api';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { messages } = await getStorefront((await params).slug);
  return { title: messages.contact.title };
}

export default async function ContactPage({ params }: Props) {
  const { store, messages } = await getStorefront((await params).slug);
  if (store.status === 'INACTIVE') return null;
  const m = messages.contact;
  const { email, phone, address } = store.contact;

  const items = [
    email && {
      icon: Mail,
      label: m.email,
      value: (
        <a href={`mailto:${email}`} dir="ltr" className="text-(--sf-primary)">
          {email}
        </a>
      ),
    },
    phone && {
      icon: Phone,
      label: m.phone,
      value: (
        <a href={`tel:${phone.replace(/\s+/g, '')}`} dir="ltr" className="text-(--sf-primary)">
          {phone}
        </a>
      ),
    },
    address && {
      icon: MapPin,
      label: m.address,
      value: <span className="whitespace-pre-line">{address}</span>,
    },
  ].filter(Boolean) as { icon: typeof Mail; label: string; value: React.ReactNode }[];

  return (
    <div className={cn(container, 'max-w-3xl py-12 sm:py-16')}>
      <h1 className={cn(headingFont, 'text-3xl font-semibold tracking-tight')}>{m.title}</h1>
      <p className="mt-3 text-(--sf-muted)">{m.body}</p>

      {items.length === 0 ? (
        <p className={cn(sfCard, 'mt-8 p-6 text-sm text-(--sf-muted)')}>{m.notProvided}</p>
      ) : (
        <ul className="mt-8 grid gap-4 sm:grid-cols-2">
          {items.map(({ icon: Icon, label, value }, index) => (
            <li
              key={label}
              style={stagger(index)}
              className={cn(sfCard, 'enter-up flex gap-4 p-5')}
            >
              <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-(--sf-primary-soft) text-(--sf-primary)">
                <Icon className="size-5" aria-hidden />
              </div>
              <div className="min-w-0 text-sm">
                <p className="font-medium">{label}</p>
                <div className="mt-1 break-words">{value}</div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
