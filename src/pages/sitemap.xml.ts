import type { APIRoute } from 'astro';
import { store } from '../lib/store';

// One page, so one entry. Its date follows the most recent project change, so crawlers come back after edits.
export const GET: APIRoute = async ({ site, url }) => {
  const origin = (site ?? url).origin;
  let updated = new Date().toISOString();
  try {
    const projects = await store().listProjects();
    const latest = projects.map((p) => p.updated_at).sort().pop();
    if (latest) updated = latest;
  } catch {
    // keep today's date
  }
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${origin}/</loc>
    <lastmod>${updated.slice(0, 10)}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>${origin}/cv/Anton_Gilchrist_CV.pdf</loc>
    <priority>0.6</priority>
  </url>
</urlset>
`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
};
