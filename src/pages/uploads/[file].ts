// Serves images saved by the local store during development. With Supabase (the live site),
// images load straight from its storage instead, so this route has nothing to serve.
import type { APIRoute } from 'astro';

const TYPES: Record<string, string> = { png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', avif: 'image/avif' };

export const GET: APIRoute = async ({ params }) => {
  const match = /^(?:[0-9a-f-]{36}|li-[0-9a-f]{24})\.(png|jpg|webp|avif)$/.exec(params.file ?? '');
  if (!match || process.env.SUPABASE_URL) return new Response('Not found', { status: 404 });
  try {
    // Loaded only here, because Cloudflare's servers have no disk.
    const [{ promises: fs }, path, { UPLOAD_DIR }] = await Promise.all([
      import('node:fs'),
      import('node:path'),
      import('../../lib/store/local'),
    ]);
    const bytes = await fs.readFile(path.join(UPLOAD_DIR, match[0]));
    return new Response(bytes, {
      headers: { 'Content-Type': TYPES[match[1]], 'Cache-Control': 'public, max-age=31536000, immutable' },
    });
  } catch {
    return new Response('Not found', { status: 404 });
  }
};
