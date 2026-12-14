import type { ReactNode } from 'react';

import { Icon } from '@/components/icons';
import { Logo } from '@/components/logo';

const POINTS = [
  'A free storefront and booking page you can share on Instagram',
  'Payments collected for you: 25% before the trip, 75% after',
  'Traveller lists, balance reminders and refunds done for you',
];

/** The two-column layout of the Join design: navy pitch on the left, the form on the right. */
export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen">
      <aside className="hidden w-[405px] shrink-0 flex-col bg-navy px-14 py-12 text-white lg:flex">
        <Logo tone="light" />
        <h2 className="mt-12 text-[34px] leading-[1.15] font-extrabold tracking-tight">Fill your group trips. Get paid on time.</h2>
        <p className="mt-4 text-base leading-relaxed text-white/80">
          List your trips where travellers from Delhi NCR are looking, and let Compass handle payments, reminders and refunds.
        </p>
        <ul className="mt-10 space-y-5">
          {POINTS.map((point) => (
            <li key={point} className="flex gap-3 text-[15px] leading-snug">
              <Icon name="check" size={18} className="mt-0.5 shrink-0 text-[#FFAE8C]" />
              {point}
            </li>
          ))}
        </ul>
        <p className="mt-auto border-t border-white/15 pt-6 text-[15px] leading-relaxed">
          <span className="font-bold text-sunrise">Launch offer:</span> 0% commission for your first 3 months. After that, 12% plus
          GST per booking.
        </p>
      </aside>
      <main className="flex flex-1 justify-center px-6 py-12 lg:py-14">
        <div className="w-full max-w-[540px]">
          <div className="mb-10 lg:hidden">
            <Logo />
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}
