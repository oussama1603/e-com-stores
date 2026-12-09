'use client';

import { Printer } from 'lucide-react';
import { useEffect } from 'react';
import { Button } from '@/components/ui/Button';

/** Prints the page. With ?print=1 the print dialog opens as soon as the page loads. */
export function PrintButton({ auto = false }: { auto?: boolean }) {
  useEffect(() => {
    if (auto) window.print();
  }, [auto]);
  return (
    <Button icon={<Printer className="size-4" />} onClick={() => window.print()}>
      Print or save as PDF
    </Button>
  );
}
