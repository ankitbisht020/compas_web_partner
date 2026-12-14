'use client';

import { useQuery } from '@tanstack/react-query';
import { useParams } from 'next/navigation';
import { useEffect } from 'react';

import { ErrorNote, Loading } from '@/components/ui';
import { api, errorMessage } from '@/lib/api';
import { dayMonth } from '@/lib/format';

type LegalDoc = {
  slug: string;
  title: string;
  summary: string;
  version: number;
  effectiveFrom: string;
  sections: { heading: string; blocks: (string | string[])[] }[];
};

export function LegalDocument() {
  const { slug } = useParams<{ slug: string }>();
  const doc = useQuery({
    queryKey: ['legal', slug],
    queryFn: async () => (await api<{ document: LegalDoc }>(`/legal/${encodeURIComponent(slug)}`)).document,
    staleTime: 5 * 60_000,
  });

  useEffect(() => {
    if (doc.data) document.title = `${doc.data.title} · Compass`;
  }, [doc.data]);

  if (doc.isPending) return <Loading />;
  if (doc.isError) {
    return (
      <div className="mt-10">
        <ErrorNote onRetry={() => doc.refetch()}>{errorMessage(doc.error)}</ErrorNote>
      </div>
    );
  }

  const { title, summary, effectiveFrom, sections } = doc.data;
  return (
    <article className="mt-10">
      <h1 className="text-[32px] leading-tight font-extrabold tracking-tight text-ink">{title}</h1>
      <p className="mt-2 text-[15px] text-text-2">{summary}</p>
      <p className="mt-1 text-[13px] text-text-3">
        In effect from {dayMonth(effectiveFrom)} {effectiveFrom.slice(0, 4)}
      </p>
      {sections.map((section) => (
        <section key={section.heading} className="mt-8">
          <h2 className="text-lg font-bold text-ink">{section.heading}</h2>
          {section.blocks.map((block, i) =>
            typeof block === 'string' ? (
              <p key={i} className="mt-3 leading-relaxed text-text">
                {block}
              </p>
            ) : (
              <ul key={i} className="mt-3 list-disc space-y-2 pl-5 leading-relaxed text-text">
                {block.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            ),
          )}
        </section>
      ))}
    </article>
  );
}
