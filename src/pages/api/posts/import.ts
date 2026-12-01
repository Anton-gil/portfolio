import type { APIRoute } from 'astro';
import { authorize } from '../../../lib/auth';
import { fail, handle, json, readJson } from '../../../lib/http';
import { importLinkedInPost } from '../../../lib/linkedin';
import { store } from '../../../lib/store';
import { parsePost } from '../../../lib/validate';

// Body { "url": "<link to a public LinkedIn post>" }. Copies its text, photos, date and counts,
// or refreshes the post if it was imported before.
export const POST: APIRoute = (ctx) =>
  handle(async () => {
    if (!(await authorize(ctx, 'posts:write'))) return fail(401, 'Not authorised');
    const body = await readJson(ctx.request);
    if (typeof body?.url !== 'string') return fail(400, 'Send { "url": "<LinkedIn post link>" }');
    const post = parsePost({ ...(await importLinkedInPost(body.url)) });
    return json({ post: await store().upsertPost(post) }, 201);
  });
