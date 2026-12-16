'use client';

import { useQueryClient } from '@tanstack/react-query';
import type { Route } from 'next';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';

import { Button, Field, Input } from '@/components/ui';
import { api, errorMessage, request } from '@/lib/api';
import { phone as formatPhone } from '@/lib/format';
import { safeNext } from '@/lib/navigation';
import type { PartnerMe } from '@/lib/types';

type OtpSent = { resendAfterSeconds: number; devCode?: string };

/** Phone number, then the 6-digit code. New organisers continue to Join after this. */
export function LoginForm() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const next = safeNext(useSearchParams().get('next'));

  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [sent, setSent] = useState<OtpSent | null>(null);
  const [resendIn, setResendIn] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (resendIn <= 0) return;
    const timer = setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendIn]);

  const sendCode = async (e?: FormEvent) => {
    e?.preventDefault();
    if (!/^[6-9]\d{9}$/.test(phone)) {
      setError('Enter your 10-digit mobile number.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const result = await request<OtpSent>('/api/auth/otp', { method: 'POST', body: { phone } });
      setSent(result);
      setCode('');
      setResendIn(result.resendAfterSeconds);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const verify = async (e: FormEvent) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(code)) {
      setError('Enter the 6-digit code.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await request('/api/auth/verify', { method: 'POST', body: { phone, code } });
      const me = await api<PartnerMe>('/partner/me');
      queryClient.setQueryData(['partner', 'me'], me);
      // The Compass team lands on the admin panel; organisers on their portal; everyone else finishes joining.
      const destination =
        me.user.role === 'admin' && (next === '/' || !me.organiser)
          ? '/admin'
          : me.organiser
            ? next
            : `/join${next !== '/' ? `?next=${encodeURIComponent(next)}` : ''}`;
      router.replace(destination as Route);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <div>
      <h1 className="text-[28px] leading-tight font-extrabold tracking-tight text-ink">Log in to Compass for Organisers</h1>
      <p className="mt-1.5 text-[15px] text-text-2">New here? Log in with your mobile number, then tell us about your business.</p>

      {!sent ? (
        <form onSubmit={sendCode} className="mt-8 space-y-5" noValidate>
          <Field label="Mobile number" error={error ?? undefined}>
            <div className="flex">
              <span className="flex h-11 items-center rounded-l-xl bg-field pl-4 text-[15px] text-text-2">+91</span>
              <Input
                className="rounded-l-none pl-2"
                inputMode="numeric"
                autoComplete="tel-national"
                placeholder="98110 22334"
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(-10))}
                autoFocus
                aria-label="Mobile number"
              />
            </div>
          </Field>
          <Button type="submit" className="w-full" loading={busy}>
            Get code
          </Button>
        </form>
      ) : (
        <form onSubmit={verify} className="mt-8 space-y-5" noValidate>
          <p className="text-[15px] text-text">
            We sent a 6-digit code to <span className="font-bold">{formatPhone(phone)}</span>.{' '}
            <button type="button" className="font-semibold text-brand hover:underline" onClick={() => setSent(null)}>
              Change number
            </button>
          </p>
          {sent.devCode && (
            <p className="rounded-xl bg-sunrise-tint px-4 py-3 text-sm text-warn">
              Development code: <span className="font-bold tracking-widest">{sent.devCode}</span>
            </p>
          )}
          <Field label="Code" error={error ?? undefined}>
            <Input
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="6-digit code"
              className="tracking-[0.4em]"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              autoFocus
            />
          </Field>
          <Button type="submit" className="w-full" loading={busy}>
            Log in
          </Button>
          <p className="text-center text-sm text-text-2">
            {resendIn > 0 ? (
              `You can ask for a new code in ${resendIn}s`
            ) : (
              <button type="button" className="font-semibold text-brand hover:underline" onClick={() => sendCode()}>
                Send a new code
              </button>
            )}
          </p>
        </form>
      )}
    </div>
  );
}
