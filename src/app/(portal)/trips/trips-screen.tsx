'use client';

import { useQuery } from '@tanstack/react-query';
import type { Route } from 'next';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { Icon } from '@/components/icons';
import { TripStatusBadge } from '@/components/trip-status';
import { ButtonLink, ErrorNote, Loading, PageHeader, Table } from '@/components/ui';
import { errorMessage } from '@/lib/api';
import { cx, dateRange, inr } from '@/lib/format';
import { tripsQuery } from '@/lib/queries';
import type { TripListItem, TripStatus } from '@/lib/types';
import { tripStepHref } from './editor';

type Tab = 'all' | Exclude<TripStatus, 'archived'>;

const TABS: { id: Tab; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'published', label: 'Live' },
  { id: 'in_review', label: 'In review' },
  { id: 'draft', label: 'Drafts' },
];

/** Where each trip's action goes, and what it's called. */
function actionFor(trip: TripListItem): { label: string; href: Route } {
  if (trip.status === 'in_review') return { label: 'View', href: tripStepHref(trip.id, 4) };
  return { label: trip.status === 'draft' ? 'Finish' : 'Edit', href: tripStepHref(trip.id, 1) };
}

export function TripsScreen() {
  const router = useRouter();
  const trips = useQuery(tripsQuery);
  const [tab, setTab] = useState<Tab>('all');

  return (
    <>
      <PageHeader
        title="Trips and departures"
        subtitle="A trip is the itinerary. Each trip can have many dated departures."
        actions={
          <ButtonLink href="/trips/new">
            <Icon name="plus" size={18} /> Create trip
          </ButtonLink>
        }
      />

      {trips.isPending ? (
        <Loading />
      ) : trips.isError ? (
        <ErrorNote onRetry={() => trips.refetch()}>{errorMessage(trips.error)}</ErrorNote>
      ) : trips.data.trips.length === 0 ? (
        <div className="rounded-2xl bg-mist px-6 py-10 text-center">
          <p className="text-lg font-bold text-ink">No trips yet</p>
          <p className="mx-auto mt-1 max-w-md text-[15px] text-text-2">
            Create your first trip: the itinerary, photos and what&apos;s included. Then add the dates you&apos;re running it.
          </p>
          <ButtonLink href="/trips/new" className="mt-5">
            <Icon name="plus" size={18} /> Create trip
          </ButtonLink>
        </div>
      ) : (
        <>
          <div className="mb-2 flex gap-7 border-b border-divider">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={cx(
                  '-mb-px border-b-2 pb-2.5 text-[15px]',
                  tab === t.id ? 'border-brand font-bold text-brand' : 'border-transparent font-medium text-text-2 hover:text-ink',
                )}>
                {t.label} · {trips.data.counts[t.id === 'all' ? 'all' : t.id]}
              </button>
            ))}
          </div>

          <Table head={['Trip', 'Status', 'Next departure', 'Departures', 'Seats booked', 'Rating', '']}>
            {trips.data.trips
              .filter((trip) => tab === 'all' || trip.status === tab)
              .map((trip) => {
                const action = actionFor(trip);
                return (
                  <tr key={trip.id} className="cursor-pointer hover:bg-mist/60" onClick={() => router.push(action.href)}>
                    <td>
                      <p className="font-bold text-ink">{trip.title}</p>
                      <p className="text-[13px] text-text-2">
                        {trip.days} {trip.days === 1 ? 'day' : 'days'} · {trip.fromPrice ? `from ${inr(trip.fromPrice)}` : 'price not set'}
                      </p>
                      {trip.reviewNote && <p className="mt-1 max-w-sm text-[13px] text-danger">Compass: {trip.reviewNote}</p>}
                    </td>
                    <td>
                      <TripStatusBadge status={trip.status} sentBack={!!trip.reviewNote} />
                    </td>
                    <td className="whitespace-nowrap">
                      {trip.nextDeparture ? dateRange(trip.nextDeparture.start, trip.nextDeparture.end) : 'Not set'}
                    </td>
                    <td>{trip.upcomingDepartures > 0 ? `${trip.upcomingDepartures} upcoming` : 'None yet'}</td>
                    <td className="font-bold text-ink">{trip.seatsTotal > 0 ? `${trip.seatsBooked} / ${trip.seatsTotal}` : '–'}</td>
                    <td>{trip.reviewCount > 0 && trip.rating ? trip.rating : 'New'}</td>
                    <td className="text-right">
                      <Link href={action.href} className="font-bold text-brand hover:underline" onClick={(e) => e.stopPropagation()}>
                        {action.label}
                      </Link>
                    </td>
                  </tr>
                );
              })}
          </Table>
          <p className="mt-5 text-[13px] text-text-2">
            Your first 3 trips are checked by the Compass team before they go live, usually within a day.
          </p>
        </>
      )}
    </>
  );
}
