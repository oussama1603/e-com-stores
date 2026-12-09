import { BarChart3, Plus } from 'lucide-react';
import type { Metadata } from 'next';
import { ButtonLink } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageHeader } from '@/components/ui/PageHeader';
import { requireUser } from '@/lib/session';

export const metadata: Metadata = { title: 'Dashboard' };

export default async function DashboardPage() {
  const user = await requireUser();
  const firstName = user.name.split(' ')[0] ?? user.name;

  return (
    <>
      <PageHeader
        title={`Welcome, ${firstName}`}
        description="An overview of every store you manage."
        actions={
          <ButtonLink href="/stores/new" icon={<Plus className="size-4" />}>
            Create store
          </ButtonLink>
        }
      />
      {/* Replaced by combined stats and charts in the dashboards stage. */}
      <EmptyState
        icon={<BarChart3 />}
        title="Your dashboard is on its way"
        description="Combined sales, orders and stock across all of your stores will appear here."
      />
    </>
  );
}
