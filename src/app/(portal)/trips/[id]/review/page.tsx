'use client';

import Link from 'next/link';
import { useState } from 'react';

import { Icon } from '@/components/icons';
import { TripStatusBadge } from '@/components/trip-status';
import { Button, ButtonLink, ErrorNote } from '@/components/ui';
import { api, errorMessage } from '@/lib/api';
import { dateRange, inr } from '@/lib/format';
import { useMe } from '@/lib/queries';
import { CATEGORIES, type TripEditor } from '@/lib/types';
import { EditorFrame, StepFooter, tripStepHref, useApplyTrip, useTripEditor } from '../../editor';

export default function ReviewStepPage() {
  const { editor, fallback } = useTripEditor();
  return editor ? <ReviewStep editor={editor} /> : fallback;
}

function ReviewStep({ editor }: { editor: TripEditor }) {
  const applyTrip = useApplyTrip();
  const application = useMe().data?.organiser?.application.status;
  const approved = application === 'approved';
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { trip, departures, missing } = editor;

  const upcoming = departures.filter((d) => d.published && !d.cancelled);
  const rules = trip.refundRules;
  const styles = CATEGORIES.filter((c) => trip.categories.includes(c.id)).map((c) => c.label);

  const submit = async () => {
    setSubmitting(true);
    setError(null);
    try {
      applyTrip(await api<TripEditor>(`/partner/trips/${trip.id}/submit`, { method: 'POST' }));
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <EditorFrame step={4} heading="Review and submit" editor={editor}>
      <div className="max-w-[780px]">
        <StatusMessage editor={editor} />

        {trip.status === 'draft' && application && !approved && (
          <div className="mb-8 rounded-2xl border border-brand/20 bg-brand-tint px-5 py-4 text-[15px] text-text">
            <p className="font-bold text-[#1a3fa8]">
              {application === 'submitted' ? 'Your business verification is in review' : 'Verify your business first'}
            </p>
            <p className="mt-1">
              {application === 'submitted'
                ? 'You can submit this trip as soon as Compass approves your documents, usually within 1–2 working days.'
                : 'Trips can be submitted once Compass has checked your business documents.'}{' '}
              <Link href="/application" className="font-bold text-brand hover:underline">
                {application === 'submitted' ? 'View application' : 'Add documents'}
              </Link>
            </p>
          </div>
        )}

        {missing.length > 0 && trip.status !== 'published' && (
          <div className="mb-8 rounded-2xl border border-sunrise/40 bg-sunrise-tint px-5 py-4">
            <p className="text-[15px] font-bold text-warn">Before you can submit, add:</p>
            <ul className="mt-2 space-y-1.5">
              {missing.map((item) => (
                <li key={item}>
                  <Link
                    href={tripStepHref(trip.id, item === 'At least one published departure' ? 2 : 1)}
                    className="inline-flex items-center gap-1 text-[15px] text-text hover:text-brand hover:underline">
                    {item}
                    <Icon name="chevron-right" size={14} />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}

        <dl className="divide-y divide-divider rounded-2xl border border-divider">
          <Row label="Trip" step={1} tripId={trip.id}>
            <span className="font-bold text-ink">{trip.title}</span>
            <span className="text-text-2">
              {' '}
              · {trip.days ?? '–'} days{trip.nights != null ? `, ${trip.nights} nights` : ''}
              {trip.destination ? ` · ${trip.destination}` : ''}
            </span>
          </Row>
          <Row label="Pickup" step={1} tripId={trip.id}>
            {trip.pickupPoint || trip.pickupCity ? `${[trip.pickupPoint, trip.pickupCity].filter(Boolean).join(', ')}${trip.pickupTime ? ` · ${trip.pickupTime}` : ''}` : 'Not set'}
          </Row>
          <Row label="Style" step={1} tripId={trip.id}>
            {[...styles, trip.difficulty].filter(Boolean).join(' · ') || 'Not set'}
          </Row>
          <Row label="Photos" step={1} tripId={trip.id}>
            {trip.photos.length > 0 ? `${trip.photos.length} ${trip.photos.length === 1 ? 'photo' : 'photos'}` : 'None yet'}
          </Row>
          <Row label="Itinerary" step={1} tripId={trip.id}>
            {trip.itinerary.length > 0 ? trip.itinerary.map((d, i) => `${i + 1}. ${d.title || 'Untitled'}`).join('  ') : 'Not written yet'}
          </Row>
          <Row label="Departures" step={2} tripId={trip.id}>
            {upcoming.length > 0
              ? upcoming.map((d) => `${dateRange(d.start, d.end)} (${inr(d.price)})`).join(', ')
              : 'No published departures'}
          </Row>
          <Row label="Cancellation" step={3} tripId={trip.id}>
            {!rules ? 'Compass standard rules' : rules.refundable ? `Own rules: ${rules.tiers.map((t) => `${t.percent}% from ${t.daysBefore} days`).join(', ')}` : 'Non-refundable'}
          </Row>
        </dl>

        {error && (
          <div className="mt-6">
            <ErrorNote>{error}</ErrorNote>
          </div>
        )}

        <StepFooter
          right={
            <>
              <ButtonLink variant="outline" href={tripStepHref(trip.id, 3)}>
                Back
              </ButtonLink>
              {trip.status === 'draft' && (
                <Button onClick={submit} loading={submitting} disabled={missing.length > 0 || !approved}>
                  Submit trip
                </Button>
              )}
              {trip.status !== 'draft' && <ButtonLink href="/trips">Back to trips</ButtonLink>}
            </>
          }
        />
      </div>
    </EditorFrame>
  );
}

function StatusMessage({ editor }: { editor: TripEditor }) {
  const { status, reviewNote } = editor.trip;
  const text =
    status === 'published'
      ? 'This trip is live. Travellers can find it and book its published departures.'
      : status === 'in_review'
        ? 'Sent for review. The Compass team checks your first trips before they go live, usually within a day. You can still add departures meanwhile.'
        : reviewNote
          ? `The Compass team asked for changes: ${reviewNote}`
          : 'This trip is a draft. Travellers can’t see it until you submit it.';
  return (
    <div className="mb-6 flex items-start gap-3">
      <TripStatusBadge status={status} sentBack={!!reviewNote} />
      <p className="text-[15px] text-text">{text}</p>
    </div>
  );
}

function Row({ label, step, tripId, children }: { label: string; step: 1 | 2 | 3; tripId: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-4 px-5 py-3.5 text-[15px]">
      <dt className="w-28 shrink-0 font-semibold text-text-2">{label}</dt>
      <dd className="flex-1 text-text">{children}</dd>
      <Link href={tripStepHref(tripId, step)} className="text-sm font-bold text-brand hover:underline">
        Edit
      </Link>
    </div>
  );
}
