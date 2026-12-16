'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { Route } from 'next';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';

import { Icon, type IconName } from '@/components/icons';
import { Logo } from '@/components/logo';
import { ErrorNote, Loading } from '@/components/ui';
import { errorMessage } from '@/lib/api';
import { cx } from '@/lib/format';
import { useMe } from '@/lib/queries';
import type { AdminSummary } from '@/lib/admin-types';
import { summaryQuery } from './admin-queries';

const NAV: { href: Route; label: string; icon: IconName; count?: keyof AdminSummary; match: (path: string) => boolean }[] = [
  { href: '/admin', label: 'Overview', icon: 'grid', match: (p) => p === '/admin' },
  { href: '/admin/organisers', label: 'Organisers', icon: 'shield', count: 'applications', match: (p) => p.startsWith('/admin/organisers') },
  { href: '/admin/trips', label: 'Trips to review', icon: 'mountain', count: 'tripsInReview', match: (p) => p.startsWith('/admin/trips') },
  { href: '/admin/refunds', label: 'Cancellations', icon: 'refund', count: 'cancellations', match: (p) => p.startsWith('/admin/refunds') },
  { href: '/admin/help', label: 'Help requests', icon: 'message', count: 'openHelp', match: (p) => p.startsWith('/admin/help') },
];

/** The Compass team's panel: only users with the admin role get past this shell. */
export function AdminShell({ children }: { children: ReactNode }) {
  const me = useMe();
  const router = useRouter();
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const isAdmin = me.data?.user.role === 'admin';
  const summary = useQuery({ ...summaryQuery, enabled: isAdmin });

  // Anyone else is sent back to the organiser portal.
  useEffect(() => {
    if (me.data && me.data.user.role !== 'admin') router.replace('/');
  }, [me.data, router]);

  const logOut = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    queryClient.clear();
    router.replace('/login');
  };

  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 flex h-screen w-[222px] shrink-0 flex-col border-r border-divider bg-mist/40 px-3.5 py-7">
        <div className="px-2">
          <Logo />
          <p className="mt-1.5 text-xs font-bold tracking-wide text-text-2 uppercase">Compass team</p>
        </div>
        <nav className="mt-8 flex flex-col gap-1">
          {NAV.map((item) => {
            const active = item.match(pathname);
            const count = item.count ? summary.data?.[item.count] : undefined;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cx(
                  'flex items-center gap-3 rounded-xl px-2.5 py-2.5 text-[15px]',
                  active ? 'bg-brand-tint font-bold text-brand' : 'font-medium text-text hover:bg-mist',
                )}>
                <Icon name={item.icon} size={18} className={active ? 'text-brand' : 'text-text-2'} />
                <span className="flex-1">{item.label}</span>
                {count ? (
                  <span className="rounded-full bg-sunrise px-2 py-0.5 text-xs font-bold text-white">{count}</span>
                ) : null}
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto border-t border-divider px-1.5 pt-4">
          {me.data && (
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-ink">{me.data.user.name ?? 'Compass team'}</p>
              <p className="text-xs font-semibold text-text-2">Admin</p>
            </div>
          )}
          {me.data?.organiser && (
            <Link href="/" className="mt-3 flex items-center gap-2 rounded-lg px-1 py-1 text-sm font-semibold text-brand hover:underline">
              <Icon name="chevron-left" size={16} />
              Organiser portal
            </Link>
          )}
          <button
            type="button"
            onClick={logOut}
            className="mt-1 flex items-center gap-2 rounded-lg px-1 py-1 text-sm font-semibold text-text-2 hover:text-ink">
            <Icon name="logout" size={16} />
            Log out
          </button>
        </div>
      </aside>
      <main className="min-w-0 flex-1 px-9 py-8">
        {me.isError ? <ErrorNote onRetry={() => me.refetch()}>{errorMessage(me.error)}</ErrorNote> : !isAdmin && <Loading />}
        {/* Always rendered (Next validates every page for instant navigation), but shown only to the team. */}
        <div hidden={!isAdmin}>{children}</div>
      </main>
    </div>
  );
}
