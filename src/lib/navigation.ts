/**
 * Where to go after logging in. Only paths on this site are allowed, so a crafted
 * ?next=https://evil.example link can't send an organiser elsewhere.
 */
export function safeNext(next: string | null | undefined, fallback = '/') {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\')) return fallback;
  if (next.startsWith('/login')) return fallback;
  return next;
}
