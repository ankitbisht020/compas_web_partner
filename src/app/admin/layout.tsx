import type { Metadata } from 'next';
import { Suspense } from 'react';

import { AdminShell } from './admin-shell';

export const metadata: Metadata = { title: 'Admin' };

/** The Compass team's panel: organiser applications, trip reviews, cancellations and help requests. */
export default function AdminLayout({ children }: LayoutProps<'/admin'>) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}
