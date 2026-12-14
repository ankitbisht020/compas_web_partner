'use client';

import { useRouter } from 'next/navigation';
import { useRef, useState, type KeyboardEvent } from 'react';

import { Icon } from '@/components/icons';
import { Button, ErrorNote, Field, Input, Textarea } from '@/components/ui';
import { api, errorMessage, fieldErrors } from '@/lib/api';
import { cx, withoutKey } from '@/lib/format';
import { CATEGORIES, DIFFICULTIES, type CategoryId, type Difficulty, type TripEditor, type TripUpdate } from '@/lib/types';
import { EditorFrame, StepFooter, tripStepHref, useApplyTrip } from './editor';

type Form = {
  title: string;
  destination: string;
  days: string;
  nights: string;
  pickupCity: string;
  pickupPoint: string;
  pickupTime: string;
  ageMin: string;
  ageMax: string;
  categories: CategoryId[];
  difficulty: Difficulty;
  itinerary: { title: string; body: string }[];
  included: string[];
  excluded: string[];
};

const MAX_PHOTOS = 10;

function formFrom(editor?: TripEditor): Form {
  const t = editor?.trip;
  const num = (n: number | null | undefined) => (n == null ? '' : String(n));
  return {
    title: t?.title ?? '',
    destination: t?.destination ?? '',
    days: num(t?.days),
    nights: num(t?.nights),
    pickupCity: t?.pickupCity ?? '',
    pickupPoint: t?.pickupPoint ?? '',
    pickupTime: t?.pickupTime ?? '',
    ageMin: num(t?.ageMin),
    ageMax: num(t?.ageMax),
    categories: t?.categories ?? [],
    difficulty: t?.difficulty ?? 'Moderate',
    itinerary: t?.itinerary.length ? t.itinerary : [{ title: '', body: '' }],
    included: t?.included ?? [],
    excluded: t?.excluded ?? [],
  };
}

const toInt = (v: string) => (v.trim() === '' ? null : Number(v));

function validate(f: Form) {
  const errors: Partial<Record<keyof Form, string>> = {};
  if (f.title.trim().length < 3) errors.title = 'Enter a trip name.';
  const days = toInt(f.days);
  if (days == null || !Number.isInteger(days) || days < 1 || days > 30) errors.days = 'Between 1 and 30 days.';
  const nights = toInt(f.nights);
  if (nights != null && (!Number.isInteger(nights) || nights < 0 || nights > 30)) errors.nights = 'Between 0 and 30.';
  const min = toInt(f.ageMin);
  const max = toInt(f.ageMax);
  if ((min != null && (min < 1 || min > 99)) || (max != null && (max < 1 || max > 99))) errors.ageMin = 'Ages between 1 and 99.';
  else if (min != null && max != null && min > max) errors.ageMin = 'The lowest age must be below the highest.';
  return errors;
}

function updateFrom(f: Form): TripUpdate {
  return {
    title: f.title.trim(),
    destination: f.destination.trim(),
    days: toInt(f.days) ?? 1,
    nights: toInt(f.nights),
    pickupCity: f.pickupCity.trim(),
    pickupPoint: f.pickupPoint.trim(),
    pickupTime: f.pickupTime.trim(),
    ageMin: toInt(f.ageMin),
    ageMax: toInt(f.ageMax),
    categories: f.categories,
    difficulty: f.difficulty,
    // Days with nothing typed are dropped rather than saved blank.
    itinerary: f.itinerary.map((d) => ({ title: d.title.trim(), body: d.body.trim() })).filter((d) => d.title || d.body),
    included: f.included,
    excluded: f.excluded,
  };
}

/** Step 1: the itinerary, photos and what's included. Creates the trip when `editor` is missing. */
export function DetailsForm({ editor }: { editor?: TripEditor }) {
  const router = useRouter();
  const applyTrip = useApplyTrip();
  const [form, setForm] = useState<Form>(() => formFrom(editor));
  const [showErrors, setShowErrors] = useState(false);
  const [serverErrors, setServerErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState<'draft' | 'continue' | null>(null);

  const errors = validate(form);
  const err = (key: keyof Form) => serverErrors[key] ?? (showErrors ? errors[key] : undefined);
  const set = <K extends keyof Form>(key: K, value: Form[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setServerErrors((current) => withoutKey(current, key));
  };

  const save = async (then: 'draft' | 'continue') => {
    if (Object.keys(errors).length > 0) {
      setShowErrors(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setSaving(then);
    setError(null);
    try {
      const result = editor
        ? await api<TripEditor>(`/partner/trips/${editor.trip.id}`, { method: 'PATCH', body: updateFrom(form) })
        : await api<TripEditor>('/partner/trips', { method: 'POST', body: updateFrom(form) });
      applyTrip(result);
      if (then === 'continue') router.push(tripStepHref(result.trip.id, 2));
      else if (!editor) router.replace(tripStepHref(result.trip.id, 1));
      setSaving(null);
    } catch (e) {
      setServerErrors(fieldErrors(e));
      setError(errorMessage(e));
      setSaving(null);
    }
  };

  const toggleCategory = (id: CategoryId) =>
    set('categories', form.categories.includes(id) ? form.categories.filter((c) => c !== id) : [...form.categories, id]);

  return (
    <EditorFrame step={1} heading="Trip details" editor={editor}>
      <div className="max-w-[780px]">
        {editor?.trip.reviewNote && (
          <div className="mb-6 rounded-xl bg-danger/5 px-4 py-3 text-sm text-danger">
            <span className="font-bold">The Compass team asked for changes:</span> {editor.trip.reviewNote}
          </div>
        )}

        <div className="grid grid-cols-1 gap-x-4 gap-y-5 sm:grid-cols-3">
          <Field label="Trip name" error={err('title')} className="sm:col-span-3">
            <Input value={form.title} onChange={(e) => set('title', e.target.value)} placeholder="Kasol – Kheerganga Trek" />
          </Field>
          <Field label="Destination" error={err('destination')}>
            <Input value={form.destination} onChange={(e) => set('destination', e.target.value)} placeholder="Kasol, Himachal Pradesh" />
          </Field>
          <Field label="Days" error={err('days')}>
            <Input type="number" min={1} max={30} value={form.days} onChange={(e) => set('days', e.target.value)} placeholder="4" />
          </Field>
          <Field label="Nights" error={err('nights')}>
            <Input type="number" min={0} max={30} value={form.nights} onChange={(e) => set('nights', e.target.value)} placeholder="3" />
          </Field>
          <Field label="Pickup city" error={err('pickupCity')} hint="Travellers filter trips by this city.">
            <Input value={form.pickupCity} onChange={(e) => set('pickupCity', e.target.value)} placeholder="Delhi" />
          </Field>
          <Field label="Pickup point" error={err('pickupPoint')}>
            <Input value={form.pickupPoint} onChange={(e) => set('pickupPoint', e.target.value)} placeholder="Majnu ka Tilla" />
          </Field>
          <Field label="Pickup time" error={err('pickupTime')}>
            <Input value={form.pickupTime} onChange={(e) => set('pickupTime', e.target.value)} placeholder="9:00 pm" />
          </Field>
          <Field label="Age limit" error={err('ageMin') ?? err('ageMax')} hint="Optional">
            <div className="flex items-center gap-2">
              <Input type="number" min={1} max={99} value={form.ageMin} onChange={(e) => set('ageMin', e.target.value)} placeholder="18" aria-label="Lowest age" />
              <span className="text-text-3">–</span>
              <Input type="number" min={1} max={99} value={form.ageMax} onChange={(e) => set('ageMax', e.target.value)} placeholder="45" aria-label="Highest age" />
            </div>
          </Field>
        </div>

        <div className="mt-5 flex flex-wrap gap-x-10 gap-y-5">
          <div>
            <p className="mb-2 text-[13px] font-semibold text-text-2">Trip style</p>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((c) => (
                <Chip key={c.id} active={form.categories.includes(c.id)} onClick={() => toggleCategory(c.id)}>
                  {c.label}
                </Chip>
              ))}
            </div>
          </div>
          <div>
            <p className="mb-2 text-[13px] font-semibold text-text-2">Difficulty</p>
            <div className="flex flex-wrap gap-2">
              {DIFFICULTIES.map((d) => (
                <Chip key={d} active={form.difficulty === d} onClick={() => set('difficulty', d)}>
                  {d === 'Difficult' ? 'Hard' : d}
                </Chip>
              ))}
            </div>
          </div>
        </div>

        <Divider />
        <h2 className="text-lg font-bold text-ink">Photos</h2>
        {editor ? (
          <Photos editor={editor} />
        ) : (
          <p className="mt-2 text-sm text-text-2">Save the draft first, then add up to {MAX_PHOTOS} photos.</p>
        )}

        <Divider />
        <div className="flex items-baseline justify-between">
          <h2 className="text-lg font-bold text-ink">Day-by-day itinerary</h2>
          <span className="text-sm text-text-2">
            {form.itinerary.length} {form.itinerary.length === 1 ? 'day' : 'days'}
          </span>
        </div>
        <ol className="mt-4 space-y-5">
          {form.itinerary.map((day, i) => (
            <li key={i} className="flex gap-4">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-brand text-sm font-bold text-white">{i + 1}</span>
              <div className="flex-1 space-y-3">
                <Field label={`Day ${i + 1} title`}>
                  <Input
                    value={day.title}
                    onChange={(e) => set('itinerary', form.itinerary.map((d, j) => (j === i ? { ...d, title: e.target.value } : d)))}
                    placeholder={i === 0 ? 'Leave Delhi' : 'Kasol'}
                  />
                </Field>
                <Field label="What happens">
                  <Textarea
                    value={day.body}
                    onChange={(e) => set('itinerary', form.itinerary.map((d, j) => (j === i ? { ...d, body: e.target.value } : d)))}
                    placeholder={i === 0 ? 'Overnight Volvo from Majnu ka Tilla at 9:00 pm.' : 'Check in to camp, walk to Chalal village, bonfire night.'}
                  />
                </Field>
              </div>
              {form.itinerary.length > 1 && (
                <button
                  type="button"
                  className="mt-7 h-fit rounded-lg p-1.5 text-text-3 hover:bg-mist hover:text-danger"
                  aria-label={`Remove day ${i + 1}`}
                  onClick={() => set('itinerary', form.itinerary.filter((_, j) => j !== i))}>
                  <Icon name="close" size={18} />
                </button>
              )}
            </li>
          ))}
        </ol>
        {form.itinerary.length < 30 && (
          <Button variant="outline" size="sm" className="mt-5 border-brand text-brand" onClick={() => set('itinerary', [...form.itinerary, { title: '', body: '' }])}>
            + Add day {form.itinerary.length + 1}
          </Button>
        )}

        <Divider />
        <div className="grid gap-8 sm:grid-cols-2">
          <ItemList title="Included" items={form.included} onChange={(v) => set('included', v)} placeholder="e.g. First-aid kit" />
          <ItemList title="Not included" items={form.excluded} onChange={(v) => set('excluded', v)} placeholder="e.g. Porter charges" />
        </div>

        {error && (
          <div className="mt-8">
            <ErrorNote>{error}</ErrorNote>
          </div>
        )}

        <StepFooter
          left={
            <Button variant="link" onClick={() => save('draft')} loading={saving === 'draft'} disabled={saving !== null}>
              {editor?.trip.status === 'published' ? 'Save changes' : 'Save draft'}
            </Button>
          }
          right={
            <Button onClick={() => save('continue')} loading={saving === 'continue'} disabled={saving !== null}>
              Continue to departures
            </Button>
          }
        />
      </div>
    </EditorFrame>
  );
}

function Divider() {
  return <hr className="my-8 h-1.5 border-0 bg-mist" />;
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cx(
        'rounded-full border px-4 py-1.5 text-sm font-semibold',
        active ? 'border-brand bg-brand-tint text-brand' : 'border-line bg-white text-text hover:bg-mist',
      )}>
      {children}
    </button>
  );
}

/** Chips with × plus a box to add more (Enter adds). */
function ItemList({ title, items, onChange, placeholder }: { title: string; items: string[]; onChange: (items: string[]) => void; placeholder: string }) {
  const [draft, setDraft] = useState('');
  const add = () => {
    const value = draft.trim().slice(0, 80);
    if (value && !items.includes(value) && items.length < 30) onChange([...items, value]);
    setDraft('');
  };
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      add();
    }
  };
  return (
    <div>
      <h2 className="text-lg font-bold text-ink">{title}</h2>
      <div className="mt-3 flex flex-wrap gap-2">
        {items.map((item) => (
          <span key={item} className="inline-flex items-center gap-1.5 rounded-full bg-field py-1.5 pr-2 pl-3 text-sm font-semibold text-text">
            {item}
            <button type="button" aria-label={`Remove ${item}`} className="text-text-3 hover:text-danger" onClick={() => onChange(items.filter((i) => i !== item))}>
              <Icon name="close" size={14} />
            </button>
          </span>
        ))}
      </div>
      <Field label="Add an item" className="mt-3">
        <div className="flex gap-2">
          <Input value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={onKey} onBlur={add} placeholder={placeholder} />
        </div>
      </Field>
    </div>
  );
}

/** Upload, remove and reorder; the first photo is the cover. Changes save straight away. */
function Photos({ editor }: { editor: TripEditor }) {
  const applyTrip = useApplyTrip();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { photos } = editor.trip;
  const tripUrl = `/partner/trips/${editor.trip.id}`;

  const run = async (call: () => Promise<TripEditor>) => {
    setBusy(true);
    setError(null);
    try {
      applyTrip(await call());
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const upload = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const form = new FormData();
    for (const file of Array.from(files)) form.append('photos', file);
    void run(() => api<TripEditor>(`${tripUrl}/photos`, { method: 'POST', body: form }));
    if (input.current) input.current.value = '';
  };

  const move = (index: number, by: -1 | 1) => {
    const ids = photos.map((p) => p.id);
    const [moved] = ids.splice(index, 1);
    ids.splice(index + by, 0, moved!);
    void run(() => api<TripEditor>(`${tripUrl}/photos`, { method: 'PUT', body: { ids } }));
  };

  return (
    <div className="mt-3">
      <div className="flex flex-wrap gap-3">
        {photos.length < MAX_PHOTOS && (
          <button
            type="button"
            disabled={busy}
            onClick={() => input.current?.click()}
            className="flex h-[100px] w-[150px] flex-col items-center justify-center rounded-xl border-2 border-dashed border-line text-brand hover:bg-mist disabled:opacity-60">
            <Icon name="upload" size={20} />
            <span className="mt-1 text-sm font-bold">{busy ? 'Saving…' : 'Add photos'}</span>
            <span className="text-xs text-text-2">JPG or PNG, up to {MAX_PHOTOS}</span>
          </button>
        )}
        {photos.map((photo, i) => (
          <figure key={photo.id} className="group relative h-[100px] w-[150px] overflow-hidden rounded-xl bg-field">
            {/* eslint-disable-next-line @next/next/no-img-element -- the API already resizes uploads */}
            <img src={photo.url} alt={`Trip photo ${i + 1}`} className="size-full object-cover" />
            {i === 0 && <span className="absolute top-1.5 left-1.5 rounded-full bg-navy/80 px-2 py-0.5 text-[11px] font-bold text-white">Cover</span>}
            <div className="absolute inset-x-0 bottom-0 flex justify-between bg-gradient-to-t from-black/60 p-1.5 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100">
              <div className="flex gap-1">
                <PhotoButton label="Move earlier" disabled={busy || i === 0} onClick={() => move(i, -1)} icon="chevron-left" />
                <PhotoButton label="Move later" disabled={busy || i === photos.length - 1} onClick={() => move(i, 1)} icon="chevron-right" />
              </div>
              <PhotoButton
                label="Remove photo"
                disabled={busy}
                icon="close"
                onClick={() => {
                  if (window.confirm('Remove this photo?')) void run(() => api<TripEditor>(`${tripUrl}/photos/${photo.id}`, { method: 'DELETE' }));
                }}
              />
            </div>
          </figure>
        ))}
      </div>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => upload(e.target.files)} />
      {error && <p className="mt-2 text-[13px] text-danger">{error}</p>}
      <p className="mt-2 text-[13px] text-text-2">The first photo is the cover on Explore. Photos save as soon as you add them.</p>
    </div>
  );
}

function PhotoButton({ label, icon, onClick, disabled }: { label: string; icon: 'chevron-left' | 'chevron-right' | 'close'; onClick: () => void; disabled: boolean }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className="flex size-7 items-center justify-center rounded-full bg-white/90 text-ink hover:bg-white disabled:opacity-40">
      <Icon name={icon} size={14} />
    </button>
  );
}
