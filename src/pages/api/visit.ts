import type { APIRoute } from 'astro';
import { hasSession } from '../../lib/auth';
import { readJson } from '../../lib/http';
import { store } from '../../lib/store';
import { isBot, parseVisitStart, parseVisitUpdate, type Place } from '../../lib/visits';

const done = () => new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });

// Beacons from src/scripts/track.ts: { type: "start", ... } when a page opens, then { type: "update", ... }
// with how long it stayed open and what happened. It always answers 204, so nothing is learned by probing it.
export const POST: APIRoute = async (ctx) => {
  try {
    const ua = ctx.request.headers.get('user-agent') ?? '';
    // The site owner's own visits, from any browser signed in to the editor, aren't counted.
    if (isBot(ua) || hasSession(ctx.cookies)) return done();
    const body = await readJson(ctx.request);
    if (body?.type === 'start') {
      const place = (ctx.request as Request & { cf?: Place }).cf ?? {};
      const visit = parseVisitStart(body, ua, place, ctx.url.hostname);
      if (visit) await store().recordVisit(visit);
    } else if (body?.type === 'update') {
      const update = parseVisitUpdate(body);
      if (update) await store().updateVisit(update.id, update.progress);
    }
  } catch (err) {
    console.error('Could not record a visit', err);
  }
  return done();
};
