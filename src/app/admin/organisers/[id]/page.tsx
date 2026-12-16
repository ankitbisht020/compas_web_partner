'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Route } from 'next';
import Link from 'next/link';
import { useParams } from 'next/navigation';

import { TripStatusBadge } from '@/components/trip-status';
import { Button, ErrorNote, Loading, PageHeader, SectionTitle } from '@/components/ui';
import type { AdminOrganiser } from '@/lib/admin-types';
import { api, errorMessage } from '@/lib/api';
import { cx, dayMonth, phone } from '@/lib/format';
import type { TripStatus } from '@/lib/types';
import { organiserQuery } from '../../admin-queries';
import { ApplicationBadge, dateTime, Decision } from '../../admin-ui';

export default function OrganiserReviewPage() {
  const { id } = useParams<{ id: string }>();
  const organiser = useQuery(organiserQuery(id));
  if (organiser.isPending) return <Loading />;
  if (organiser.isError) return <ErrorNote onRetry={() => organiser.refetch()}>{errorMessage(organiser.error)}</ErrorNote>;
  return <OrganiserReview organiser={organiser.data} />;
}

function OrganiserReview({ organiser: o }: { organiser: AdminOrganiser }) {
  const queryClient = useQueryClient();
  const apply = (data: { organiser: AdminOrganiser }) => {
    queryClient.setQueryData(organiserQuery(o.id).queryKey, data.organiser);
    void queryClient.invalidateQueries({ queryKey: ['admin', 'organisers'] });
    void queryClient.invalidateQueries({ queryKey: ['admin', 'summary'] });
  };
  const decide = useMutation({
    mutationFn: (d: { action: 'approve' } | { action: 'reject'; note: string }) =>
      api<{ organiser: AdminOrganiser }>(`/admin/organisers/${o.id}/${d.action}`, {
        method: 'POST',
        body: d.action === 'reject' ? { note: d.note } : undefined,
      }),
    onSuccess: apply,
  });
  const custom = useMutation({
    mutationFn: (on: boolean) => api<{ organiser: AdminOrganiser }>(`/admin/organisers/${o.id}`, { method: 'PATCH', body: { customCancellation: on } }),
    onSuccess: apply,
  });

  const app = o.application;
  const details: [string, string | undefined][] = [
    ['Owner', o.owner ? `${o.owner.name ?? '—'} · ${phone(o.owner.phone)}` : undefined],
    ['Business type', o.businessType],
    ['Based in', o.basedIn],
    ['Instagram', o.instagram],
    ['Trips a month', o.tripsPerMonth],
    ['Joined', dayMonth(o.joinedAt.slice(0, 10))],
  ];

  return (
    <div className="max-w-[900px]">
      <PageHeader
        breadcrumb={
          <Link href="/admin/organisers" className="hover:underline">
            Organisers
          </Link>
        }
        title={o.name}
        actions={<ApplicationBadge status={app.status} />}
      />

      {app.status === 'rejected' && app.note && (
        <p className="mb-6 rounded-2xl bg-danger/5 px-5 py-3.5 text-sm text-danger">
          <span className="font-bold">Rejected{app.reviewedAt ? ` ${dateTime(app.reviewedAt)}` : ''}: </span>
          {app.note}
        </p>
      )}

      <dl className="mb-8 grid grid-cols-2 gap-x-8 gap-y-3 rounded-2xl border border-divider px-5 py-4 text-[15px]">
        {details.map(([label, value]) => (
          <div key={label} className="flex gap-3">
            <dt className="w-32 shrink-0 font-semibold text-text-2">{label}</dt>
            <dd className="text-text">{value || '—'}</dd>
          </div>
        ))}
        {o.about && (
          <div className="col-span-2 flex gap-3">
            <dt className="w-32 shrink-0 font-semibold text-text-2">About</dt>
            <dd className="text-text">{o.about}</dd>
          </div>
        )}
      </dl>

      <SectionTitle>Documents</SectionTitle>
      <div className="mb-8 divide-y divide-divider border-y border-divider">
        {o.requirements.map((req) => {
          const docs = o.documents.filter((d) => d.kind === req.kind);
          return (
            <div key={req.kind} className="flex gap-4 py-4">
              <div className="w-56 shrink-0">
                <p className="font-bold text-ink">{req.title}</p>
                <p className={cx('text-[13px]', docs.length === 0 && req.required ? 'font-semibold text-danger' : 'text-text-2')}>
                  {docs.length === 0 ? (req.required ? 'Missing' : 'Optional, not added') : req.hint}
                </p>
              </div>
              <ul className="flex flex-1 flex-col gap-1.5">
                {docs.map((d) => (
                  <li key={d.id} className="text-sm">
                    <a href={`/api/v1/admin/documents/${d.id}/file`} target="_blank" rel="noreferrer" className="font-semibold text-brand hover:underline">
                      {d.fileName}
                    </a>
                    <span className="ml-2 text-text-3">
                      {Math.max(1, Math.round(d.size / 1024))} KB · {dateTime(d.uploadedAt)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>

      {app.status === 'submitted' && (
        <div className="mb-10 rounded-2xl bg-mist px-5 py-4">
          <p className="mb-3 text-sm text-text">
            Open each document and check the names and numbers match the business. Approving lets this organiser’s trips go live;
            rejecting sends your note to them so they can fix it and submit again.
          </p>
          <Decision
            approveLabel="Approve organiser"
            rejectLabel="Reject application"
            notePlaceholder="What should they fix? e.g. The PAN card is blurry, please upload a clearer scan."
            approveDisabled={o.missing.length > 0}
            busy={decide.isPending ? decide.variables.action : null}
            onApprove={() => decide.mutate({ action: 'approve' })}
            onReject={(note) => decide.mutate({ action: 'reject', note })}
          />
          {decide.isError && <p className="mt-3 text-sm text-danger">{errorMessage(decide.error)}</p>}
        </div>
      )}
      {app.status === 'draft' && (
        <p className="mb-10 rounded-2xl bg-mist px-5 py-4 text-sm text-text-2">
          This organiser hasn’t submitted their documents yet. You can decide once they do.
        </p>
      )}

      <SectionTitle>Own cancellation rules</SectionTitle>
      <div className="mb-10 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-divider px-5 py-4">
        <p className="max-w-[560px] text-sm text-text">
          {o.customCancellation
            ? 'Allowed. This organiser can set their own refund rules on their trips.'
            : 'Not allowed. Their trips use the Compass standard refund rules.'}
        </p>
        <Button variant="outline" size="sm" loading={custom.isPending} onClick={() => custom.mutate(!o.customCancellation)}>
          {o.customCancellation ? 'Turn off' : 'Allow own rules'}
        </Button>
        {custom.isError && <p className="w-full text-sm text-danger">{errorMessage(custom.error)}</p>}
      </div>

      <SectionTitle>Trips</SectionTitle>
      {o.trips.length === 0 ? (
        <p className="text-sm text-text-2">No trips yet.</p>
      ) : (
        <ul className="divide-y divide-divider border-y border-divider">
          {o.trips.map((t) => (
            <li key={t.id} className="flex items-center justify-between gap-4 py-3">
              <Link href={`/admin/trips/${t.id}` as Route} className="font-semibold text-ink hover:text-brand hover:underline">
                {t.title}
              </Link>
              <TripStatusBadge status={t.status as TripStatus} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
