import { API_URL, clearSession, readSession } from '@/lib/server/session';

export async function POST() {
  const { refreshToken } = await readSession();
  if (refreshToken) {
    // Best effort: the cookies go either way.
    await fetch(`${API_URL}/v1/auth/logout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
      cache: 'no-store',
    }).catch(() => {});
  }
  await clearSession();
  return new Response(null, { status: 204 });
}
