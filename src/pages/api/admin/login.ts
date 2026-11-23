import type { APIRoute } from 'astro';
import { checkPassword, sameOrigin, startSession } from '../../../lib/auth';
import { fail, handle, json, readJson } from '../../../lib/http';

const WINDOW_MS = 10 * 60 * 1000;
const MAX_TRIES = 5;
// Best effort: this lives in memory, so it resets when the server restarts.
const tries = new Map<string, { count: number; until: number }>();

export const POST: APIRoute = (ctx) =>
  handle(async () => {
    if (!sameOrigin(ctx.request)) return fail(403, 'Sign in from the site itself');

    let ip = 'unknown';
    try {
      ip = ctx.clientAddress;
    } catch {
      // some hosts don't expose the address
    }
    const now = Date.now();
    const record = tries.get(ip);
    if (record && record.until > now && record.count >= MAX_TRIES) {
      return fail(429, 'Too many attempts. Try again in a few minutes.');
    }

    const password = (await readJson(ctx.request))?.password;
    await new Promise((resolve) => setTimeout(resolve, 300));
    if (typeof password !== 'string' || !checkPassword(password)) {
      const count = record && record.until > now ? record.count + 1 : 1;
      tries.set(ip, { count, until: now + WINDOW_MS });
      return fail(401, "That password isn't right");
    }

    tries.delete(ip);
    startSession(ctx.cookies);
    return json({ ok: true });
  });
