'use client';

import { useQuery } from '@tanstack/react-query';
import type { Route } from 'next';
import Link from 'next/link';
import { useState } from 'react';

import { ErrorNote, Loading, PageHeader, Table } from '@/components/ui';
import { errorMessage } from '@/lib/api';
import { dayMonth, phone } from '@/lib/format';
import type { ApplicationStatus } from '@/lib/types';
import { organisersQuery } from '../admin-queries';
import { ApplicationBadge, dateTime, Empty, Tabs } from '../admin-ui';

type Filter = ApplicationStatus | 'all';

const TABS: { value: Filter; label: string }[] = [
  { value: 'submitted', label: 'Waiting for review' },
  { value: 'draft', label: 'Not submitted' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'approved', label: 'Approved' },
  { value: 'all', label: 'All' },
];

export default function OrganisersPage() {
  const [filter, setFilter] = useState<Filter>('submitted');
  const list = useQuery(organisersQuery(filter === 'all' ? undefined : filter));

  return (
    <div className="max-w-[1100px]">
      <PageHeader title="Organisers" subtitle="Check each organiser’s business documents before their trips can go live." />
      <Tabs value={filter} onChange={setFilter} options={TABS} />
      {list.isPending ? (
        <Loading />
      ) : list.isError ? (
        <ErrorNote onRetry={() => list.refetch()}>{errorMessage(list.error)}</ErrorNote>
      ) : list.data.length === 0 ? (
        <Empty>{filter === 'submitted' ? 'No applications waiting. You’re all caught up.' : 'No organisers here.'}</Empty>
      ) : (
        <Table head={['Business', 'Owner', 'Based in', 'Documents', 'Status', '']}>
          {list.data.map((o) => (
            <tr key={o.id}>
              <td>
                <Link href={`/admin/organisers/${o.id}` as Route} className="font-bold text-ink hover:text-brand hover:underline">
                  {o.name}
                </Link>
                <p className="text-[13px] text-text-2">
                  {o.businessType ?? 'Type not given'} · joined {dayMonth(o.joinedAt.slice(0, 10))}
                </p>
              </td>
              <td>
                {o.owner ? (
                  <>
                    <p className="font-semibold text-ink">{o.owner.name ?? '—'}</p>
                    <p className="text-[13px] text-text-2">{phone(o.owner.phone)}</p>
                  </>
                ) : (
                  '—'
                )}
              </td>
              <td>{o.basedIn ?? '—'}</td>
              <td>{o.documents}</td>
              <td>
                <ApplicationBadge status={o.application.status} />
                {o.application.status === 'submitted' && o.application.submittedAt && (
                  <p className="mt-1 text-[13px] text-text-2">sent {dateTime(o.application.submittedAt)}</p>
                )}
              </td>
              <td className="text-right">
                <Link href={`/admin/organisers/${o.id}` as Route} className="text-sm font-bold text-brand hover:underline">
                  {o.application.status === 'submitted' ? 'Review' : 'Open'}
                </Link>
              </td>
            </tr>
          ))}
        </Table>
      )}
    </div>
  );
}
