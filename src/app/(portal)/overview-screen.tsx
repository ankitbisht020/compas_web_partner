'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { DepartureStatusBadge } from '@/components/departure-status';
import { Icon } from '@/components/icons';
import { PayoutBreakdown } from '@/components/payout-breakdown';
import { ButtonLink, ErrorNote, Loading, PageHeader, SeatBar, SectionTitle, Stat, StatRow, Table } from '@/components/ui';
import { errorMessage } from '@/lib/api';
import { dateRange, dayMonth, greeting, inr, longToday, weekdayDayMonth } from '@/lib/format';
import { overviewQuery } from '@/lib/queries';

export function OverviewScreen() {
  const router = useRouter();
  const overview = useQuery(overviewQuery);

  if (overview.isPending) return <Loading />;
  if (overview.isError) return <ErrorNote onRetry={() => overview.refetch()}>{errorMessage(overview.error)}</ErrorNote>;

  const { organiserName, enquiriesWaiting, stats, departures, payouts, example } = overview.data;
  const enquiries = enquiriesWaiting > 0 ? ` · ${enquiriesWaiting} ${enquiriesWaiting === 1 ? 'enquiry' : 'enquiries'} waiting for a quote` : '';

  return (
    <>
      <PageHeader
        title={`${greeting()}, ${organiserName}`}
        subtitle={`${longToday()}${enquiries}`}
        actions={
          <ButtonLink href="/trips/new">
            <Icon name="plus" size={18} /> Create trip
          </ButtonLink>
        }
      />

      <StatRow>
        <Stat
          label="Upcoming departures"
          value={stats.upcomingDepartures}
          note={stats.nextLeaves ? `Next leaves ${weekdayDayMonth(stats.nextLeaves)}` : 'None scheduled'}
        />
        <Stat
          label="Seats booked"
          value={
            <>
              {stats.seatsBooked}
              <span className="text-lg font-medium text-text-2"> of {stats.seatsTotal}</span>
            </>
          }
          note={`Across all ${stats.upcomingDepartures} departures`}
        />
        <Stat label="Booked value" value={inr(stats.bookedValue)} note="Before commission and fees" />
        <Stat
          label="Rating"
          value={stats.rating ?? '–'}
          note={stats.reviewCount > 0 ? `${stats.reviewCount} ${stats.reviewCount === 1 ? 'review' : 'reviews'}` : 'No reviews yet'}
        />
      </StatRow>

      <div className="grid gap-10 xl:grid-cols-[1fr_290px]">
        <section>
          <SectionTitle
            action={
              <Link href="/bookings" className="text-sm font-bold text-brand hover:underline">
                View all
              </Link>
            }>
            Upcoming departures
          </SectionTitle>
          {departures.length === 0 ? (
            <p className="rounded-xl bg-mist px-5 py-6 text-[15px] text-text-2">
              No departures coming up. Add dates to a trip to start taking bookings.
            </p>
          ) : (
            <Table head={['Trip', 'Dates', 'Seats', 'Booked value', 'Status', 'Next payout']}>
              {departures.map((d) => (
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
                  <td className="whitespace-nowrap">{d.nextPayout ? dayMonth(d.nextPayout) : '–'}</td>
                </tr>
              ))}
            </Table>
          )}
        </section>

        <aside>
          <SectionTitle>Next payouts</SectionTitle>
          {payouts.length === 0 ? (
            <p className="text-sm text-text-2">Payouts appear here once travellers book.</p>
          ) : (
            <ul className="divide-y divide-divider">
              {payouts.map((p) => (
                <li key={`${p.departureId}-${p.part}`} className="flex justify-between gap-3 py-3">
                  <div>
                    <p className="text-[15px] font-bold text-ink">{weekdayDayMonth(p.date)}</p>
                    <p className="text-[13px] text-text-2">
                      {p.tripTitle.split(' – ')[0]} {dateRange(p.start, p.end)} · {p.part === 'before' ? '25% before trip' : '75% after trip'}
                    </p>
                  </div>
                  <p className="text-[15px] font-bold text-ink">{inr(p.amount)}</p>
                </li>
              ))}
            </ul>
          )}
          {example && (
            <div className="mt-6">
              <PayoutBreakdown payout={example} />
            </div>
          )}
        </aside>
      </div>
    </>
  );
}
