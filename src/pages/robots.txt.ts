import type { APIRoute } from 'astro';

// Search engines and AI crawlers are welcome everywhere except the editor and the API.
const AI_CRAWLERS = [
  'GPTBot',
  'OAI-SearchBot',
  'ChatGPT-User',
  'ClaudeBot',
  'Claude-SearchBot',
  'Claude-User',
  'PerplexityBot',
  'Perplexity-User',
  'Google-Extended',
  'Applebot-Extended',
  'CCBot',
];

export const GET: APIRoute = ({ site, url }) => {
  const origin = (site ?? url).origin;
  const rules = ['*', ...AI_CRAWLERS].map((agent) => `User-agent: ${agent}\nAllow: /\nDisallow: /admin\nDisallow: /api/\n`);
  const body = `${rules.join('\n')}\nSitemap: ${origin}/sitemap.xml\n`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
};
