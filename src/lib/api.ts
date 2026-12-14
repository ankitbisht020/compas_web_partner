/**
 * Browser-side calls to the Compass API, through this app's /api/v1 proxy (which adds the
 * session). JSON in and out, or FormData for photo uploads.
 */

/** An error whose message can be shown to the organiser as-is. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

type Options = { method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'; body?: unknown };

export async function request<T>(url: string, { method = 'GET', body }: Options = {}): Promise<T> {
  const isForm = typeof FormData !== 'undefined' && body instanceof FormData;
  let res: Response;
  try {
    res = await fetch(url, {
      method,
      headers: body !== undefined && !isForm ? { 'Content-Type': 'application/json' } : undefined,
      body: isForm ? (body as FormData) : body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, 'offline', "Can't reach Compass. Check your internet connection and try again.");
  }

  if (res.status === 401 && url.startsWith('/api/v1/')) {
    // The session has ended (signed out elsewhere, or 30 days passed): log in again and come back.
    const next = window.location.pathname + window.location.search;
    // A full page load on purpose: it drops everything cached for the old session.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign(`/login?next=${encodeURIComponent(next)}`);
    throw new ApiError(401, 'unauthorized', 'Please log in again.');
  }
  if (res.status === 204) return undefined as T;

  const data = (await res.json().catch(() => null)) as { error?: { code: string; message: string; details?: unknown } } | null;
  if (!res.ok) {
    throw new ApiError(
      res.status,
      data?.error?.code ?? 'unknown',
      data?.error?.message ?? 'Something went wrong. Please try again.',
      data?.error?.details,
    );
  }
  return data as T;
}

/** A partner API call: `api('/partner/trips')` → GET /api/v1/partner/trips. */
export const api = <T>(path: string, options?: Options) => request<T>(`/api/v1${path}`, options);

export function errorMessage(e: unknown, fallback = 'Something went wrong. Please try again.') {
  return e instanceof ApiError ? e.message : fallback;
}

/** Field errors from a 400 `invalid_input` response, keyed by field name. */
export function fieldErrors(e: unknown): Record<string, string> {
  if (!(e instanceof ApiError) || !e.details || typeof e.details !== 'object') return {};
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(e.details as Record<string, unknown>)) {
    if (Array.isArray(value) && typeof value[0] === 'string') out[key] = value[0];
  }
  return out;
}
