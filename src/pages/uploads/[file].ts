// Serves images saved by the local store. With Supabase, images load straight from its storage instead.
import type { APIRoute } from 'astro';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { UPLOAD_DIR } from '../../lib/store/local';

const TYPES: Record<string, string> = { png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', avif: 'image/avif' };

export const GET: APIRoute = async ({ params }) => {
  const match = /^[0-9a-f-]{36}\.(png|jpg|webp|avif)$/.exec(params.file ?? '');
  if (!match) return new Response('Not found', { status: 404 });
  try {
    const bytes = await fs.readFile(path.join(UPLOAD_DIR, match[0]));
    return new Response(bytes, {
      headers: { 'Content-Type': TYPES[match[1]], 'Cache-Control': 'public, max-age=31536000, immutable' },
    });
  } catch {
    return new Response('Not found', { status: 404 });
  }
};
