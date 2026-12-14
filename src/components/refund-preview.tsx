import { cx } from '@/lib/format';
import type { RefundRules } from '@/lib/types';

const TIER_COLORS = ['bg-ok', 'bg-[#3FA57D]', 'bg-sun', 'bg-[#E07B2E]'];

/** "What travellers see": the refund steps as a bar, as on the app's trip page. */
export function RefundPreview({ rules }: { rules: RefundRules }) {
  const tiers = rules.refundable ? rules.tiers : [];
  const segments = [
    ...tiers.map((t, i) => ({
      percent: t.percent,
      label: i === 0 ? `${t.daysBefore}+ days before` : `${t.daysBefore}–${tiers[i - 1]!.daysBefore - 1} days`,
      color: TIER_COLORS[i]!,
    })),
    { percent: 0, label: tiers.length ? `Under ${tiers.at(-1)!.daysBefore} days` : 'Any time', color: 'bg-line' },
  ];

  return (
    <div className="rounded-2xl bg-mist p-5">
      <p className="text-xs font-bold tracking-wider text-text-2">WHAT TRAVELLERS SEE</p>
      <div className="mt-3 flex items-baseline justify-between gap-3">
        <p className="text-[17px] font-bold text-ink">Cancellation and refunds</p>
        <p className={cx('text-sm font-bold', rules.refundable ? 'text-ok' : 'text-text-2')}>{rules.refundable ? 'Refundable' : 'Non-refundable'}</p>
      </div>
      <div className="mt-3 flex gap-1">
        {segments.map((s, i) => (
          <div key={i} className={cx('h-1.5 flex-1 rounded-full', s.color)} />
        ))}
      </div>
      <div className="mt-3 flex gap-1">
        {segments.map((s, i) => (
          <div key={i} className="flex-1">
            <p className="text-[17px] font-bold text-ink">{s.percent}%</p>
            <p className="text-xs text-text-2">{s.label}</p>
          </div>
        ))}
      </div>
      <p className="mt-4 text-[13px] leading-relaxed text-text-2">
        {rules.refundable
          ? 'Refunds are a share of what the traveller has paid. Compass works them out and pays them automatically.'
          : 'Travellers see that this trip is non-refundable on the trip page and before they pay.'}
      </p>
    </div>
  );
}
