import type { APIRoute } from 'astro';
import { randomUUID } from 'node:crypto';
import { authorize } from '../../lib/auth';
import { fail, handle, json } from '../../lib/http';
import { store } from '../../lib/store';

const MAX_BYTES = 2 * 1024 * 1024;
const EXT: Record<string, string> = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/avif': 'avif' };

const ascii = (bytes: Uint8Array, from: number, to: number) => String.fromCharCode(...bytes.subarray(from, to));

// The declared type has to match the file's own signature. SVG is left out because it can carry scripts.
function matches(type: string, b: Uint8Array): boolean {
  if (type === 'image/png') return b[0] === 0x89 && ascii(b, 1, 4) === 'PNG';
  if (type === 'image/jpeg') return b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
  if (type === 'image/webp') return ascii(b, 0, 4) === 'RIFF' && ascii(b, 8, 12) === 'WEBP';
  if (type === 'image/avif') return ascii(b, 4, 8) === 'ftyp';
  return false;
}

// Send the image itself as the request body, with its type in Content-Type.
export const POST: APIRoute = (ctx) =>
  handle(async () => {
    if (!(await authorize(ctx, 'projects:write'))) return fail(401, 'Not authorised');
    const type = (ctx.request.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase();
    const ext = EXT[type];
    if (!ext) return fail(415, 'Send a PNG, JPEG, WebP or AVIF image');
    if (Number(ctx.request.headers.get('content-length') ?? 0) > MAX_BYTES) return fail(413, 'Images must be 2 MB or smaller');
    const bytes = new Uint8Array(await ctx.request.arrayBuffer());
    if (!bytes.length) return fail(400, 'The image was empty');
    if (bytes.length > MAX_BYTES) return fail(413, 'Images must be 2 MB or smaller');
    if (!matches(type, bytes)) return fail(415, "That file isn't the image type it claims to be");
    return json({ url: await store().saveUpload(`${randomUUID()}.${ext}`, type, bytes) }, 201);
  });
