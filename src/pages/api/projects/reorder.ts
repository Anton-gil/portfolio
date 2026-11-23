import type { APIRoute } from 'astro';
import { authorize } from '../../../lib/auth';
import { fail, handle, isId, json, readJson } from '../../../lib/http';
import { store } from '../../../lib/store';

// Body: { "ids": [...] } in the order the projects should appear.
export const POST: APIRoute = (ctx) =>
  handle(async () => {
    if (!(await authorize(ctx, 'projects:write'))) return fail(401, 'Not authorised');
    const ids = (await readJson(ctx.request))?.ids;
    if (!Array.isArray(ids) || ids.length > 200 || !ids.every((id) => typeof id === 'string' && isId(id))) {
      return fail(422, 'ids must be a list of project ids');
    }
    await store().reorderProjects(ids as string[]);
    return json({ ok: true });
  });
