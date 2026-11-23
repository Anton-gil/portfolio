import type { APIRoute } from 'astro';
import { authorize } from '../../../lib/auth';
import { fail, handle, json, readJson } from '../../../lib/http';
import { store } from '../../../lib/store';
import type { ProjectInput } from '../../../lib/types';
import { parseProject } from '../../../lib/validate';

// Public: visible projects. With ?all=1 (editor or a read:all token): hidden ones too.
export const GET: APIRoute = (ctx) =>
  handle(async () => {
    const projects = await store().listProjects();
    if (ctx.url.searchParams.get('all') === '1') {
      if (!(await authorize(ctx, 'read:all'))) return fail(401, 'Not authorised');
      return json({ projects });
    }
    return json({ projects: projects.filter((p) => !p.hidden) }, 200, { 'Cache-Control': 'public, s-maxage=30' });
  });

export const POST: APIRoute = (ctx) =>
  handle(async () => {
    if (!(await authorize(ctx, 'projects:write'))) return fail(401, 'Not authorised');
    const body = await readJson(ctx.request);
    if (!body) return fail(400, 'Send a JSON object');
    const project = await store().createProject(parseProject(body, false) as ProjectInput);
    return json({ project }, 201);
  });
