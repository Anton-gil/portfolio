import { defineConfig } from 'astro/config';
import vercel from '@astrojs/vercel';
import { loadEnv } from 'vite';

// Server code reads process.env, so copy .env into it for local dev.
const fileEnv = loadEnv(process.env.NODE_ENV ?? 'development', process.cwd(), '');
for (const [key, value] of Object.entries(fileEnv)) process.env[key] ??= value;

export default defineConfig({
  // The live address, used for canonical links, the sitemap and structured data. Set SITE_URL when deploying.
  site: process.env.SITE_URL || undefined,
  output: 'server',
  adapter: vercel(),
  build: { inlineStylesheets: 'always' },
  server: { port: 4321 },
  devToolbar: { enabled: false },
});
