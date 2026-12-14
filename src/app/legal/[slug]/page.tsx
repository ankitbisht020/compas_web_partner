import { Suspense } from 'react';

import { Logo } from '@/components/logo';
import { Loading } from '@/components/ui';
import { LegalDocument } from './legal-document';

/** Policies from the API (the organiser agreement, privacy policy, …). Public, no login. */
export default function LegalPage() {
  return (
    <div className="mx-auto max-w-3xl px-6 py-10">
      <Logo />
      <Suspense fallback={<Loading />}>
        <LegalDocument />
      </Suspense>
    </div>
  );
}
