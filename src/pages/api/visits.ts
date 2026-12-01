import type { APIRoute } from 'astro';
import { authorize } from '../../lib/auth';
import { fail, handle, json } from '../../lib/http';
import { store } from '../../lib/store';

// Editor only: page views from the last ?days=N days (1 to 365, 30 by default), newest first.
export const GET: APIRoute = (ctx) =>
  handle(async () => {
    if (!(await authorize(ctx, null))) return fail(401, 'Not authorised');
    const days = Math.min(365, Math.max(1, Math.round(Number(ctx.url.searchParams.get('days')) || 30)));
    const since = new Date(Date.now() - days * 864e5).toISOString();
    return json({ visits: await store().listVisits(since, 5000) });
  });
