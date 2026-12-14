import { API_URL, saveSession, type Tokens } from '@/lib/server/session';

/** Checks the code; on success keeps the tokens in httpOnly cookies and returns only the user. */
export async function POST(request: Request) {
  let res: Response;
  try {
    res = await fetch(`${API_URL}/v1/auth/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: await request.text(),
      cache: 'no-store',
    });
  } catch {
    return Response.json(
      { error: { code: 'api_unreachable', message: "Can't reach Compass right now. Please try again in a moment." } },
      { status: 502 },
    );
  }
  const data = await res.json();
  if (!res.ok) return Response.json(data, { status: res.status });

  const { accessToken, refreshToken, expiresInSeconds, user } = data as Tokens & { user: unknown };
  await saveSession({ accessToken, refreshToken, expiresInSeconds });
  return Response.json({ user });
}
