import { getWilaya, wilayaLabel, type CustomerAddress } from '@multistore/shared';

/** The lines of a saved address, in display order, in the store language. */
export function addressLines(address: CustomerAddress, language: string): string[] {
  const wilaya = address.wilaya ? getWilaya(address.wilaya) : undefined;
  return [
    address.fullName,
    address.phone,
    address.line1,
    address.line2,
    [address.postalCode, address.city, address.region].filter(Boolean).join(' '),
    wilaya ? wilayaLabel(wilaya, language) : '',
    address.country,
  ].filter(Boolean);
}
