/**
 * Forwards /api/v1/* to the Compass API with the signed-in organiser's access token,
 * refreshing it once when it has expired. Bodies (JSON or photo uploads) pass through as-is.
 */
import type { NextRequest } from 'next/server';

import { API_URL, clearSession, readSession, refreshTokens, saveSession } from '@/lib/server/session';

/** Response headers worth passing back to the browser. */
const PASS_HEADERS = ['content-type', 'content-disposition', 'cache-control'];

async function forward(request: NextRequest, path: string[]) {
  const target = `${API_URL}/v1/${path.map(encodeURIComponent).join('/')}${request.nextUrl.search}`;
  const hasBody = request.method !== 'GET' && request.method !== 'HEAD';
  const body = hasBody ? await request.arrayBuffer() : undefined;
  const contentType = request.headers.get('content-type');

  const send = (accessToken: string | undefined) =>
    fetch(target, {
      method: request.method,
      headers: {
        Accept: request.headers.get('accept') ?? 'application/json',
        ...(contentType ? { 'Content-Type': contentType } : {}),
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
      body,
      cache: 'no-store',
    });

  const session = await readSession();
  let accessToken = session.accessToken;
  // The access cookie expires before the token does; refresh up front instead of failing first.
  if (!accessToken && session.refreshToken) {
    const tokens = await refreshTokens(session.refreshToken);
    if (tokens) {
      await saveSession(tokens);
      accessToken = tokens.accessToken;
    }
  }

  let response: Response;
  try {
    response = await send(accessToken);
    if (response.status === 401 && session.refreshToken) {
      const tokens = await refreshTokens(session.refreshToken);
      if (tokens) {
        await saveSession(tokens);
        response = await send(tokens.accessToken);
      } else {
        await clearSession();
      }
    }
  } catch {
    return Response.json(
      { error: { code: 'api_unreachable', message: "Can't reach Compass right now. Please try again in a moment." } },
      { status: 502 },
    );
  }

  const headers = new Headers();
  for (const name of PASS_HEADERS) {
    const value = response.headers.get(name);
    if (value) headers.set(name, value);
  }
  return new Response(response.status === 204 ? null : response.body, { status: response.status, headers });
}

type Context = RouteContext<'/api/v1/[...path]'>;
const handle = async (request: NextRequest, ctx: Context) => forward(request, (await ctx.params).path);

export const GET = handle;
export const POST = handle;
export const PUT = handle;
export const PATCH = handle;
export const DELETE = handle;
