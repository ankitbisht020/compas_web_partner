import Link from 'next/link';
import type { ComponentProps, ReactNode } from 'react';

import { cx } from '@/lib/format';

/* ---------------------------------------------------------------- Button */

type ButtonVariant = 'primary' | 'outline' | 'link' | 'danger';

const BUTTON: Record<ButtonVariant, string> = {
  primary: 'bg-brand text-white hover:bg-[#1a52e0] disabled:bg-brand/40',
  outline: 'border border-line bg-white text-text hover:bg-mist disabled:opacity-50',
  link: 'text-brand hover:underline disabled:opacity-50 px-0! h-auto!',
  danger: 'border border-danger/40 bg-white text-danger hover:bg-danger/5 disabled:opacity-50',
};

const buttonClass = (variant: ButtonVariant, size: 'md' | 'sm', className?: string) =>
  cx(
    'inline-flex items-center justify-center gap-2 rounded-full font-bold transition-colors disabled:cursor-not-allowed',
    size === 'md' ? 'h-11 px-6 text-[15px]' : 'h-9 px-4 text-sm',
    BUTTON[variant],
    className,
  );

export function Button({
  variant = 'primary',
  size = 'md',
  loading,
  className,
  children,
  disabled,
  ...rest
}: ComponentProps<'button'> & { variant?: ButtonVariant; size?: 'md' | 'sm'; loading?: boolean }) {
  return (
    <button type="button" className={buttonClass(variant, size, className)} disabled={disabled || loading} {...rest}>
      {loading && <Spinner className="size-4" />}
      {children}
    </button>
  );
}

export function ButtonLink({
  variant = 'primary',
  size = 'md',
  className,
  ...rest
}: ComponentProps<typeof Link> & { variant?: ButtonVariant; size?: 'md' | 'sm' }) {
  return <Link className={buttonClass(variant, size, className)} {...rest} />;
}

export function Spinner({ className }: { className?: string }) {
  return (
    <span
      className={cx('inline-block animate-spin rounded-full border-2 border-current border-r-transparent', className ?? 'size-5')}
      role="status"
      aria-label="Loading"
    />
  );
}

/* ---------------------------------------------------------------- Fields */

export const inputClass = (error?: string) =>
  cx(
    'h-11 w-full rounded-xl bg-field px-4 text-[15px] text-text outline-none placeholder:text-text-3',
    'border focus:border-brand focus:bg-white',
    error ? 'border-danger' : 'border-transparent',
  );

export function Field({
  label,
  error,
  hint,
  className,
  children,
}: {
  label: string;
  error?: string;
  hint?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <label className={cx('flex flex-col gap-1.5', className)}>
      <span className="text-[13px] font-semibold text-text-2">{label}</span>
      {children}
      {error ? <span className="text-[13px] text-danger">{error}</span> : hint && <span className="text-[13px] text-text-3">{hint}</span>}
    </label>
  );
}

export function Input({ error, className, ...rest }: ComponentProps<'input'> & { error?: string }) {
  return <input className={cx(inputClass(error), className)} aria-invalid={!!error} {...rest} />;
}

export function Select({ error, className, children, ...rest }: ComponentProps<'select'> & { error?: string }) {
  return (
    <select className={cx(inputClass(error), 'appearance-none bg-[url(/chevron.svg)] bg-[right_14px_center] bg-no-repeat pr-10', className)} {...rest}>
      {children}
    </select>
  );
}

export function Textarea({ error, className, ...rest }: ComponentProps<'textarea'> & { error?: string }) {
  return <textarea className={cx(inputClass(error), 'h-auto min-h-20 py-3 leading-relaxed', className)} {...rest} />;
}

/* ---------------------------------------------------------------- Display */

type BadgeTone = 'blue' | 'green' | 'orange' | 'grey' | 'red';

const BADGE: Record<BadgeTone, string> = {
  blue: 'bg-brand-tint text-[#1a3fa8]',
  green: 'bg-ok-tint text-ok',
  orange: 'bg-sunrise-tint text-warn',
  grey: 'bg-field text-text-2',
  red: 'bg-danger/10 text-danger',
};

export function Badge({ tone, children }: { tone: BadgeTone; children: ReactNode }) {
  return <span className={cx('inline-flex rounded-full px-2.5 py-1 text-xs font-bold whitespace-nowrap', BADGE[tone])}>{children}</span>;
}

export function PageHeader({
  title,
  subtitle,
  breadcrumb,
  actions,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  breadcrumb?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div>
        {breadcrumb && <div className="mb-1.5 text-[13px] text-text-2">{breadcrumb}</div>}
        <h1 className="text-[28px] leading-tight font-extrabold tracking-tight text-ink">{title}</h1>
        {subtitle && <p className="mt-1 text-[15px] text-text-2">{subtitle}</p>}
      </div>
      {actions && <div className="flex items-center gap-3">{actions}</div>}
    </div>
  );
}

/** A row of figures split by thin lines, as in the Overview design. */
export function StatRow({ children }: { children: ReactNode }) {
  return <div className="mb-8 grid grid-cols-2 gap-y-6 lg:grid-cols-4 lg:divide-x lg:divide-divider">{children}</div>;
}

export function Stat({ label, value, note, tone }: { label: string; value: ReactNode; note?: ReactNode; tone?: 'warn' }) {
  return (
    <div className="pr-6 lg:pl-6 lg:first:pl-0">
      <p className="text-sm font-medium text-text-2">{label}</p>
      <p className={cx('mt-1 text-[32px] leading-tight font-extrabold tracking-tight', tone === 'warn' ? 'text-warn' : 'text-ink')}>{value}</p>
      {note && <p className="mt-0.5 text-[13px] text-text-2">{note}</p>}
    </div>
  );
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between">
      <h2 className="text-lg font-bold text-ink">{children}</h2>
      {action}
    </div>
  );
}

export function SeatBar({ booked, total }: { booked: number; total: number }) {
  const pct = total > 0 ? Math.min(100, Math.round((booked / total) * 100)) : 0;
  const full = total > 0 && booked >= total;
  return (
    <div>
      <p className="text-sm font-bold text-ink">
        {booked} / {total}
      </p>
      <div className="mt-1 h-1.5 w-24 rounded-full bg-field">
        <div className={cx('h-full rounded-full', full ? 'bg-ok' : 'bg-brand')} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function ErrorNote({ children, onRetry }: { children: ReactNode; onRetry?: () => void }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl bg-danger/5 px-4 py-3 text-sm text-danger">
      <span>{children}</span>
      {onRetry && (
        <button type="button" className="font-bold underline" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}

export function Loading({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="flex items-center gap-3 py-16 text-text-2">
      <Spinner />
      <span className="text-sm">{label}</span>
    </div>
  );
}

/** A table with the design's look: small grey headers, thin row lines. */
export function Table({ head, children }: { head: ReactNode[]; children: ReactNode }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-divider text-[13px] text-text-2">
            {head.map((h, i) => (
              <th key={i} className="px-3 py-3 font-semibold first:pl-0">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="[&>tr]:border-b [&>tr]:border-divider [&_td]:px-3 [&_td]:py-3.5 [&_td:first-child]:pl-0">
          {children}
        </tbody>
      </table>
    </div>
  );
}
