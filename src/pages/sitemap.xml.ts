import type { APIRoute } from 'astro';
import { store } from '../lib/store';
import type { Project } from '../lib/types';

// The home page, one page per project and the CV. Dates follow the latest edit, so crawlers come back after changes.
export const GET: APIRoute = async ({ site, url }) => {
  const origin = (site ?? url).origin;
  let projects: Project[] = [];
  try {
    projects = (await store().listProjects()).filter((p) => !p.hidden);
  } catch {
    // the home page and CV are still listed
  }
  const day = (iso: string) => iso.slice(0, 10);
  const latest = projects.map((p) => p.updated_at).sort().pop() ?? new Date().toISOString();
  const entry = (loc: string, extra: string) => `  <url>\n    <loc>${loc}</loc>\n${extra}  </url>\n`;
  const body =
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    entry(`${origin}/`, `    <lastmod>${day(latest)}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>1.0</priority>\n`) +
    projects
      .map((p) => entry(`${origin}/projects/${encodeURIComponent(p.slug)}`, `    <lastmod>${day(p.updated_at)}</lastmod>\n    <priority>0.8</priority>\n`))
      .join('') +
    entry(`${origin}/cv/Anton_Gilchrist_CV.pdf`, `    <priority>0.6</priority>\n`) +
    `</urlset>\n`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
};
