import type { Metadata } from 'next';
import { Suspense } from 'react';

import { AuthShell } from '@/components/auth-shell';
import { Loading } from '@/components/ui';
import { JoinForm } from './join-form';

export const metadata: Metadata = { title: 'Join' };

export default function JoinPage() {
  return (
    <AuthShell>
      <Suspense fallback={<Loading />}>
        <JoinForm />
      </Suspense>
    </AuthShell>
  );
}
