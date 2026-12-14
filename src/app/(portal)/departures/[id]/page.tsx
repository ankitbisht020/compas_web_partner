'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState, type FormEvent } from 'react';

import { DepartureStatusBadge } from '@/components/departure-status';
import { Icon } from '@/components/icons';
import { Badge, Button, ErrorNote, Field, Input, Loading, PageHeader, Stat, StatRow, Table } from '@/components/ui';
import { api, errorMessage, fieldErrors } from '@/lib/api';
import { dayMonth, inr, initialsOf, longDateRange, phone, weekdayDayMonth } from '@/lib/format';
import { manifestQuery } from '@/lib/queries';
import type { Manifest, Traveller } from '@/lib/types';

const FIRST_ROWS = 8;

/** One departure: who's coming, what they've paid, and the trip leader. */
export default function DeparturePage() {
  const { id } = useParams<{ id: string }>();
  const manifest = useQuery(manifestQuery(id));
  const [showAll, setShowAll] = useState(false);
  const [editingLeader, setEditingLeader] = useState(false);

  if (manifest.isPending) return <Loading />;
  if (manifest.isError) return <ErrorNote onRetry={() => manifest.refetch()}>{errorMessage(manifest.error)}</ErrorNote>;

  const { departure: d, money, travellers } = manifest.data;
  const shown = showAll ? travellers : travellers.slice(0, FIRST_ROWS);
  const pickup = [d.pickupPoint, d.pickupTime ? `${weekdayDayMonth(d.start).split(' ')[0]} ${d.pickupTime}` : null].filter(Boolean).join(', ');

  return (
    <div className="max-w-[1100px]">
      <PageHeader
        breadcrumb={
          <>
            <Link href="/bookings" className="text-brand hover:underline">
              Bookings
            </Link>
            {' › '}
            <Link href={`/trips/${d.tripId}`} className="hover:underline">
              {d.tripTitle}
            </Link>
          </>
        }
        title={`${longDateRange(d.start, d.end)} departure`}
        subtitle={
          <>
            {pickup && `Pickup ${pickup} · `}Bookings close {dayMonth(d.bookingsCloseOn)}
            <span className="ml-3 align-middle">
              <DepartureStatusBadge status={d.status} needs={d.needs} />
            </span>
          </>
        }
        actions={
          travellers.length > 0 && (
            // A plain link so the browser downloads the file the API names.
            <a
              href={`/api/v1/partner/departures/${encodeURIComponent(d.id)}/travellers.csv`}
              className="inline-flex h-11 items-center gap-2 rounded-full border border-line px-5 text-[15px] font-bold text-text hover:bg-mist">
              <Icon name="download" size={18} /> Export CSV
            </a>
          )
        }
      />

      <StatRow>
        <Stat
          label="Seats booked"
          value={
            <>
              {d.seatsBooked}
              <span className="text-lg font-medium text-text-2"> of {d.capacity}</span>
            </>
          }
          note={d.minGroup ? `Minimum group ${d.minGroup}` : undefined}
        />
        <Stat label="Collected so far" value={inr(money.collected)} />
        <Stat
          label="Balance pending"
          value={inr(money.balancePending)}
          tone={money.balancePending > 0 ? 'warn' : undefined}
          note={
            money.balancePending > 0
              ? `${money.balanceTravellers} ${money.balanceTravellers === 1 ? 'traveller' : 'travellers'} · due ${dayMonth(money.balanceDueDate)}`
              : 'Everyone has paid in full'
          }
        />
        <div className="pr-6 lg:pl-6">
          <p className="text-sm font-medium text-text-2">Trip leader</p>
          <p className="mt-2 text-lg font-bold text-ink">{d.leader ? d.leader.name : 'Not added yet'}</p>
          {d.leader && <p className="text-[13px] text-text-2">{phone(d.leader.phone)}</p>}
          <button type="button" className="mt-0.5 text-[13px] font-bold text-brand hover:underline" onClick={() => setEditingLeader(true)}>
            {d.leader ? 'Change leader or group link' : `Add before ${dayMonth(d.leaderSharedFrom)}`}
          </button>
        </div>
      </StatRow>

      {editingLeader && <LeaderForm manifest={manifest.data} onDone={() => setEditingLeader(false)} />}

      {travellers.length === 0 ? (
        <p className="rounded-xl bg-mist px-5 py-6 text-[15px] text-text-2">No bookings on this departure yet.</p>
      ) : (
        <>
          <Table head={['Traveller', 'Age · gender', 'Phone', 'Emergency contact', 'Booking', 'Payment']}>
            {shown.map((t, i) => (
              <TravellerRow key={`${t.bookingId}-${i}`} traveller={t} />
            ))}
          </Table>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            {travellers.length > FIRST_ROWS ? (
              <button type="button" className="text-[15px] font-bold text-brand hover:underline" onClick={() => setShowAll(!showAll)}>
                {showAll ? 'Show fewer' : `Show all ${travellers.length} travellers`}
              </button>
            ) : (
              <span />
            )}
            <p className="text-[13px] text-text-2">Phone numbers and emergency contacts are only for running this trip.</p>
          </div>
        </>
      )}
    </div>
  );
}

function TravellerRow({ traveller: t }: { traveller: Traveller }) {
  return (
    <tr>
      <td>
        <div className="flex items-center gap-2.5">
          {t.avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- the API already resizes avatars
            <img src={t.avatarUrl} alt="" className="size-8 rounded-full object-cover" />
          ) : (
            <span className="flex size-8 items-center justify-center rounded-full bg-brand-tint text-xs font-bold text-brand">{initialsOf(t.name)}</span>
          )}
          <span className="font-semibold text-ink">{t.name}</span>
        </div>
      </td>
      <td className="whitespace-nowrap">
        {t.age} · {t.gender[0]}
      </td>
      <td className="whitespace-nowrap">
        <a href={`tel:+91${t.phone}`} className="hover:text-brand">
          {phone(t.phone)}
        </a>
      </td>
      <td className="max-w-[260px]">
        {t.emergency ? (
          `${t.emergency.name} · ${phone(t.emergency.phone)}`
        ) : t.bookedBy ? (
          <span className="text-text-2">Booked by {t.bookedBy.name}</span>
        ) : (
          <span className="text-text-3">Not given</span>
        )}
      </td>
      <td className="whitespace-nowrap">{t.bookingId}</td>
      <td>
        {t.payment.status === 'paid' ? (
          <Badge tone="green">Paid in full</Badge>
        ) : (
          <Badge tone="orange">
            {inr(t.payment.amount)} due {dayMonth(t.payment.dueDate)}
          </Badge>
        )}
      </td>
    </tr>
  );
}

/** Trip leader (shown to travellers two days before) and the WhatsApp group link. */
function LeaderForm({ manifest, onDone }: { manifest: Manifest; onDone: () => void }) {
  const queryClient = useQueryClient();
  const d = manifest.departure;
  const [name, setName] = useState(d.leader?.name ?? '');
  const [leaderPhone, setLeaderPhone] = useState(d.leader?.phone ?? '');
  const [link, setLink] = useState(d.groupChatUrl ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const problems: Record<string, string> = {};
    if (name.trim() && name.trim().length < 2) problems.leaderName = 'Enter the leader’s name.';
    if (name.trim() && !/^[6-9]\d{9}$/.test(leaderPhone)) problems.leaderPhone = 'Enter their 10-digit mobile number.';
    if (!name.trim() && leaderPhone) problems.leaderName = 'Enter the leader’s name.';
    if (link.trim() && !link.trim().startsWith('https://chat.whatsapp.com/')) problems.groupChatUrl = 'Use a WhatsApp group invite link (https://chat.whatsapp.com/…).';
    if (Object.keys(problems).length > 0) {
      setErrors(problems);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const updated = await api<Manifest>(`/partner/departures/${encodeURIComponent(d.id)}/leader`, {
        method: 'PATCH',
        body: { leaderName: name.trim() || null, leaderPhone: leaderPhone || null, groupChatUrl: link.trim() || null },
      });
      queryClient.setQueryData(manifestQuery(d.id).queryKey, updated);
      onDone();
    } catch (e2) {
      setErrors(fieldErrors(e2));
      setError(errorMessage(e2));
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="mb-8 rounded-2xl border border-divider p-5" noValidate>
      <h2 className="text-lg font-bold text-ink">Trip leader and group chat</h2>
      <p className="mt-1 text-[13px] text-text-2">
        Travellers see the leader&apos;s name and number from {weekdayDayMonth(d.leaderSharedFrom)}. The WhatsApp link is shown to confirmed
        travellers until the trip ends.
      </p>
      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <Field label="Leader's name" error={errors.leaderName}>
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Karan Thakur" />
        </Field>
        <Field label="Leader's mobile" error={errors.leaderPhone}>
          <Input inputMode="numeric" value={leaderPhone} onChange={(e) => setLeaderPhone(e.target.value.replace(/\D/g, '').slice(-10))} placeholder="98160 43210" />
        </Field>
        <Field label="WhatsApp group link" error={errors.groupChatUrl} hint="Optional">
          <Input value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://chat.whatsapp.com/…" />
        </Field>
      </div>
      {error && Object.keys(errors).length === 0 && (
        <div className="mt-4">
          <ErrorNote>{error}</ErrorNote>
        </div>
      )}
      <div className="mt-4 flex gap-3">
        <Button type="submit" size="sm" loading={saving}>
          Save
        </Button>
        <Button variant="link" size="sm" onClick={onDone} disabled={saving}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
