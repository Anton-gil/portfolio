import type { APIRoute } from 'astro';
import { profile } from '../data/profile';
import { loadSkills } from '../lib/skills';
import { store } from '../lib/store';
import type { Project } from '../lib/types';

// A plain-text summary for AI assistants and AI search (the llms.txt convention). It's built from the
// same data as the page, so new projects show up here as soon as they're added in the editor.
export const GET: APIRoute = async ({ site, url }) => {
  const origin = (site ?? url).origin;
  let projects: Project[] = [];
  try {
    projects = (await store().listProjects()).filter((p) => !p.hidden);
  } catch {
    // the summary still works without projects
  }

  const links = [
    ['Portfolio', origin],
    ['GitHub', profile.links.github],
    ['LinkedIn', profile.links.linkedin],
    ['YouTube', profile.links.youtube],
    ['Instagram', profile.links.instagram],
    ['CV (PDF)', `${origin}${profile.cv}`],
  ].filter(([, href]) => href);

  const lines = [
    `# ${profile.name}`,
    '',
    `> ${profile.name} is an AI and data science engineer, researcher and builder based in ${profile.location}. ${profile.intro}`,
    '',
    ...profile.about,
    '',
    '## Roles',
    '',
    ...['AI and data science engineer', 'Machine learning engineer', 'AI researcher', 'Builder and hackathon regular'].map((r) => `- ${r}`),
    '',
    '## Experience',
    '',
    ...profile.positions.flatMap((p) => [
      `- **${p.title}**, ${p.org}${p.when ? ` (${p.when})` : ''}`,
      ...p.points.map((point) => `  - ${point}`),
    ]),
    '',
    '## Research',
    '',
    ...profile.research.flatMap((r) => [`- **${r.title}**: ${r.status.toLowerCase()} at ${r.venue}, ${r.when}`, ...r.points.map((point) => `  - ${point}`)]),
    '',
    '## Projects',
    '',
    ...projects.map((p) => {
      const where = [p.link && `live: ${p.link}`, p.repo && `code: ${p.repo}`].filter(Boolean).join(', ');
      const meta = [p.year, ...p.tags].filter(Boolean).join(', ');
      return `- [${p.title}](${origin}/projects/${p.slug}): ${p.tagline}${meta ? ` [${meta}]` : ''}${where ? ` (${where})` : ''}`;
    }),
    '',
    '## Hackathons and competitions',
    '',
    ...profile.hackathons.map((h) => `- ${h.name}: ${h.detail}, ${h.place}${h.badge ? ` (${h.badge})` : ''}`),
    '',
    '## Skills',
    '',
    ...(await loadSkills()).filter((g) => g.items.length).map((g) => `- ${g.group}: ${g.items.join(', ')}`),
    '',
    '## Contact',
    '',
    `- Email: ${profile.email}`,
    ...links.map(([label, href]) => `- [${label}](${href})`),
    '',
  ];

  return new Response(lines.join('\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, s-maxage=300' },
  });
};
