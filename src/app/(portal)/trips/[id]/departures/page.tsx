'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';

import { Badge, Button, ButtonLink, ErrorNote, Field, Input, Select, Table } from '@/components/ui';
import { api, errorMessage, fieldErrors } from '@/lib/api';
import { addDaysIso, dateRange, inr, todayInIndia, weekdayDayMonth, withoutKey } from '@/lib/format';
import type { SeatPayout, TripDeparture, TripEditor } from '@/lib/types';
import { EditorFrame, StepFooter, tripStepHref, useApplyTrip, useTripEditor } from '../../editor';

export default function DeparturesStepPage() {
  const { editor, fallback } = useTripEditor();
  return editor ? <DeparturesStep editor={editor} /> : fallback;
}

function DeparturesStep({ editor }: { editor: TripEditor }) {
  const router = useRouter();
  const [editing, setEditing] = useState<TripDeparture | null>(null);
  const { trip, departures } = editor;

  return (
    <EditorFrame step={2} heading="Departures and price" editor={editor}>
      {departures.length === 0 ? (
        <p className="rounded-xl bg-mist px-5 py-5 text-[15px] text-text-2">No departures yet. Add the dates you&apos;re running this trip below.</p>
      ) : (
        <Table head={['Dates', 'Seats', 'Price per person', 'Advance', 'Balance due', 'Min group', 'Status', '']}>
          {departures.map((d) => (
            <tr key={d.id} className={editing?.id === d.id ? 'bg-brand-tint/40' : undefined}>
              <td className="font-semibold whitespace-nowrap text-ink">{dateRange(d.start, d.end)}</td>
              <td>{d.capacity}</td>
              <td className="font-bold text-ink">{inr(d.price)}</td>
              <td>30%</td>
              <td className="whitespace-nowrap">7 days before</td>
              <td>{d.minGroup ?? '–'}</td>
              <td>
                <DepartureState departure={d} />
              </td>
              <td className="text-right whitespace-nowrap">
                {d.hasBookings && (
                  <Link href={`/departures/${d.id}`} className="mr-4 font-bold text-brand hover:underline">
                    Manage
                  </Link>
                )}
                {!d.cancelled && (
                  <button type="button" className="font-bold text-brand hover:underline" onClick={() => setEditing(d)}>
                    Edit
                  </button>
                )}
              </td>
            </tr>
          ))}
        </Table>
      )}

      <hr className="my-8 h-1.5 border-0 bg-mist" />
      <DepartureForm key={editing?.id ?? 'new'} editor={editor} departure={editing} onDone={() => setEditing(null)} />

      <StepFooter
        right={
          <>
            <ButtonLink variant="outline" href={tripStepHref(trip.id, 1)}>
              Back
            </ButtonLink>
            <Button onClick={() => router.push(tripStepHref(trip.id, 3))}>Continue to cancellation</Button>
          </>
        }
      />
    </EditorFrame>
  );
}

function DepartureState({ departure: d }: { departure: TripDeparture }) {
  if (d.cancelled) return <Badge tone="red">Cancelled</Badge>;
  if (d.start <= todayInIndia()) return <Badge tone="grey">Finished</Badge>;
  if (!d.published) return <Badge tone="grey">Not published</Badge>;
  if (d.seatsBooked >= d.capacity) return <Badge tone="green">Full · {d.seatsBooked} booked</Badge>;
  return <Badge tone="blue">Open · {d.seatsBooked} booked</Badge>;
}

type Form = { start: string; capacity: string; price: string; minGroup: string; bookingsCloseDays: string; published: boolean };

const CLOSE_OPTIONS = [0, 1, 2, 3, 5, 7, 10, 14];

/** Add a departure, or edit one (`departure` set). Dates of departures with bookings can't change. */
function DepartureForm({ editor, departure, onDone }: { editor: TripEditor; departure: TripDeparture | null; onDone: () => void }) {
  const applyTrip = useApplyTrip();
  const { trip, departures } = editor;
  const last = departures.at(-1);
  const [form, setForm] = useState<Form>(() =>
    departure
      ? {
          start: departure.start,
          capacity: String(departure.capacity),
          price: String(departure.price),
          minGroup: departure.minGroup == null ? '' : String(departure.minGroup),
          bookingsCloseDays: String(departure.bookingsCloseDays),
          published: departure.published,
        }
      : // A new departure starts from the last one's numbers.
        {
          start: '',
          capacity: last ? String(last.capacity) : '',
          price: last ? String(last.price) : '',
          minGroup: last?.minGroup ? String(last.minGroup) : '',
          bookingsCloseDays: '2',
          published: true,
        },
  );
  const [serverErrors, setServerErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState<'save' | 'delete' | null>(null);
  const set = <K extends keyof Form>(key: K, value: Form[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setServerErrors((current) => withoutKey(current, key));
  };

  const days = trip.days ?? 1;
  const end = form.start ? addDaysIso(form.start, days - 1) : '';
  const price = Number(form.price);
  const dateLocked = !!departure?.hasBookings;
  const preview = usePayoutPreview(Number.isInteger(price) && price >= 100 ? price : null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const errors: Record<string, string> = {};
    if (!form.start) errors.start = 'Choose the start date.';
    else if (form.start <= todayInIndia() && !dateLocked) errors.start = 'The start date must be in the future.';
    const capacity = Number(form.capacity);
    if (!Number.isInteger(capacity) || capacity < 1 || capacity > 100) errors.capacity = 'Between 1 and 100 seats.';
    else if (departure && capacity < departure.seatsBooked) errors.capacity = `${departure.seatsBooked} seats are already booked.`;
    if (!Number.isInteger(price) || price < 100) errors.price = 'Enter the price per person.';
    const minGroup = form.minGroup.trim() === '' ? null : Number(form.minGroup);
    if (minGroup != null && (!Number.isInteger(minGroup) || minGroup < 1 || minGroup > capacity)) errors.minGroup = 'Between 1 and the number of seats.';
    if (Object.keys(errors).length > 0) {
      setServerErrors(errors);
      return;
    }

    const body = {
      ...(dateLocked ? {} : { start: form.start }),
      capacity,
      price,
      minGroup,
      bookingsCloseDays: Number(form.bookingsCloseDays),
      published: form.published,
    };
    setSaving('save');
    setError(null);
    try {
      applyTrip(
        departure
          ? await api<TripEditor>(`/partner/departures/${departure.id}`, { method: 'PATCH', body })
          : await api<TripEditor>(`/partner/trips/${trip.id}/departures`, { method: 'POST', body }),
      );
      onDone();
      if (!departure) setForm((f) => ({ ...f, start: '' }));
    } catch (e2) {
      setServerErrors(fieldErrors(e2));
      setError(errorMessage(e2));
    } finally {
      setSaving(null);
    }
  };

  const remove = async () => {
    if (!departure || !window.confirm(`Delete the ${dateRange(departure.start, departure.end)} departure?`)) return;
    setSaving('delete');
    setError(null);
    try {
      applyTrip(await api<TripEditor>(`/partner/departures/${departure.id}`, { method: 'DELETE' }));
      onDone();
    } catch (e2) {
      setError(errorMessage(e2));
      setSaving(null);
    }
  };

  const err = (key: string) => serverErrors[key];

  return (
    <form onSubmit={submit} noValidate>
      <h2 className="text-lg font-bold text-ink">{departure ? `Edit the ${dateRange(departure.start, departure.end)} departure` : 'Add a departure'}</h2>
      <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-5 lg:grid-cols-4">
        <Field label="Start date" error={err('start')} hint={dateLocked ? 'Has bookings, so the date is fixed.' : undefined}>
          <Input type="date" value={form.start} min={addDaysIso(todayInIndia(), 1)} onChange={(e) => set('start', e.target.value)} disabled={dateLocked} />
        </Field>
        <Field label="End date" hint={`${days} ${days === 1 ? 'day' : 'days'}, from the trip details`}>
          <Input value={end ? weekdayDayMonth(end) : ''} readOnly placeholder="Set by the start date" className="text-text-2" />
        </Field>
        <Field label="Total seats" error={err('capacity')}>
          <Input type="number" min={1} max={100} value={form.capacity} onChange={(e) => set('capacity', e.target.value)} placeholder="20" />
        </Field>
        <Field label="Price per person, GST incl." error={err('price')}>
          <div className="relative">
            <span className="absolute top-1/2 left-4 -translate-y-1/2 text-text-2">₹</span>
            <Input type="number" min={100} value={form.price} onChange={(e) => set('price', e.target.value)} placeholder="7999" className="pl-8" />
          </div>
        </Field>
        <Field label="Advance to book" hint="Same on every Compass trip">
          <Input value="30%" readOnly className="text-text-2" />
        </Field>
        <Field label="Balance due">
          <Input value="7 days before" readOnly className="text-text-2" />
        </Field>
        <Field label="Minimum group size" error={err('minGroup')} hint="Optional">
          <Input type="number" min={1} value={form.minGroup} onChange={(e) => set('minGroup', e.target.value)} placeholder="8" />
        </Field>
        <Field label="Bookings close" error={err('bookingsCloseDays')}>
          <Select value={form.bookingsCloseDays} onChange={(e) => set('bookingsCloseDays', e.target.value)}>
            {CLOSE_OPTIONS.map((n) => (
              <option key={n} value={n}>
                {n === 0 ? 'On the start date' : `${n} ${n === 1 ? 'day' : 'days'} before`}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      <label className="mt-5 flex items-center gap-3 text-[15px]">
        <input type="checkbox" className="size-5 accent-brand" checked={form.published} onChange={(e) => set('published', e.target.checked)} />
        Published: travellers can see and book this departure
      </label>

      {error && Object.keys(serverErrors).length === 0 && (
        <div className="mt-5">
          <ErrorNote>{error}</ErrorNote>
        </div>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <Button type="submit" variant="outline" className="border-brand text-brand" loading={saving === 'save'} disabled={saving !== null}>
          {departure ? 'Save departure' : 'Add departure'}
        </Button>
        {departure && (
          <>
            <Button variant="link" onClick={onDone} disabled={saving !== null}>
              Cancel
            </Button>
            {!departure.hasBookings && (
              <Button variant="link" className="ml-auto text-danger" onClick={remove} loading={saving === 'delete'} disabled={saving !== null}>
                Delete departure
              </Button>
            )}
          </>
        )}
      </div>

      {preview && (
        <div className="mt-6 rounded-2xl bg-mist px-5 py-4">
          <p className="text-[15px] font-bold text-ink">
            At {inr(preview.price)} you receive {inr(preview.net)} per seat
          </p>
          <p className="mt-1 text-[13px] text-text-2">
            {preview.commissionRate === 0
              ? 'Launch offer: no commission. After the gateway fee 2% + GST, GST TCS 0.5% and TDS 0.1%.'
              : `After ${Math.round(preview.commissionRate * 100)}% commission + GST, gateway fee 2% + GST, GST TCS 0.5% and TDS 0.1%.`}{' '}
            Paid 25% five days before departure and 75% two days after.
          </p>
        </div>
      )}
    </form>
  );
}

/** What the organiser receives per seat at a price, from the API (it knows the launch offer). */
function usePayoutPreview(price: number | null) {
  const [debounced, setDebounced] = useState(price);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(price), 300);
    return () => clearTimeout(timer);
  }, [price]);
  const query = useQuery({
    queryKey: ['partner', 'payout-preview', debounced],
    queryFn: async () => (await api<{ payout: SeatPayout }>(`/partner/payout-preview?price=${debounced}`)).payout,
    enabled: debounced != null,
    staleTime: 5 * 60_000,
  });
  return debounced != null ? query.data : undefined;
}
