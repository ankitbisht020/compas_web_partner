'use client';

import { useState, type ReactNode } from 'react';

import { Badge, Button, Textarea } from '@/components/ui';
import type { CancellationStatus, TicketStatus } from '@/lib/admin-types';
import { cx } from '@/lib/format';
import type { ApplicationStatus } from '@/lib/types';

/** A row of filter pills above a list. */
export function Tabs<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
}) {
  return (
    <div className="mb-6 flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={cx(
            'rounded-full px-4 py-1.5 text-sm font-bold',
            value === o.value ? 'bg-navy text-white' : 'bg-field text-text-2 hover:text-ink',
          )}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-2xl border border-dashed border-line px-6 py-12 text-center text-[15px] text-text-2">{children}</p>;
}

export function ApplicationBadge({ status }: { status: ApplicationStatus }) {
  switch (status) {
    case 'approved':
      return <Badge tone="green">Approved</Badge>;
    case 'submitted':
      return <Badge tone="orange">Waiting for review</Badge>;
    case 'rejected':
      return <Badge tone="red">Rejected</Badge>;
    case 'draft':
      return <Badge tone="grey">Not submitted</Badge>;
  }
}

export function CancellationBadge({ status }: { status: CancellationStatus }) {
  switch (status) {
    case 'pending':
      return <Badge tone="orange">Waiting</Badge>;
    case 'approved':
      return <Badge tone="green">Approved</Badge>;
    case 'rejected':
      return <Badge tone="red">Rejected</Badge>;
    case 'withdrawn':
      return <Badge tone="grey">Withdrawn</Badge>;
  }
}

export function TicketBadge({ status }: { status: TicketStatus }) {
  switch (status) {
    case 'open':
      return <Badge tone="orange">Needs reply</Badge>;
    case 'answered':
      return <Badge tone="blue">Answered</Badge>;
    case 'closed':
      return <Badge tone="grey">Closed</Badge>;
  }
}

/**
 * Approve and reject buttons. Rejecting opens a note box first: the note is shown to the
 * person the decision is about, so it has to say what to fix.
 */
export function Decision({
  approveLabel = 'Approve',
  rejectLabel = 'Reject',
  notePlaceholder,
  busy,
  onApprove,
  onReject,
  approveDisabled,
}: {
  approveLabel?: string;
  rejectLabel?: string;
  notePlaceholder: string;
  busy?: 'approve' | 'reject' | null;
  onApprove: () => void;
  onReject: (note: string) => void;
  approveDisabled?: boolean;
}) {
  const [rejecting, setRejecting] = useState(false);
  const [note, setNote] = useState('');
  const tooShort = note.trim().length < 5;

  if (rejecting) {
    return (
      <div className="w-full max-w-[560px]">
        <Textarea
          rows={3}
          autoFocus
          value={note}
          placeholder={notePlaceholder}
          onChange={(e) => setNote(e.target.value)}
          maxLength={1000}
        />
        <div className="mt-3 flex gap-3">
          <Button variant="danger" size="sm" disabled={tooShort} loading={busy === 'reject'} onClick={() => onReject(note.trim())}>
            {rejectLabel}
          </Button>
          <Button variant="outline" size="sm" onClick={() => setRejecting(false)}>
            Cancel
          </Button>
        </div>
      </div>
    );
  }
  return (
    <div className="flex gap-3">
      <Button size="sm" onClick={onApprove} loading={busy === 'approve'} disabled={approveDisabled || !!busy}>
        {approveLabel}
      </Button>
      <Button variant="danger" size="sm" onClick={() => setRejecting(true)} disabled={!!busy}>
        {rejectLabel}
      </Button>
    </div>
  );
}

/** "12 Dec, 4:30 pm" in India time. */
export function dateTime(iso: string) {
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'Asia/Kolkata',
  }).format(new Date(iso));
}

export const TOPICS: Record<string, string> = {
  booking: 'Booking',
  payment: 'Payment',
  refund: 'Refund',
  trip: 'Trip',
  account: 'Account',
  other: 'Other',
};
