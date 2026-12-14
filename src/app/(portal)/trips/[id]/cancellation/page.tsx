'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { Icon } from '@/components/icons';
import { RefundPreview } from '@/components/refund-preview';
import { Button, ButtonLink, ErrorNote } from '@/components/ui';
import { api, errorMessage } from '@/lib/api';
import { cx } from '@/lib/format';
import type { RefundRules, TripEditor } from '@/lib/types';
import { EditorFrame, StepFooter, tripStepHref, useApplyTrip, useTripEditor } from '../../editor';

const MAX_RULES = 4;

export default function CancellationStepPage() {
  const { editor, fallback } = useTripEditor();
  if (!editor) return fallback;
  return (
    <EditorFrame step={3} heading="Cancellation and refunds" editor={editor}>
      {editor.cancellation.customAllowed ? <CustomRules editor={editor} /> : <StandardRules editor={editor} />}
    </EditorFrame>
  );
}

/** Most organisers: the Compass rules apply and can't be changed here. */
function StandardRules({ editor }: { editor: TripEditor }) {
  const router = useRouter();
  const { standard } = editor.cancellation;
  return (
    <>
      <div className="grid gap-10 lg:grid-cols-[1fr_340px]">
        <div>
          <h2 className="text-lg font-bold text-ink">This trip uses the Compass refund rules</h2>
          <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-text-2">
            Every trip on Compass uses the same rules, so travellers know what to expect. If a traveller cancels, they get back a share of
            what they paid:
          </p>
          <ul className="mt-4 space-y-2 text-[15px] text-text">
            {standard.tiers.map((t) => (
              <li key={t.daysBefore}>
                <span className="font-bold">{t.percent}%</span> if they cancel {t.daysBefore} or more days before departure
              </li>
            ))}
            <li>
              <span className="font-bold">No refund</span> less than {standard.tiers.at(-1)?.daysBefore} days before departure
            </li>
          </ul>
          <p className="mt-6 max-w-xl text-[13px] text-text-2">Need different rules for some trips? Contact the Compass team and we can turn on custom rules for your account.</p>
          <OrganiserCancelsNote />
        </div>
        <RefundPreview rules={standard} />
      </div>
      <StepFooter
        right={
          <>
            <ButtonLink variant="outline" href={tripStepHref(editor.trip.id, 2)}>
              Back
            </ButtonLink>
            <Button onClick={() => router.push(tripStepHref(editor.trip.id, 4))}>Continue</Button>
          </>
        }
      />
    </>
  );
}

function OrganiserCancelsNote() {
  return (
    <p className="mt-6 max-w-xl rounded-xl bg-sunrise-tint px-4 py-3 text-[13px] text-warn">
      If you cancel a departure, every traveller gets 100% of what they paid back, taken from your payouts.
    </p>
  );
}

type Tier = { daysBefore: string; percent: string };

/** Same checks as the API (refundRulesProblem in backend/src/domain/pricing.ts). */
function rulesProblem(refundable: boolean, tiers: Tier[]): string | null {
  if (!refundable) return null;
  if (tiers.length === 0) return 'Add at least one refund rule, or make the trip non-refundable.';
  for (let i = 0; i < tiers.length; i++) {
    const days = Number(tiers[i]!.daysBefore);
    const percent = Number(tiers[i]!.percent);
    if (!Number.isInteger(days) || days < 1 || days > 180) return 'Days must be between 1 and 180.';
    if (!Number.isInteger(percent) || percent < 1 || percent > 100) return 'Refunds must be between 1% and 100%.';
    const prev = tiers[i - 1];
    if (prev && days >= Number(prev.daysBefore)) return 'Each rule must be for fewer days than the one above it.';
    if (prev && percent > Number(prev.percent)) return 'A later rule can’t refund more than an earlier one.';
  }
  return null;
}

const toTiers = (rules: RefundRules): Tier[] => rules.tiers.map((t) => ({ daysBefore: String(t.daysBefore), percent: String(t.percent) }));

/** Organisers Compass has allowed to set their own rules. */
function CustomRules({ editor }: { editor: TripEditor }) {
  const router = useRouter();
  const applyTrip = useApplyTrip();
  const { standard, presets } = editor.cancellation;
  const current = editor.trip.refundRules ?? standard;

  const [refundable, setRefundable] = useState(current.refundable);
  const [tiers, setTiers] = useState<Tier[]>(() => (current.refundable ? toTiers(current) : toTiers(standard)));
  const [showProblem, setShowProblem] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const problem = rulesProblem(refundable, tiers);
  const rules: RefundRules = refundable
    ? { refundable: true, tiers: tiers.map((t) => ({ daysBefore: Number(t.daysBefore), percent: Number(t.percent) })) }
    : { refundable: false, tiers: [] };
  const presetName = (Object.keys(presets) as (keyof typeof presets)[]).find(
    (name) => refundable && JSON.stringify(toTiers(presets[name])) === JSON.stringify(tiers),
  );
  const isStandard = refundable && JSON.stringify(toTiers(standard)) === JSON.stringify(tiers);

  const setTier = (i: number, patch: Partial<Tier>) => setTiers((ts) => ts.map((t, j) => (j === i ? { ...t, ...patch } : t)));

  const save = async () => {
    if (problem) {
      setShowProblem(true);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      // The standard rules are saved as "standard" (null), so a later change to them reaches this trip too.
      applyTrip(await api<TripEditor>(`/partner/trips/${editor.trip.id}/cancellation`, { method: 'PUT', body: { rules: isStandard ? null : rules } }));
      router.push(tripStepHref(editor.trip.id, 4));
    } catch (e) {
      setError(errorMessage(e));
      setSaving(false);
    }
  };

  const lastDays = tiers.at(-1)?.daysBefore;

  return (
    <>
      <div className="grid gap-10 lg:grid-cols-[1fr_340px]">
        <div className="max-w-[600px]">
          <h2 className="text-lg font-bold text-ink">Can travellers cancel this trip?</h2>
          <div className="mt-3 divide-y divide-divider">
            {[
              { value: true, title: 'Yes, it is refundable', body: 'Travellers get money back depending on how early they cancel.' },
              { value: false, title: 'No, it is non-refundable', body: 'Travellers see this clearly on the trip page and before they pay.' },
            ].map((option) => (
              <label key={String(option.value)} className="flex cursor-pointer gap-3 py-3">
                <input type="radio" name="refundable" className="mt-1 size-5 accent-brand" checked={refundable === option.value} onChange={() => setRefundable(option.value)} />
                <span>
                  <span className="block text-[15px] font-bold text-ink">{option.title}</span>
                  <span className="text-[13px] text-text-2">{option.body}</span>
                </span>
              </label>
            ))}
          </div>

          {refundable && (
            <>
              <h2 className="mt-7 text-lg font-bold text-ink">Start from a preset</h2>
              <div className="mt-3 inline-flex rounded-full bg-field p-1">
                {(Object.keys(presets) as (keyof typeof presets)[]).map((name) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() => setTiers(toTiers(presets[name]))}
                    className={cx('rounded-full px-5 py-2 text-sm font-bold capitalize', presetName === name ? 'bg-brand text-white' : 'text-text')}>
                    {name}
                  </button>
                ))}
              </div>

              <h2 className="mt-7 text-lg font-bold text-ink">Refund rules</h2>
              <div className="mt-2 divide-y divide-divider">
                {tiers.map((tier, i) => (
                  <div key={i} className="flex flex-wrap items-center gap-2.5 py-3 text-[15px]">
                    If they cancel
                    <SmallNumber value={tier.daysBefore} onChange={(v) => setTier(i, { daysBefore: v })} label={`Rule ${i + 1} days`} />
                    or more days before departure, refund
                    <SmallNumber value={tier.percent} onChange={(v) => setTier(i, { percent: v })} label={`Rule ${i + 1} percent`} />%
                    <button
                      type="button"
                      aria-label={`Remove rule ${i + 1}`}
                      className="ml-auto rounded-lg p-1.5 text-text-3 hover:bg-mist hover:text-danger"
                      onClick={() => setTiers((ts) => ts.filter((_, j) => j !== i))}>
                      <Icon name="close" size={18} />
                    </button>
                  </div>
                ))}
              </div>
              {lastDays && <p className="mt-3 text-[15px] text-text-2">Cancelled less than {lastDays} days before departure: no refund.</p>}
              <div className="mt-4 flex items-center gap-4">
                <Button
                  variant="outline"
                  size="sm"
                  className="border-brand text-brand"
                  disabled={tiers.length >= MAX_RULES}
                  onClick={() => {
                    const prev = tiers.at(-1);
                    const days = prev ? Math.max(1, Math.floor(Number(prev.daysBefore) / 2)) : 30;
                    setTiers([...tiers, { daysBefore: String(days), percent: prev ? String(Math.max(1, Math.floor(Number(prev.percent) / 2))) : '50' }]);
                  }}>
                  + Add a rule
                </Button>
                <span className="text-[13px] text-text-2">Up to {MAX_RULES} rules. Days go down and refunds never go up.</span>
              </div>
            </>
          )}

          {showProblem && problem && <p className="mt-4 text-[13px] text-danger">{problem}</p>}
          <OrganiserCancelsNote />
          {error && (
            <div className="mt-5">
              <ErrorNote>{error}</ErrorNote>
            </div>
          )}
        </div>
        <div>
          <RefundPreview rules={problem ? current : rules} />
        </div>
      </div>
      <StepFooter
        left={
          !isStandard && (
            <Button variant="link" onClick={() => { setRefundable(true); setTiers(toTiers(standard)); }}>
              Use the Compass standard rules
            </Button>
          )
        }
        right={
          <>
            <ButtonLink variant="outline" href={tripStepHref(editor.trip.id, 2)}>
              Back
            </ButtonLink>
            <Button onClick={save} loading={saving}>
              Save and continue
            </Button>
          </>
        }
      />
    </>
  );
}

function SmallNumber({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  return (
    <input
      type="number"
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="h-11 w-16 rounded-xl border border-transparent bg-field text-center text-[15px] font-bold outline-none focus:border-brand focus:bg-white"
    />
  );
}
