'use client';

import { useQueryClient } from '@tanstack/react-query';
import type { Route } from 'next';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';

import { Button, ErrorNote, Field, Input, Loading, Select } from '@/components/ui';
import { api, errorMessage, fieldErrors } from '@/lib/api';
import { phone as formatPhone, withoutKey } from '@/lib/format';
import { safeNext } from '@/lib/navigation';
import { useMe } from '@/lib/queries';
import { BUSINESS_TYPES, TRIPS_PER_MONTH, type PartnerMe } from '@/lib/types';

type Form = {
  name: string;
  businessName: string;
  businessType: (typeof BUSINESS_TYPES)[number];
  basedIn: string;
  instagram: string;
  tripsPerMonth: (typeof TRIPS_PER_MONTH)[number];
  acceptTerms: boolean;
};

function validate(f: Form) {
  const errors: Partial<Record<keyof Form, string>> = {};
  if (f.name.trim().length < 2) errors.name = 'Enter your full name.';
  if (f.businessName.trim().length < 2) errors.businessName = 'Enter your business or brand name.';
  if (f.basedIn.trim().length < 2) errors.basedIn = 'Enter where you are based.';
  if (!f.acceptTerms) errors.acceptTerms = 'Please agree to the Organiser agreement and Privacy policy.';
  return errors;
}

/** Step 1 of the Join design: the business. Documents (step 2) come with the KYC page. */
export function JoinForm() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const next = safeNext(useSearchParams().get('next'));
  const me = useMe();

  const [form, setForm] = useState<Form>({
    name: '',
    businessName: '',
    businessType: 'Proprietorship',
    basedIn: '',
    instagram: '',
    tripsPerMonth: '1–3',
    acceptTerms: false,
  });
  const [prefilled, setPrefilled] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const [serverErrors, setServerErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Already an organiser (or just joined): nothing to join. Until the business documents are
  // in, the verification page is the place to be.
  useEffect(() => {
    const organiser = me.data?.organiser;
    if (!organiser) return;
    router.replace((next === '/' && organiser.application.status === 'draft' ? '/application' : next) as Route);
  }, [me.data, next, router]);

  // Start with the name on the Compass account, once it has loaded.
  if (me.data && !prefilled) {
    setPrefilled(true);
    if (me.data.user.name) setForm((f) => ({ ...f, name: me.data.user.name ?? '' }));
  }

  if (me.isPending || me.data?.organiser) return <Loading />;
  if (me.isError) return <ErrorNote onRetry={() => me.refetch()}>{errorMessage(me.error)}</ErrorNote>;

  const errors = validate(form);
  const err = (key: keyof Form) => serverErrors[key] ?? (showErrors ? errors[key] : undefined);
  const set = <K extends keyof Form>(key: K, value: Form[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setServerErrors((current) => withoutKey(current, key));
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (Object.keys(errors).length > 0) {
      setShowErrors(true);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const result = await api<PartnerMe>('/partner/signup', {
        method: 'POST',
        body: {
          name: form.name.trim(),
          businessName: form.businessName.trim(),
          businessType: form.businessType,
          basedIn: form.basedIn.trim(),
          instagram: form.instagram.trim() || undefined,
          tripsPerMonth: form.tripsPerMonth,
          acceptTerms: true,
        },
      });
      // The effect above moves on to business verification (or where they were going).
      queryClient.setQueryData(['partner', 'me'], result);
    } catch (e2) {
      setServerErrors(fieldErrors(e2));
      setError(errorMessage(e2));
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate>
      <p className="text-[13px] font-bold tracking-wide text-brand">YOUR BUSINESS</p>
      <h1 className="mt-2 text-[28px] leading-tight font-extrabold tracking-tight text-ink">Join Compass for Organisers</h1>
      <p className="mt-1.5 text-[15px] text-text-2">Takes about 3 minutes. You can add your documents for verification afterwards.</p>

      <div className="mt-8 grid grid-cols-1 gap-x-4 gap-y-5 sm:grid-cols-2">
        <Field label="Your full name" error={err('name')}>
          <Input value={form.name} onChange={(e) => set('name', e.target.value)} autoComplete="name" placeholder="Rohit Negi" />
        </Field>
        <Field label="Mobile number">
          <div className="relative">
            <Input value={formatPhone(me.data.user.phone)} readOnly className="pr-20 text-text-2" />
            <span className="absolute top-1/2 right-4 -translate-y-1/2 text-xs font-bold text-ok">Verified</span>
          </div>
        </Field>
        <Field label="Business or brand name" error={err('businessName')} className="sm:col-span-2">
          <Input value={form.businessName} onChange={(e) => set('businessName', e.target.value)} placeholder="Parvati Trails" />
        </Field>
        <Field label="Business type" error={err('businessType')}>
          <Select value={form.businessType} onChange={(e) => set('businessType', e.target.value as Form['businessType'])}>
            {BUSINESS_TYPES.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </Select>
        </Field>
        <Field label="Based in" error={err('basedIn')}>
          <Input value={form.basedIn} onChange={(e) => set('basedIn', e.target.value)} placeholder="Kasol, Himachal Pradesh" />
        </Field>
        <Field label="Instagram or website" error={err('instagram')} hint="Optional">
          <Input value={form.instagram} onChange={(e) => set('instagram', e.target.value)} placeholder="@parvatitrails" />
        </Field>
        <Field label="Trips you run each month" error={err('tripsPerMonth')}>
          <Select value={form.tripsPerMonth} onChange={(e) => set('tripsPerMonth', e.target.value as Form['tripsPerMonth'])}>
            {TRIPS_PER_MONTH.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </Select>
        </Field>
      </div>

      <label className="mt-6 flex items-start gap-3 text-[15px] text-text">
        <input
          type="checkbox"
          className="mt-0.5 size-5 shrink-0 accent-brand"
          checked={form.acceptTerms}
          onChange={(e) => set('acceptTerms', e.target.checked)}
        />
        <span>
          I agree to the{' '}
          <Link href="/legal/organiser-terms" target="_blank" className="font-semibold text-brand underline">
            Organiser agreement
          </Link>{' '}
          and{' '}
          <Link href="/legal/privacy" target="_blank" className="font-semibold text-brand underline">
            Privacy policy
          </Link>
          .
        </span>
      </label>
      {err('acceptTerms') && <p className="mt-2 text-[13px] text-danger">{err('acceptTerms')}</p>}

      {error && Object.keys(serverErrors).length === 0 && (
        <div className="mt-6">
          <ErrorNote>{error}</ErrorNote>
        </div>
      )}

      <Button type="submit" className="mt-6 w-full" loading={saving}>
        Create organiser account
      </Button>
      <p className="mt-4 text-center text-sm text-text-2">
        Signed in as {formatPhone(me.data.user.phone)}.{' '}
        <button
          type="button"
          className="font-semibold text-brand hover:underline"
          onClick={async () => {
            await fetch('/api/auth/logout', { method: 'POST' });
            queryClient.clear();
            router.replace('/login');
          }}>
          Use another number
        </button>
      </p>
    </form>
  );
}
