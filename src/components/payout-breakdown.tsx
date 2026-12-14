import { inr } from '@/lib/format';
import type { SeatPayout } from '@/lib/types';

/** "What you receive from one ₹7,999 seat", with every deduction. */
export function PayoutBreakdown({ payout }: { payout: SeatPayout }) {
  const commissionPct = Math.round(payout.commissionRate * 100);
  const rows: [string, number][] = [
    [`Compass commission (${commissionPct}%)${commissionPct === 0 ? ', launch offer' : ''}`, payout.commission],
    ['GST on commission (18%)', payout.commissionGst],
    ['Payment gateway (2% + GST)', payout.gateway],
    ['GST TCS (0.5%) and TDS (0.1%)', payout.taxesWithheld],
  ];
  return (
    <div className="rounded-2xl bg-mist p-5">
      <p className="text-[15px] font-bold text-ink">What you receive from one {inr(payout.price)} seat</p>
      <dl className="mt-3 space-y-1.5 text-[13px]">
        {rows.map(([label, amount]) => (
          <div key={label} className="flex justify-between gap-3">
            <dt className="text-text-2">{label}</dt>
            <dd className="font-semibold text-ink">−{inr(amount)}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-3 flex justify-between border-t border-line pt-3 text-[15px] font-bold text-ink">
        <span>You receive</span>
        <span>{inr(payout.net)}</span>
      </div>
      <p className="mt-2 text-xs leading-relaxed text-text-2">
        {inr(payout.beforeTrip)} five days before departure, {inr(payout.afterTrip)} two days after the trip. TCS and TDS can be
        claimed back in your returns.
      </p>
    </div>
  );
}
