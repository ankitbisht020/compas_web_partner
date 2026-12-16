'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Route } from 'next';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import type { ReactNode } from 'react';

import { RefundPreview } from '@/components/refund-preview';
import { TripStatusBadge } from '@/components/trip-status';
import { ErrorNote, Loading, PageHeader, SectionTitle } from '@/components/ui';
import type { AdminTrip } from '@/lib/admin-types';
import { api, errorMessage } from '@/lib/api';
import { dateRange, inr } from '@/lib/format';
import { CATEGORIES } from '@/lib/types';
import { tripQuery } from '../../admin-queries';
import { Decision } from '../../admin-ui';

export default function AdminTripPage() {
  const { id } = useParams<{ id: string }>();
  const trip = useQuery(tripQuery(id));
  if (trip.isPending) return <Loading />;
  if (trip.isError) return <ErrorNote onRetry={() => trip.refetch()}>{errorMessage(trip.error)}</ErrorNote>;
  return <TripReview data={trip.data} />;
}

function TripReview({ data }: { data: AdminTrip }) {
  const { trip, departures, cancellation, organiser, missing } = data;
  const queryClient = useQueryClient();
  const decide = useMutation({
    mutationFn: (d: { action: 'approve' } | { action: 'reject'; note: string }) =>
      api<AdminTrip>(`/admin/trips/${trip.id}/${d.action}`, { method: 'POST', body: d.action === 'reject' ? { note: d.note } : undefined }),
    onSuccess: (next) => {
      queryClient.setQueryData(tripQuery(trip.id).queryKey, next);
      void queryClient.invalidateQueries({ queryKey: ['admin', 'trips'] });
      void queryClient.invalidateQueries({ queryKey: ['admin', 'summary'] });
    },
  });

  const styles = CATEGORIES.filter((c) => trip.categories.includes(c.id)).map((c) => c.label);
  const live = departures.filter((d) => !d.cancelled);
  const rules = trip.refundRules ?? cancellation.standard;

  return (
    <div className="max-w-[900px]">
      <PageHeader
        breadcrumb={
          <>
            <Link href="/admin/trips" className="hover:underline">
              Trips
            </Link>{' '}
            ·{' '}
            <Link href={`/admin/organisers/${organiser.id}` as Route} className="hover:underline">
              {organiser.name}
            </Link>
          </>
        }
        title={trip.title}
        actions={<TripStatusBadge status={trip.status} sentBack={!!trip.reviewNote} />}
      />

      {trip.status === 'in_review' && (
        <div className="mb-8 rounded-2xl bg-mist px-5 py-4">
          <p className="mb-3 text-sm text-text">
            Check the itinerary is real and safe, the price and dates make sense and the photos are theirs. Approving puts the trip live
            for travellers; sending it back returns it to draft with your note.
          </p>
          <Decision
            approveLabel="Approve and publish"
            rejectLabel="Send back"
            notePlaceholder="What should they change? e.g. Day 3 has no stay listed; please add where the group sleeps."
            busy={decide.isPending ? decide.variables.action : null}
            onApprove={() => decide.mutate({ action: 'approve' })}
            onReject={(note) => decide.mutate({ action: 'reject', note })}
          />
          {decide.isError && <p className="mt-3 text-sm text-danger">{errorMessage(decide.error)}</p>}
        </div>
      )}
      {trip.status === 'draft' && trip.reviewNote && (
        <p className="mb-8 rounded-2xl bg-danger/5 px-5 py-3.5 text-sm text-danger">
          <span className="font-bold">Sent back: </span>
          {trip.reviewNote}
        </p>
      )}
      {missing.length > 0 && (
        <p className="mb-8 rounded-2xl bg-sunrise-tint px-5 py-3.5 text-sm text-warn">
          <span className="font-bold">Still missing: </span>
          {missing.join(', ')}
        </p>
      )}

      {trip.photos.length > 0 && (
        <div className="mb-8 grid grid-cols-4 gap-2">
          {trip.photos.map((p, i) => (
            <a key={p.id} href={p.url} target="_blank" rel="noreferrer" className="aspect-[4/3] overflow-hidden rounded-xl bg-field">
              {/* eslint-disable-next-line @next/next/no-img-element -- the API already resizes uploads */}
              <img src={p.url} alt={`Trip photo ${i + 1}`} className="size-full object-cover" />
            </a>
          ))}
        </div>
      )}

      <dl className="mb-10 divide-y divide-divider rounded-2xl border border-divider">
        <Row label="Where">
          {trip.destination ?? '—'} · {trip.days ?? '–'} days{trip.nights != null ? `, ${trip.nights} nights` : ''}
        </Row>
        <Row label="Pickup">
          {[trip.pickupPoint, trip.pickupCity].filter(Boolean).join(', ') || '—'}
          {trip.pickupTime ? ` · ${trip.pickupTime}` : ''}
        </Row>
        <Row label="Style">{[...styles, trip.difficulty].filter(Boolean).join(' · ') || '—'}</Row>
        <Row label="Ages">
          {trip.ageMin || trip.ageMax ? `${trip.ageMin ?? 'Any'} – ${trip.ageMax ?? 'any'}` : 'Any age'}
        </Row>
        <Row label="Included">{trip.included.join(', ') || '—'}</Row>
        <Row label="Not included">{trip.excluded.join(', ') || '—'}</Row>
      </dl>

      <SectionTitle>Itinerary</SectionTitle>
      {trip.itinerary.length === 0 ? (
        <p className="mb-10 text-sm text-text-2">Not written yet.</p>
      ) : (
        <ol className="mb-10 space-y-4">
          {trip.itinerary.map((day, i) => (
            <li key={i} className="flex gap-4">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-tint text-sm font-bold text-brand">{i + 1}</span>
              <div>
                <p className="font-bold text-ink">{day.title || 'Untitled'}</p>
                <p className="mt-0.5 text-[15px] whitespace-pre-line text-text">{day.body}</p>
              </div>
            </li>
          ))}
        </ol>
      )}

      <SectionTitle>Departures</SectionTitle>
      {live.length === 0 ? (
        <p className="mb-10 text-sm text-text-2">No departures.</p>
      ) : (
        <ul className="mb-10 divide-y divide-divider border-y border-divider">
          {live.map((d) => (
            <li key={d.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-[15px]">
              <span className="font-semibold text-ink">{dateRange(d.start, d.end)}</span>
              <span className="text-text-2">
                {inr(d.price)} · {d.seatsBooked}/{d.capacity} seats{d.minGroup ? ` · needs ${d.minGroup}` : ''}
                {d.published ? '' : ' · not published'}
              </span>
            </li>
          ))}
        </ul>
      )}

      <SectionTitle>Cancellation</SectionTitle>
      <p className="mb-3 text-sm text-text-2">{trip.refundRules ? 'The organiser’s own rules.' : 'Compass standard rules.'}</p>
      <RefundPreview rules={rules} />
    </div>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex gap-4 px-5 py-3 text-[15px]">
      <dt className="w-28 shrink-0 font-semibold text-text-2">{label}</dt>
      <dd className="flex-1 text-text">{children}</dd>
    </div>
  );
}
