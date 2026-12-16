'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import { Button, ErrorNote, Field, Input, Loading, PageHeader, Textarea } from '@/components/ui';
import type { AdminCancellation, CancellationStatus } from '@/lib/admin-types';
import { api, errorMessage } from '@/lib/api';
import { dateRange, inr, phone } from '@/lib/format';
import { cancellationsQuery } from '../admin-queries';
import { CancellationBadge, dateTime, Empty, Tabs } from '../admin-ui';

type Filter = CancellationStatus | 'all';

const TABS: { value: Filter; label: string }[] = [
  { value: 'pending', label: 'Waiting' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'withdrawn', label: 'Withdrawn' },
  { value: 'all', label: 'All' },
];

export default function RefundsPage() {
  const [filter, setFilter] = useState<Filter>('pending');
  const list = useQuery(cancellationsQuery(filter === 'all' ? undefined : filter));

  return (
    <div className="max-w-[960px]">
      <PageHeader
        title="Cancellations"
        subtitle="Travellers ask to cancel; nothing is cancelled or refunded until you approve it here."
      />
      <Tabs value={filter} onChange={setFilter} options={TABS} />
      {list.isPending ? (
        <Loading />
      ) : list.isError ? (
        <ErrorNote onRetry={() => list.refetch()}>{errorMessage(list.error)}</ErrorNote>
      ) : list.data.length === 0 ? (
        <Empty>{filter === 'pending' ? 'No cancellation requests waiting.' : 'Nothing here.'}</Empty>
      ) : (
        <div className="flex flex-col gap-4">
          {list.data.map((r) => (
            <RequestCard key={r.id} request={r} />
          ))}
        </div>
      )}
    </div>
  );
}

function RequestCard({ request: r }: { request: AdminCancellation }) {
  const queryClient = useQueryClient();
  const [mode, setMode] = useState<'idle' | 'approve' | 'reject'>('idle');
  const [amount, setAmount] = useState(String(r.refundQuote));
  const [note, setNote] = useState('');

  const decide = useMutation({
    mutationFn: (action: 'approve' | 'reject') =>
      api<{ ok: true }>(`/admin/cancellations/${r.id}/${action}`, {
        method: 'POST',
        body: action === 'approve' ? { refundAmount: Number(amount), note: note.trim() || undefined } : { note: note.trim() },
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'cancellations'] });
      void queryClient.invalidateQueries({ queryKey: ['admin', 'summary'] });
    },
  });

  const refund = Number(amount);
  const amountError =
    amount.trim() === '' || !Number.isInteger(refund) || refund < 0
      ? 'Enter a whole rupee amount.'
      : refund > r.paidAtRequest
        ? `Can’t refund more than the ${inr(r.paidAtRequest)} paid.`
        : undefined;

  return (
    <div className="rounded-2xl border border-divider p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-bold text-ink">
            {r.trip.title} <span className="font-medium text-text-2">· {dateRange(r.departure.start, r.departure.end)}</span>
          </p>
          <p className="mt-0.5 text-sm text-text-2">
            {r.traveller.name ?? 'Traveller'} · {phone(r.traveller.phone)} · booking {r.booking.id} · {r.booking.seats}{' '}
            {r.booking.seats === 1 ? 'seat' : 'seats'} · by {r.organiser.name}
          </p>
        </div>
        <CancellationBadge status={r.status} />
      </div>

      {r.reason && <p className="mt-3 rounded-xl bg-mist px-4 py-2.5 text-[15px] text-text">“{r.reason}”</p>}

      <dl className="mt-4 grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
        <Figure label="Asked">{dateTime(r.requestedAt)}</Figure>
        <Figure label="Paid so far">{inr(r.paidAtRequest)}</Figure>
        <Figure label="Rules give">
          {inr(r.refundQuote)} <span className="text-text-2">({r.refundPercent}%)</span>
        </Figure>
        {r.status === 'approved' && <Figure label="Refunded">{inr(r.refundAmount ?? 0)}</Figure>}
        {r.status === 'rejected' && r.decidedAt && <Figure label="Rejected">{dateTime(r.decidedAt)}</Figure>}
      </dl>
      {r.adminNote && (
        <p className="mt-3 text-sm text-text">
          <span className="font-semibold">Note to traveller: </span>
          {r.adminNote}
        </p>
      )}

      {r.status === 'pending' && (
        <div className="mt-5 border-t border-divider pt-4">
          {mode === 'idle' && (
            <div className="flex gap-3">
              <Button size="sm" onClick={() => setMode('approve')}>
                Approve cancellation
              </Button>
              <Button variant="danger" size="sm" onClick={() => setMode('reject')}>
                Reject
              </Button>
            </div>
          )}
          {mode === 'approve' && (
            <div className="grid max-w-[560px] gap-4">
              <Field
                label="Refund (₹)"
                error={amountError}
                hint={`The booking’s rules give ${inr(r.refundQuote)}. Change it only for a good reason, e.g. a medical emergency, and say why below.`}>
                <Input inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d]/g, ''))} error={amountError} />
              </Field>
              <Field label="Note to traveller (optional)">
                <Textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} />
              </Field>
              <p className="text-sm text-text-2">
                This cancels the booking, frees {r.booking.seats === 1 ? 'the seat' : `${r.booking.seats} seats`} and refunds {amountError ? '…' : inr(refund)}
                . It can’t be undone.
              </p>
              <div className="flex gap-3">
                <Button size="sm" disabled={!!amountError} loading={decide.isPending} onClick={() => decide.mutate('approve')}>
                  Cancel booking and refund
                </Button>
                <Button variant="outline" size="sm" onClick={() => setMode('idle')} disabled={decide.isPending}>
                  Back
                </Button>
              </div>
            </div>
          )}
          {mode === 'reject' && (
            <div className="grid max-w-[560px] gap-4">
              <Field label="Why? The traveller sees this.">
                <Textarea
                  rows={3}
                  autoFocus
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  maxLength={1000}
                  placeholder="e.g. The trip has already started, so it can no longer be cancelled."
                />
              </Field>
              <div className="flex gap-3">
                <Button variant="danger" size="sm" disabled={note.trim().length < 5} loading={decide.isPending} onClick={() => decide.mutate('reject')}>
                  Reject request
                </Button>
                <Button variant="outline" size="sm" onClick={() => setMode('idle')} disabled={decide.isPending}>
                  Back
                </Button>
              </div>
            </div>
          )}
          {decide.isError && <p className="mt-3 text-sm text-danger">{errorMessage(decide.error)}</p>}
        </div>
      )}
    </div>
  );
}

function Figure({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-[13px] text-text-2">{label}</dt>
      <dd className="mt-0.5 font-bold text-ink">{children}</dd>
    </div>
  );
}
