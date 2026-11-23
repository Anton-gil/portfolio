import type { APIRoute } from 'astro';
import { endSession, sameOrigin } from '../../../lib/auth';
import { fail, json } from '../../../lib/http';

export const POST: APIRoute = ({ request, cookies }) => {
  if (!sameOrigin(request)) return fail(403, 'Sign out from the site itself');
  endSession(cookies);
  return json({ ok: true });
};
