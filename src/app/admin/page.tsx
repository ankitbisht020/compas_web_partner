'use client';

import { useQuery } from '@tanstack/react-query';
import type { Route } from 'next';
import Link from 'next/link';

import { Icon, type IconName } from '@/components/icons';
import { ErrorNote, Loading, PageHeader } from '@/components/ui';
import type { AdminSummary } from '@/lib/admin-types';
import { errorMessage } from '@/lib/api';
import { cx } from '@/lib/format';
import { summaryQuery } from './admin-queries';

const CARDS: { key: keyof AdminSummary; href: Route; icon: IconName; title: string; one: string; many: string }[] = [
  { key: 'applications', href: '/admin/organisers', icon: 'shield', title: 'Organiser applications', one: 'application to check', many: 'applications to check' },
  { key: 'tripsInReview', href: '/admin/trips', icon: 'mountain', title: 'Trips to review', one: 'trip waiting to go live', many: 'trips waiting to go live' },
  { key: 'cancellations', href: '/admin/refunds', icon: 'refund', title: 'Cancellations', one: 'refund request to decide', many: 'refund requests to decide' },
  { key: 'openHelp', href: '/admin/help', icon: 'message', title: 'Help requests', one: 'traveller waiting for a reply', many: 'travellers waiting for a reply' },
];

export default function AdminHome() {
  const summary = useQuery(summaryQuery);
  if (summary.isPending) return <Loading />;
  if (summary.isError) return <ErrorNote onRetry={() => summary.refetch()}>{errorMessage(summary.error)}</ErrorNote>;
  const total = CARDS.reduce((n, c) => n + summary.data[c.key], 0);

  return (
    <div className="max-w-[960px]">
      <PageHeader title="What needs you" subtitle={total === 0 ? 'Nothing is waiting. Nice.' : `${total} ${total === 1 ? 'thing is' : 'things are'} waiting for the team.`} />
      <div className="grid gap-4 sm:grid-cols-2">
        {CARDS.map((c) => {
          const n = summary.data[c.key];
          return (
            <Link
              key={c.key}
              href={c.href}
              className={cx('group rounded-2xl border p-5 transition-colors', n > 0 ? 'border-sunrise/40 bg-sunrise-tint/40 hover:bg-sunrise-tint' : 'border-divider hover:bg-mist')}>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2.5 font-bold text-ink">
                  <Icon name={c.icon} size={18} className="text-text-2" />
                  {c.title}
                </span>
                <Icon name="chevron-right" size={18} className="text-text-3 group-hover:text-ink" />
              </div>
              <p className={cx('mt-4 text-[36px] leading-none font-extrabold tracking-tight', n > 0 ? 'text-warn' : 'text-ink')}>{n}</p>
              <p className="mt-1.5 text-sm text-text-2">{n === 1 ? c.one : c.many}</p>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
