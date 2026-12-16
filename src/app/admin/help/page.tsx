'use client';

import { useQuery } from '@tanstack/react-query';
import type { Route } from 'next';
import Link from 'next/link';
import { useState } from 'react';

import { ErrorNote, Loading, PageHeader } from '@/components/ui';
import type { TicketStatus } from '@/lib/admin-types';
import { errorMessage } from '@/lib/api';
import { phone } from '@/lib/format';
import { ticketsQuery } from '../admin-queries';
import { dateTime, Empty, Tabs, TicketBadge, TOPICS } from '../admin-ui';

type Filter = TicketStatus | 'all';

const TABS: { value: Filter; label: string }[] = [
  { value: 'open', label: 'Needs reply' },
  { value: 'answered', label: 'Answered' },
  { value: 'closed', label: 'Closed' },
  { value: 'all', label: 'All' },
];

export default function HelpRequestsPage() {
  const [filter, setFilter] = useState<Filter>('open');
  const list = useQuery(ticketsQuery(filter === 'all' ? undefined : filter));

  return (
    <div className="max-w-[960px]">
      <PageHeader title="Help requests" subtitle="Questions travellers send from the app’s Help screen. Your reply shows up in their app." />
      <Tabs value={filter} onChange={setFilter} options={TABS} />
      {list.isPending ? (
        <Loading />
      ) : list.isError ? (
        <ErrorNote onRetry={() => list.refetch()}>{errorMessage(list.error)}</ErrorNote>
      ) : list.data.length === 0 ? (
        <Empty>{filter === 'open' ? 'No one is waiting for a reply.' : 'Nothing here.'}</Empty>
      ) : (
        <ul className="divide-y divide-divider border-y border-divider">
          {list.data.map((t) => (
            <li key={t.id}>
              <Link href={`/admin/help/${t.id}` as Route} className="flex items-start gap-4 px-1 py-4 hover:bg-mist">
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-ink">
                    {t.subject} <span className="font-medium text-text-3">· {t.id}</span>
                  </p>
                  <p className="mt-0.5 text-[13px] text-text-2">
                    {t.user.name ?? 'Traveller'} · {phone(t.user.phone)} · {TOPICS[t.topic] ?? t.topic}
                    {t.bookingId ? ` · booking ${t.bookingId}` : ''}
                  </p>
                  {t.lastMessage && (
                    <p className="mt-1.5 truncate text-sm text-text">
                      {t.lastMessage.fromStaff && <span className="font-semibold">You: </span>}
                      {t.lastMessage.body}
                    </p>
                  )}
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1.5">
                  <TicketBadge status={t.status} />
                  <span className="text-[13px] text-text-3">{dateTime(t.updatedAt)}</span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
