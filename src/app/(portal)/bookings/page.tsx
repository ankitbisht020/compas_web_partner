'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { DepartureStatusBadge } from '@/components/departure-status';
import { ErrorNote, Loading, PageHeader, SeatBar, Table } from '@/components/ui';
import { errorMessage } from '@/lib/api';
import { cx, dateRange, dayMonth, inr } from '@/lib/format';
import { departuresQuery } from '@/lib/queries';

/** Every departure with its bookings; open one for the traveller list. */
export default function BookingsPage() {
  const router = useRouter();
  const [when, setWhen] = useState<'upcoming' | 'past'>('upcoming');
  const departures = useQuery(departuresQuery(when));

  return (
    <>
      <PageHeader title="Bookings" subtitle="Open a departure to see its travellers, payments and trip leader." />
      <div className="mb-2 flex gap-7 border-b border-divider">
        {(['upcoming', 'past'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setWhen(tab)}
            className={cx(
              '-mb-px border-b-2 pb-2.5 text-[15px] capitalize',
              when === tab ? 'border-brand font-bold text-brand' : 'border-transparent font-medium text-text-2 hover:text-ink',
            )}>
            {tab}
          </button>
        ))}
      </div>

      {departures.isPending ? (
        <Loading />
      ) : departures.isError ? (
        <ErrorNote onRetry={() => departures.refetch()}>{errorMessage(departures.error)}</ErrorNote>
      ) : departures.data.length === 0 ? (
        <p className="mt-4 rounded-xl bg-mist px-5 py-6 text-[15px] text-text-2">
          {when === 'upcoming' ? 'No departures coming up.' : 'No finished departures yet.'}
        </p>
      ) : (
        <Table head={['Trip', 'Dates', 'Seats', 'Booked value', 'Status', when === 'upcoming' ? 'Next payout' : '']}>
          {departures.data.map((d) => (
            <tr key={d.id} className="cursor-pointer hover:bg-mist/60" onClick={() => router.push(`/departures/${d.id}`)}>
              <td className="font-semibold text-ink">
                <Link href={`/departures/${d.id}`} onClick={(e) => e.stopPropagation()}>
                  {d.tripTitle}
                </Link>
              </td>
              <td className="whitespace-nowrap">{dateRange(d.start, d.end)}</td>
              <td>
                <SeatBar booked={d.seatsBooked} total={d.capacity} />
              </td>
              <td className="font-bold text-ink">{inr(d.bookedValue)}</td>
              <td>
                <DepartureStatusBadge status={d.status} needs={d.needs} />
              </td>
              <td className="whitespace-nowrap">{when === 'upcoming' && d.nextPayout ? dayMonth(d.nextPayout) : ''}</td>
            </tr>
          ))}
        </Table>
      )}
    </>
  );
}
