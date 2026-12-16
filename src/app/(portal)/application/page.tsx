'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';

import { Icon } from '@/components/icons';
import { Badge, Button, ErrorNote, Loading, PageHeader } from '@/components/ui';
import { api, errorMessage } from '@/lib/api';
import { cx, dayMonth } from '@/lib/format';
import { applicationQuery, meQuery } from '@/lib/queries';
import type { Application, DocumentKind, DocumentRequirement, OrganiserDocument } from '@/lib/types';

const STATUS: Record<Application['status'], { tone: string; title: string; body: string }> = {
  draft: {
    tone: 'bg-brand-tint text-[#1a3fa8]',
    title: 'Add your business documents',
    body: 'Compass checks every organiser before their trips go live. Upload the documents below and submit. You can build trips meanwhile.',
  },
  submitted: {
    tone: 'bg-sunrise-tint text-warn',
    title: 'Compass is checking your documents',
    body: 'This usually takes 1–2 working days. You can keep building trips; they can be submitted once you are approved.',
  },
  approved: {
    tone: 'bg-ok-tint text-ok',
    title: 'You are a verified organiser',
    body: 'Your application is approved, so your trips can go live. Contact Compass if your business details change.',
  },
  rejected: {
    tone: 'bg-danger/5 text-danger',
    title: 'Changes needed',
    body: 'Compass couldn’t approve your application yet. Fix what the note below says, then submit again.',
  },
};

/** The organiser's application: business documents for Compass to check. */
export default function ApplicationPage() {
  const application = useQuery(applicationQuery);
  const queryClient = useQueryClient();
  const submit = useMutation({
    mutationFn: () => api<{ application: Application }>('/partner/application/submit', { method: 'POST' }),
    onSuccess: (data) => {
      queryClient.setQueryData(applicationQuery.queryKey, data);
      void queryClient.invalidateQueries({ queryKey: meQuery.queryKey });
    },
  });

  if (application.isPending) return <Loading />;
  if (application.isError) return <ErrorNote onRetry={() => application.refetch()}>{errorMessage(application.error)}</ErrorNote>;

  const app = application.data.application;
  const editable = app.status === 'draft' || app.status === 'rejected';
  const status = STATUS[app.status];

  return (
    <div className="max-w-[820px]">
      <PageHeader title="Business verification" subtitle="Compass checks every organiser’s business before their trips go live." />

      <div className={cx('mb-8 rounded-2xl px-5 py-4', status.tone)}>
        <p className="font-bold">
          {status.title}
          {app.status === 'submitted' && app.submittedAt && <span className="font-medium"> · sent {dayMonth(app.submittedAt.slice(0, 10))}</span>}
        </p>
        <p className="mt-1 text-sm text-text">{status.body}</p>
        {app.status === 'rejected' && app.note && (
          <p className="mt-3 rounded-xl bg-white px-4 py-3 text-sm text-ink">
            <span className="font-bold">Note from Compass: </span>
            {app.note}
          </p>
        )}
      </div>

      <div className="divide-y divide-divider border-y border-divider">
        {app.requirements.map((req) => (
          <RequirementRow
            key={req.kind}
            requirement={req}
            documents={app.documents.filter((d) => d.kind === req.kind)}
            editable={editable}
          />
        ))}
      </div>
      <p className="mt-3 text-[13px] text-text-2">
        PDF, JPG or PNG, up to 10 MB each. Your documents are private: only you and the Compass team can open them.
      </p>

      {editable && (
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-divider pt-6">
          <p className="text-sm text-text-2">
            {app.missing.length > 0
              ? `Still needed: ${app.requirements
                  .filter((r) => app.missing.includes(r.kind))
                  .map((r) => r.title.toLowerCase())
                  .join(', ')}.`
              : 'Everything required is here.'}
          </p>
          <Button onClick={() => submit.mutate()} loading={submit.isPending} disabled={app.missing.length > 0}>
            {app.status === 'rejected' ? 'Submit again' : 'Submit for review'}
          </Button>
        </div>
      )}
      {submit.isError && (
        <div className="mt-4">
          <ErrorNote>{errorMessage(submit.error)}</ErrorNote>
        </div>
      )}
    </div>
  );
}

function RequirementRow({
  requirement,
  documents,
  editable,
}: {
  requirement: DocumentRequirement;
  documents: OrganiserDocument[];
  editable: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const done = (data: { application: Application }) => {
    setError(null);
    queryClient.setQueryData(applicationQuery.queryKey, data);
  };
  const upload = useMutation({
    mutationFn: (file: File) => {
      const form = new FormData();
      form.append('kind', requirement.kind satisfies DocumentKind);
      form.append('file', file);
      return api<{ application: Application }>('/partner/application/documents', { method: 'POST', body: form });
    },
    onSuccess: done,
    onError: (e) => setError(errorMessage(e)),
  });
  const remove = useMutation({
    mutationFn: (id: string) => api<{ application: Application }>(`/partner/application/documents/${id}`, { method: 'DELETE' }),
    onSuccess: done,
    onError: (e) => setError(errorMessage(e)),
  });

  return (
    <div className="flex flex-wrap items-start justify-between gap-4 py-5">
      <div className="min-w-0 flex-1">
        <p className="font-bold text-ink">
          {requirement.title}{' '}
          {!requirement.required && <span className="text-sm font-medium text-text-3">(optional)</span>}
          {requirement.required && documents.length > 0 && <Icon name="check" size={16} className="ml-1 inline text-ok" />}
        </p>
        <p className="mt-0.5 text-sm text-text-2">{requirement.hint}</p>
        {documents.length > 0 && (
          <ul className="mt-3 flex flex-col gap-2">
            {documents.map((d) => (
              <li key={d.id} className="flex items-center gap-3 text-sm">
                <a
                  href={`/api/v1/partner/application/documents/${d.id}/file`}
                  target="_blank"
                  rel="noreferrer"
                  className="truncate font-semibold text-brand hover:underline">
                  {d.fileName}
                </a>
                <span className="shrink-0 text-text-3">{Math.max(1, Math.round(d.size / 1024))} KB</span>
                {editable && (
                  <button
                    type="button"
                    className="shrink-0 text-text-2 hover:text-danger"
                    onClick={() => remove.mutate(d.id)}
                    disabled={remove.isPending}
                    aria-label={`Remove ${d.fileName}`}>
                    <Icon name="close" size={16} />
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
        {error && <p className="mt-2 text-sm text-danger">{error}</p>}
      </div>
      {editable ? (
        <>
          <input
            ref={input}
            type="file"
            accept="application/pdf,image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) upload.mutate(file);
              e.target.value = '';
            }}
          />
          <Button variant="outline" size="sm" loading={upload.isPending} onClick={() => input.current?.click()}>
            <Icon name="upload" size={16} />
            {documents.length > 0 ? 'Add another' : 'Upload'}
          </Button>
        </>
      ) : (
        documents.length === 0 && <Badge tone="grey">Not added</Badge>
      )}
    </div>
  );
}
