/**
 * The browser never sees the API tokens. Route handlers keep them in httpOnly cookies and add
 * the access token to each request they forward to the Compass API (see app/api).
 */
import 'server-only';

import { cookies } from 'next/headers';

export const API_URL = (process.env.API_URL ?? 'http://localhost:4000').replace(/\/$/, '');

/** Short-lived access token, sent to the API as a Bearer token. */
export const ACCESS_COOKIE = 'compass_at';
/** 30-day refresh token; its presence is what proxy.ts checks to let someone into the portal. */
export const REFRESH_COOKIE = 'compass_rt';

const REFRESH_DAYS = 30;

export type Tokens = { accessToken: string; refreshToken: string; expiresInSeconds: number };

const cookieOptions = {
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: process.env.NODE_ENV === 'production',
  path: '/',
};

export async function saveSession(tokens: Tokens) {
  const store = await cookies();
  // Expire the access cookie a little early so a request never goes out with a token that dies on the way.
  store.set(ACCESS_COOKIE, tokens.accessToken, { ...cookieOptions, maxAge: Math.max(tokens.expiresInSeconds - 30, 60) });
  store.set(REFRESH_COOKIE, tokens.refreshToken, { ...cookieOptions, maxAge: REFRESH_DAYS * 24 * 60 * 60 });
}

export async function clearSession() {
  const store = await cookies();
  store.delete(ACCESS_COOKIE);
  store.delete(REFRESH_COOKIE);
}

export async function readSession() {
  const store = await cookies();
  return { accessToken: store.get(ACCESS_COOKIE)?.value, refreshToken: store.get(REFRESH_COOKIE)?.value };
}

/*
 * The API rotates refresh tokens and treats a reused one as theft: it signs the user out
 * everywhere. A page fires several requests at once, so when the access token runs out they
 * would all try to refresh with the same token. Share one refresh per token instead, and keep
 * its result for a short while for requests that still carry the old cookie.
 */
type Pending = { startedAt: number; result: Promise<Tokens | null> };
const KEEP_MS = 60_000;
const globalForRefresh = globalThis as unknown as { compassRefreshes?: Map<string, Pending> };
const refreshes = (globalForRefresh.compassRefreshes ??= new Map());

export function refreshTokens(refreshToken: string): Promise<Tokens | null> {
  const now = Date.now();
  for (const [token, pending] of refreshes) {
    if (now - pending.startedAt > KEEP_MS) refreshes.delete(token);
  }
  const existing = refreshes.get(refreshToken);
  if (existing) return existing.result;

  const result = fetch(`${API_URL}/v1/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken }),
    cache: 'no-store',
  })
    .then(async (res) => (res.ok ? ((await res.json()) as Tokens) : null))
    .catch(() => null);
  refreshes.set(refreshToken, { startedAt: now, result });
  return result;
}
