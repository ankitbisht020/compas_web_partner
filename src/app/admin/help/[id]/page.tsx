'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';

import { Button, ErrorNote, Loading, PageHeader, Textarea } from '@/components/ui';
import type { Ticket } from '@/lib/admin-types';
import { api, errorMessage } from '@/lib/api';
import { cx, dayMonth, inr, phone } from '@/lib/format';
import { ticketQuery } from '../../admin-queries';
import { dateTime, TicketBadge, TOPICS } from '../../admin-ui';

export default function HelpThreadPage() {
  const { id } = useParams<{ id: string }>();
  const ticket = useQuery(ticketQuery(id));
  if (ticket.isPending) return <Loading />;
  if (ticket.isError) return <ErrorNote onRetry={() => ticket.refetch()}>{errorMessage(ticket.error)}</ErrorNote>;
  return <Thread ticket={ticket.data} />;
}

function Thread({ ticket: t }: { ticket: Ticket }) {
  const queryClient = useQueryClient();
  const [reply, setReply] = useState('');
  const apply = (data: { ticket: Ticket }) => {
    queryClient.setQueryData(ticketQuery(t.id).queryKey, data.ticket);
    void queryClient.invalidateQueries({ queryKey: ['admin', 'tickets'] });
    void queryClient.invalidateQueries({ queryKey: ['admin', 'summary'] });
  };
  const send = useMutation({
    mutationFn: () => api<{ ticket: Ticket }>(`/admin/support/${t.id}/messages`, { method: 'POST', body: { body: reply.trim() } }),
    onSuccess: (data) => {
      setReply('');
      apply(data);
    },
  });
  const close = useMutation({
    mutationFn: () => api<{ ticket: Ticket }>(`/admin/support/${t.id}/close`, { method: 'POST' }),
    onSuccess: apply,
  });

  return (
    <div className="max-w-[760px]">
      <PageHeader
        breadcrumb={
          <Link href="/admin/help" className="hover:underline">
            Help requests
          </Link>
        }
        title={t.subject}
        subtitle={`${t.id} · ${TOPICS[t.topic] ?? t.topic} · opened ${dateTime(t.createdAt)}`}
        actions={<TicketBadge status={t.status} />}
      />

      <div className="mb-6 rounded-2xl border border-divider px-5 py-4 text-sm">
        <p className="font-bold text-ink">{t.user.name ?? 'Traveller'}</p>
        <p className="text-text-2">
          <a href={`tel:+91${t.user.phone}`} className="hover:underline">
            {phone(t.user.phone)}
          </a>
          {t.user.email && (
            <>
              {' · '}
              <a href={`mailto:${t.user.email}`} className="hover:underline">
                {t.user.email}
              </a>
            </>
          )}
        </p>
        {t.booking && (
          <p className="mt-2 text-text">
            Booking <span className="font-semibold">{t.booking.id}</span>: {t.booking.trip}, {dayMonth(t.booking.start)} · {t.booking.seats}{' '}
            {t.booking.seats === 1 ? 'seat' : 'seats'} · {inr(t.booking.total)} · {t.booking.status.replace('_', ' ')}
          </p>
        )}
      </div>

      <ol className="flex flex-col gap-3">
        {t.messages.map((m) => (
          <li key={m.id} className={cx('max-w-[85%] rounded-2xl px-4 py-3', m.fromStaff ? 'self-end bg-brand-tint' : 'self-start bg-mist')}>
            <p className="text-[15px] whitespace-pre-line text-ink">{m.body}</p>
            <p className="mt-1 text-xs text-text-2">
              {m.fromStaff ? 'Compass team' : (t.user.name ?? 'Traveller')} · {dateTime(m.at)}
            </p>
          </li>
        ))}
      </ol>

      {t.status !== 'closed' ? (
        <div className="mt-8 border-t border-divider pt-5">
          <Textarea rows={4} value={reply} onChange={(e) => setReply(e.target.value)} maxLength={2000} placeholder="Write a reply. The traveller sees it in the app." />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <Button variant="outline" size="sm" loading={close.isPending} onClick={() => close.mutate()}>
              Close request
            </Button>
            <Button size="sm" disabled={reply.trim().length === 0} loading={send.isPending} onClick={() => send.mutate()}>
              Send reply
            </Button>
          </div>
          {(send.isError || close.isError) && <p className="mt-3 text-sm text-danger">{errorMessage(send.error ?? close.error)}</p>}
        </div>
      ) : (
        <p className="mt-8 border-t border-divider pt-5 text-sm text-text-2">
          This request is closed. If the traveller writes again, it opens again.
        </p>
      )}
    </div>
  );
}
