import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import type { AstroCookies } from 'astro';
import type { Scope } from './types';
import { store } from './store';

const COOKIE = 'ag_session';
const MAX_AGE = 60 * 60 * 24 * 7;

export const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');

// Hashing first makes both inputs the same length, which timingSafeEqual requires.
const safeEqual = (a: string, b: string) =>
  timingSafeEqual(createHash('sha256').update(a).digest(), createHash('sha256').update(b).digest());

function secret(): string {
  const value = process.env.SESSION_SECRET;
  if (!value || value.length < 32) throw new Error('SESSION_SECRET is missing or too short. Run `npm run setup`.');
  return value;
}

const sign = (value: string) => createHmac('sha256', secret()).update(value).digest('base64url');

export function checkPassword(given: string): boolean {
  const password = process.env.ADMIN_PASSWORD;
  return !!password && !!given && safeEqual(given, password);
}

export function startSession(cookies: AstroCookies): void {
  const expires = String(Date.now() + MAX_AGE * 1000);
  cookies.set(COOKIE, `${expires}.${sign(expires)}`, {
    httpOnly: true,
    sameSite: 'strict',
    secure: import.meta.env.PROD,
    path: '/',
    maxAge: MAX_AGE,
  });
}

export function endSession(cookies: AstroCookies): void {
  cookies.delete(COOKIE, { path: '/' });
}

export function hasSession(cookies: AstroCookies): boolean {
  const [expires, signature] = (cookies.get(COOKIE)?.value ?? '').split('.');
  if (!expires || !signature) return false;
  return safeEqual(signature, sign(expires)) && Number(expires) > Date.now();
}

export function sameOrigin(request: Request): boolean {
  const origin = request.headers.get('origin');
  return !!origin && origin === new URL(request.url).origin;
}

/**
 * Allows a request that carries an API token with `scope`, or the editor's login cookie.
 * Pass `null` for editor-only routes. Cookie requests that change data must come from this site.
 */
export async function authorize(
  ctx: { request: Request; cookies: AstroCookies },
  scope: Scope | null,
): Promise<'token' | 'session' | null> {
  const header = ctx.request.headers.get('authorization');
  if (header?.startsWith('Bearer ')) {
    if (!scope) return null;
    const token = await store().findTokenByHash(sha256(header.slice(7).trim()));
    if (!token || !token.scopes.includes(scope)) return null;
    await store().touchToken(token.id);
    return 'token';
  }
  if (!hasSession(ctx.cookies)) return null;
  if (ctx.request.method !== 'GET' && !sameOrigin(ctx.request)) return null;
  return 'session';
}

export function newToken(): { raw: string; hash: string } {
  const raw = `ag_${randomBytes(32).toString('base64url')}`;
  return { raw, hash: sha256(raw) };
}
