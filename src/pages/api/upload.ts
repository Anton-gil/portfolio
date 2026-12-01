import type { APIRoute } from 'astro';
import { randomUUID } from 'node:crypto';
import { authorize } from '../../lib/auth';
import { fail, handle, json } from '../../lib/http';
import { IMAGE_EXT, sniffImage } from '../../lib/images';
import { store } from '../../lib/store';

const MAX_BYTES = 2 * 1024 * 1024;

// Send the image itself as the request body, with its type in Content-Type.
export const POST: APIRoute = (ctx) =>
  handle(async () => {
    if (!(await authorize(ctx, 'projects:write'))) return fail(401, 'Not authorised');
    const type = (ctx.request.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase();
    const ext = IMAGE_EXT[type];
    if (!ext) return fail(415, 'Send a PNG, JPEG, WebP or AVIF image');
    if (Number(ctx.request.headers.get('content-length') ?? 0) > MAX_BYTES) return fail(413, 'Images must be 2 MB or smaller');
    const bytes = new Uint8Array(await ctx.request.arrayBuffer());
    if (!bytes.length) return fail(400, 'The image was empty');
    if (bytes.length > MAX_BYTES) return fail(413, 'Images must be 2 MB or smaller');
    // The declared type has to match the file's own signature.
    if (sniffImage(bytes) !== type) return fail(415, "That file isn't the image type it claims to be");
    return json({ url: await store().saveUpload(`${randomUUID()}.${ext}`, type, bytes) }, 201);
  });
