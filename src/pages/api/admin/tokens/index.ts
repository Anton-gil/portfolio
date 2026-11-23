import type { APIRoute } from 'astro';
import { randomUUID } from 'node:crypto';
import { authorize, newToken } from '../../../../lib/auth';
import { fail, handle, json, readJson } from '../../../../lib/http';
import { store } from '../../../../lib/store';
import { parseToken } from '../../../../lib/validate';

// Editor only. Tokens can't manage tokens.
export const GET: APIRoute = (ctx) =>
  handle(async () => {
    if (!(await authorize(ctx, null))) return fail(401, 'Not authorised');
    const tokens = (await store().listTokens()).map(({ hash: _hash, ...rest }) => rest);
    return json({ tokens });
  });

// The token itself is returned once here and only its hash is stored.
export const POST: APIRoute = (ctx) =>
  handle(async () => {
    if (!(await authorize(ctx, null))) return fail(401, 'Not authorised');
    const body = await readJson(ctx.request);
    if (!body) return fail(400, 'Send a JSON object');
    const { name, scopes } = parseToken(body);
    const { raw, hash } = newToken();
    const id = randomUUID();
    await store().createToken({ id, name, hash, scopes, created_at: new Date().toISOString(), last_used_at: null });
    return json({ id, name, scopes, token: raw }, 201);
  });
