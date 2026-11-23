// Copies the starter projects in data/seed.json to a running site through its API.
// Usage: PORTFOLIO_TOKEN=ag_... node scripts/seed.mjs https://your-site.example
import { readFileSync } from 'node:fs';

const site = (process.argv[2] || '').replace(/\/+$/, '');
const token = process.env.PORTFOLIO_TOKEN;
if (!site || !token) {
  console.error('Usage: PORTFOLIO_TOKEN=<token with project access> node scripts/seed.mjs <site url>');
  process.exit(1);
}

const { projects } = JSON.parse(readFileSync(new URL('../data/seed.json', import.meta.url), 'utf8'));
for (const project of projects) {
  const res = await fetch(`${site}/api/projects`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(project),
  });
  console.log(res.ok ? `Added ${project.title}` : `Failed ${project.title}: ${res.status} ${await res.text()}`);
}
