'use client';

import { useQueryClient } from '@tanstack/react-query';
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

const NAV: { href: Route; label: string; icon: IconName; match: (path: string) => boolean }[] = [
  { href: '/', label: 'Overview', icon: 'grid', match: (p) => p === '/' },
  { href: '/trips', label: 'Trips and departures', icon: 'mountain', match: (p) => p.startsWith('/trips') },
  { href: '/bookings', label: 'Bookings', icon: 'users', match: (p) => p.startsWith('/bookings') || p.startsWith('/departures') },
];

export function PortalShell({ children }: { children: ReactNode }) {
  const me = useMe();
  const router = useRouter();
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const organiser = me.data?.organiser;

  // Signed in but not an organiser yet: finish joining first.
  useEffect(() => {
    if (me.data && !me.data.organiser) router.replace('/join');
  }, [me.data, router]);

  const logOut = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    queryClient.clear();
    router.replace('/login');
  };

  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 flex h-screen w-[222px] shrink-0 flex-col border-r border-divider px-3.5 py-7">
        <div className="px-2">
          <Logo />
        </div>
        <nav className="mt-8 flex flex-col gap-1">
          {NAV.map((item) => {
            const active = item.match(pathname);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cx(
                  'flex items-center gap-3 rounded-xl px-2.5 py-2.5 text-[15px]',
                  active ? 'bg-brand-tint font-bold text-brand' : 'font-medium text-text hover:bg-mist',
                )}>
                <Icon name={item.icon} size={18} className={active ? 'text-brand' : 'text-text-2'} />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto border-t border-divider px-1.5 pt-4">
          {organiser && (
            <div className="flex items-center gap-2.5">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-navy text-xs font-bold text-white">
                {organiser.initials}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-ink">{organiser.name}</p>
                <p className={cx('text-xs font-semibold', organiser.verified ? 'text-ok' : 'text-warn')}>
                  {organiser.verified ? 'Verified organiser' : 'Not verified yet'}
                </p>
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={logOut}
            className="mt-3 flex items-center gap-2 rounded-lg px-1 py-1 text-sm font-semibold text-text-2 hover:text-ink">
            <Icon name="logout" size={16} />
            Log out
          </button>
        </div>
      </aside>
      <main className="min-w-0 flex-1 px-9 py-8">
        {me.isError ? (
          <ErrorNote onRetry={() => me.refetch()}>{errorMessage(me.error)}</ErrorNote>
        ) : (
          !organiser && <Loading />
        )}
        {/* Always rendered (Next validates every page for instant navigation), but shown only to organisers. */}
        <div hidden={!organiser}>{children}</div>
      </main>
    </div>
  );
}
