import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';
import { loadEnv } from 'vite';

// Server code reads process.env, so copy .env into it for local dev.
const fileEnv = loadEnv(process.env.NODE_ENV ?? 'development', process.cwd(), '');
for (const [key, value] of Object.entries(fileEnv)) process.env[key] ??= value;

// `astro dev` runs on Node so the local JSON store can use the disk. Builds target Cloudflare.
const dev = process.argv.includes('dev');

export default defineConfig({
  // The live address, used for canonical links, the sitemap and structured data. Set SITE_URL when deploying.
  site: process.env.SITE_URL || undefined,
  output: 'server',
  // Cloudflare's servers have no disk, so the live site keeps its data in Supabase.
  // Astro sessions and image resizing aren't used, so no KV or Images bindings are needed.
  adapter: dev ? undefined : cloudflare({ imageService: 'passthrough', prerenderEnvironment: 'node' }),
  session: false,
  build: { inlineStylesheets: 'always' },
  server: { port: 4321 },
  devToolbar: { enabled: false },
});
