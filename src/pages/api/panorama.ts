import type { APIRoute } from 'astro';
import { PANORAMAS, isPanorama } from '../../data/panoramas';
import { authorize } from '../../lib/auth';
import { fail, handle, json, readJson } from '../../lib/http';
import { loadDefaultPanorama } from '../../lib/panorama';
import { store } from '../../lib/store';

export const GET: APIRoute = () =>
  handle(async () => json({ default: await loadDefaultPanorama(), panoramas: PANORAMAS }));

// Editor only. Body { "default": "<panorama id>" }.
export const PUT: APIRoute = (ctx) =>
  handle(async () => {
    if (!(await authorize(ctx, null))) return fail(401, 'Not authorised');
    const body = await readJson(ctx.request);
    if (!isPanorama(body?.default)) return fail(422, 'Pick one of the listed panoramas');
    await store().saveDefaultPanorama(body.default);
    return json({ default: body.default });
  });
