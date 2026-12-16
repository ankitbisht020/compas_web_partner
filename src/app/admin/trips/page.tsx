'use client';

import { useQuery } from '@tanstack/react-query';
import type { Route } from 'next';
import Link from 'next/link';
import { useState } from 'react';

import { ErrorNote, Loading, PageHeader, Table } from '@/components/ui';
import { errorMessage } from '@/lib/api';
import { inr } from '@/lib/format';
import { tripsQuery, type AdminTripStatus } from '../admin-queries';
import { dateTime, Empty, Tabs } from '../admin-ui';

const TABS: { value: AdminTripStatus; label: string }[] = [
  { value: 'in_review', label: 'Waiting for review' },
  { value: 'published', label: 'Live' },
  { value: 'draft', label: 'Drafts' },
];

export default function AdminTripsPage() {
  const [status, setStatus] = useState<AdminTripStatus>('in_review');
  const list = useQuery(tripsQuery(status));

  return (
    <div className="max-w-[1100px]">
      <PageHeader title="Trips" subtitle="Every trip is checked by the team before travellers can see it." />
      <Tabs value={status} onChange={setStatus} options={TABS} />
      {list.isPending ? (
        <Loading />
      ) : list.isError ? (
        <ErrorNote onRetry={() => list.refetch()}>{errorMessage(list.error)}</ErrorNote>
      ) : list.data.length === 0 ? (
        <Empty>{status === 'in_review' ? 'No trips waiting for review.' : 'No trips here.'}</Empty>
      ) : (
        <Table head={['Trip', 'Organiser', 'Length', 'From', status === 'in_review' ? 'Sent' : '', '']}>
          {list.data.map((t) => (
            <tr key={t.id}>
              <td>
                <Link href={`/admin/trips/${t.id}` as Route} className="font-bold text-ink hover:text-brand hover:underline">
                  {t.title}
                </Link>
                <p className="text-[13px] text-text-2">{t.destination || 'No destination yet'}</p>
              </td>
              <td>
                <Link href={`/admin/organisers/${t.organiser.id}` as Route} className="hover:underline">
                  {t.organiser.name}
                </Link>
              </td>
              <td>{t.days ? `${t.days} days` : '—'}</td>
              <td>{t.price ? inr(t.price) : '—'}</td>
              <td className="text-text-2">{status === 'in_review' && t.submittedAt ? dateTime(t.submittedAt) : ''}</td>
              <td className="text-right">
                <Link href={`/admin/trips/${t.id}` as Route} className="text-sm font-bold text-brand hover:underline">
                  {status === 'in_review' ? 'Review' : 'Open'}
                </Link>
              </td>
            </tr>
          ))}
        </Table>
      )}
    </div>
  );
}
