import { API_URL } from '@/lib/server/session';

/** Sends a sign-in code. In development the API also returns it as `devCode`. */
export async function POST(request: Request) {
  try {
    const res = await fetch(`${API_URL}/v1/auth/otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: await request.text(),
      cache: 'no-store',
    });
    return new Response(res.body, { status: res.status, headers: { 'content-type': 'application/json' } });
  } catch {
    return Response.json(
      { error: { code: 'api_unreachable', message: "Can't reach Compass right now. Please try again in a moment." } },
      { status: 502 },
    );
  }
}
