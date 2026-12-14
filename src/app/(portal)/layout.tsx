import { Suspense } from 'react';

import { PortalShell } from './portal-shell';

/** Everything behind the organiser login: sidebar plus the page. */
export default function PortalLayout({ children }: LayoutProps<'/'>) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <PortalShell>{children}</PortalShell>
    </Suspense>
  );
}
