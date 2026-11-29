import type { APIRoute } from 'astro';
import { authorize } from '../../lib/auth';
import { fail, handle, json, readJson } from '../../lib/http';
import { loadSkills } from '../../lib/skills';
import { store } from '../../lib/store';
import { parseSkills } from '../../lib/validate';

// Public: the skill groups shown in the inventory.
export const GET: APIRoute = () =>
  handle(async () => json({ groups: await loadSkills() }, 200, { 'Cache-Control': 'public, s-maxage=30' }));

// Replaces the whole list. Body: { "groups": [{ "group": "Languages", "color": "#ffc93c", "items": ["Python"] }] }
export const PUT: APIRoute = (ctx) =>
  handle(async () => {
    if (!(await authorize(ctx, 'skills:write'))) return fail(401, 'Not authorised');
    const body = await readJson(ctx.request);
    if (!body) return fail(400, 'Send a JSON object');
    const groups = parseSkills(body);
    await store().saveSkills(groups);
    return json({ groups });
  });
