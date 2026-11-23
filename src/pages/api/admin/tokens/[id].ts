import type { APIRoute } from 'astro';
import { authorize } from '../../../../lib/auth';
import { fail, handle, isId, json } from '../../../../lib/http';
import { store } from '../../../../lib/store';

export const DELETE: APIRoute = (ctx) =>
  handle(async () => {
    if (!(await authorize(ctx, null))) return fail(401, 'Not authorised');
    if (!isId(ctx.params.id)) return fail(404, 'No such token');
    return (await store().deleteToken(ctx.params.id)) ? json({ ok: true }) : fail(404, 'No such token');
  });
