import type { APIRoute } from 'astro';
import { authorize } from '../../../lib/auth';
import { fail, handle, isId, json, readJson } from '../../../lib/http';
import { store } from '../../../lib/store';
import { parseProject } from '../../../lib/validate';

export const PATCH: APIRoute = (ctx) =>
  handle(async () => {
    if (!(await authorize(ctx, 'projects:write'))) return fail(401, 'Not authorised');
    if (!isId(ctx.params.id)) return fail(404, 'No such project');
    const body = await readJson(ctx.request);
    if (!body) return fail(400, 'Send a JSON object');
    const project = await store().updateProject(ctx.params.id, parseProject(body, true));
    return project ? json({ project }) : fail(404, 'No such project');
  });

export const DELETE: APIRoute = (ctx) =>
  handle(async () => {
    if (!(await authorize(ctx, 'projects:write'))) return fail(401, 'Not authorised');
    if (!isId(ctx.params.id)) return fail(404, 'No such project');
    return (await store().deleteProject(ctx.params.id)) ? json({ ok: true }) : fail(404, 'No such project');
  });
