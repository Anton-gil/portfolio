import type { APIRoute } from 'astro';
import { authorize } from '../../../lib/auth';
import { fail, handle, json, readJson } from '../../../lib/http';
import { store } from '../../../lib/store';
import { parsePost } from '../../../lib/validate';

export const GET: APIRoute = (ctx) =>
  handle(async () => {
    const limit = Math.min(50, Math.max(1, Number(ctx.url.searchParams.get('limit')) || 20));
    return json({ posts: await store().listPosts(limit) }, 200, { 'Cache-Control': 'public, s-maxage=30' });
  });

// Adds a post, or updates the one that already has the same url.
export const POST: APIRoute = (ctx) =>
  handle(async () => {
    if (!(await authorize(ctx, 'posts:write'))) return fail(401, 'Not authorised');
    const body = await readJson(ctx.request);
    if (!body) return fail(400, 'Send a JSON object');
    return json({ post: await store().upsertPost(parsePost(body)) }, 201);
  });
