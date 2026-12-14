'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { Route } from 'next';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import type { ReactNode } from 'react';

import { ErrorNote, Loading, PageHeader } from '@/components/ui';
import { errorMessage } from '@/lib/api';
import { cx } from '@/lib/format';
import { tripQuery } from '@/lib/queries';
import type { TripEditor } from '@/lib/types';

/** Missing items that belong to step 1 (everything except departures). */
const DEPARTURE_ITEM = 'At least one published departure';

const STEPS = [
  { n: 1, label: 'Trip details', path: '' },
  { n: 2, label: 'Departures and price', path: '/departures' },
  { n: 3, label: 'Cancellation', path: '/cancellation' },
  { n: 4, label: 'Review and submit', path: '/review' },
] as const;

export type Step = (typeof STEPS)[number]['n'];

export const tripStepHref = (tripId: string, step: Step) => `/trips/${tripId}${STEPS[step - 1].path}` as Route;

/** Breadcrumb, heading and the four step tabs from the trip editor designs. */
export function EditorFrame({
  step,
  heading,
  editor,
  children,
}: {
  step: Step;
  heading: string;
  /** Missing for a trip that hasn't been saved yet. */
  editor?: TripEditor;
  children: ReactNode;
}) {
  const missing = editor?.missing ?? [];
  const done: Record<Step, boolean> = {
    1: !!editor && missing.every((m) => m === DEPARTURE_ITEM),
    2: !!editor && !missing.includes(DEPARTURE_ITEM),
    3: !!editor && step === 4,
    4: editor?.trip.status === 'published' || editor?.trip.status === 'in_review',
  };

  return (
    <div className="max-w-[1040px]">
      <PageHeader
        breadcrumb={
          <>
            <Link href="/trips" className="text-brand hover:underline">
              Trips
            </Link>
            {' › '}
            {editor ? editor.trip.title : 'New trip'}
          </>
        }
        title={heading}
      />
      <nav className="-mt-2 mb-7 flex flex-wrap gap-x-7 gap-y-2 border-b border-divider">
        {STEPS.map((s) => {
          const active = s.n === step;
          const label = `${s.n} · ${s.label}${done[s.n] && !active ? ' ✓' : ''}`;
          const className = cx(
            '-mb-px border-b-2 pb-2.5 text-[15px]',
            active ? 'border-brand font-bold text-brand' : 'border-transparent font-medium',
            !active && (done[s.n] ? 'text-ok' : 'text-text-2'),
          );
          return editor && !active ? (
            <Link key={s.n} href={tripStepHref(editor.trip.id, s.n)} className={cx(className, 'hover:text-ink')}>
              {label}
            </Link>
          ) : (
            <span key={s.n} className={className} aria-current={active ? 'step' : undefined}>
              {label}
            </span>
          );
        })}
      </nav>
      {children}
    </div>
  );
}

/** Loads the trip for an editor step; shows loading and errors itself. */
export function useTripEditor() {
  const { id } = useParams<{ id: string }>();
  const query = useQuery(tripQuery(id));
  const fallback = query.isPending ? (
    <Loading />
  ) : query.isError ? (
    <ErrorNote onRetry={() => query.refetch()}>{errorMessage(query.error)}</ErrorNote>
  ) : null;
  return { id, editor: query.data, fallback };
}

/** Every trip change returns the whole trip: store it and refresh the lists that show it. */
export function useApplyTrip() {
  const queryClient = useQueryClient();
  return (editor: TripEditor) => {
    queryClient.setQueryData(tripQuery(editor.trip.id).queryKey, editor);
    void queryClient.invalidateQueries({ queryKey: ['partner', 'trips'], exact: true });
    void queryClient.invalidateQueries({ queryKey: ['partner', 'overview'] });
    void queryClient.invalidateQueries({ queryKey: ['partner', 'departures'] });
  };
}

/** Bottom bar of each step: secondary action on the left, main action on the right. */
export function StepFooter({ left, right }: { left?: ReactNode; right: ReactNode }) {
  return (
    <div className="mt-10 flex items-center justify-between gap-4 border-t border-divider pt-6">
      <div>{left}</div>
      <div className="flex items-center gap-3">{right}</div>
    </div>
  );
}
