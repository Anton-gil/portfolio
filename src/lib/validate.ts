import type { PostInput, ProjectInput, Scope, SkillGroup } from './types';
import { SCOPES } from './types';

export class Invalid extends Error {}

type Body = Record<string, unknown>;

function text(value: unknown, field: string, max: number, required = false): string {
  if (value == null || value === '') {
    if (required) throw new Invalid(`${field} is required`);
    return '';
  }
  if (typeof value !== 'string') throw new Invalid(`${field} must be text`);
  const out = value.trim();
  if (!out && required) throw new Invalid(`${field} is required`);
  if (out.length > max) throw new Invalid(`${field} must be ${max} characters or fewer`);
  return out;
}

function link(value: unknown, field: string, allowUpload = false): string | null {
  if (value == null || value === '') return null;
  if (typeof value !== 'string' || value.length > 500) throw new Invalid(`${field} must be a web address`);
  if (allowUpload && /^\/uploads\/[\w.-]+$/.test(value)) return value;
  try {
    const url = new URL(value);
    if (url.protocol === 'https:' || url.protocol === 'http:') return url.href;
  } catch {
    // falls through to the error below
  }
  throw new Invalid(`${field} must start with https://`);
}

function tags(value: unknown): string[] {
  if (value == null || value === '') return [];
  const raw = Array.isArray(value) ? value : typeof value === 'string' ? value.split(',') : null;
  if (!raw) throw new Invalid('tags must be a list');
  const out = raw.map((tag) => text(tag, 'tag', 30)).filter(Boolean);
  if (out.length > 8) throw new Invalid('Use 8 tags or fewer');
  return [...new Set(out)];
}

function year(value: unknown): number | null {
  if (value == null || value === '') return null;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 2000 || n > 2100) throw new Invalid('year must be a four-digit year');
  return n;
}

function color(value: unknown): string {
  if (value == null || value === '') return '#7F77DD';
  if (typeof value !== 'string' || !/^#[0-9a-f]{6}$/i.test(value)) throw new Invalid('color must look like #7F77DD');
  return value.toUpperCase();
}

/** With `partial`, only the fields present in the body are validated and returned. */
export function parseProject(body: Body, partial: boolean): Partial<ProjectInput> {
  const has = (key: string) => !partial || key in body;
  const out: Partial<ProjectInput> = {};
  if (has('title')) out.title = text(body.title, 'title', 80, true);
  if (has('tagline')) out.tagline = text(body.tagline, 'tagline', 140);
  if (has('description')) out.description = text(body.description, 'description', 2000);
  if (has('tags')) out.tags = tags(body.tags);
  if (has('year')) out.year = year(body.year);
  if (has('link')) out.link = link(body.link, 'link');
  if (has('repo')) out.repo = link(body.repo, 'repo');
  if (has('image')) out.image = link(body.image, 'image', true);
  if (has('color')) out.color = color(body.color);
  if (has('hidden')) out.hidden = body.hidden === true;
  return out;
}

function count(value: unknown, field: string): number {
  if (value == null || value === '') return 0;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 0) throw new Invalid(`${field} must be a whole number`);
  return n;
}

export function parsePost(body: Body): PostInput {
  let postedAt = new Date();
  if (body.posted_at != null && body.posted_at !== '') {
    postedAt = new Date(String(body.posted_at));
    if (Number.isNaN(postedAt.getTime())) throw new Invalid('posted_at must be a date');
  }
  const url = link(body.url, 'url');
  if (!url) throw new Invalid('url is required');
  const images = body.images == null ? [] : body.images;
  if (!Array.isArray(images)) throw new Invalid('images must be a list');
  if (images.length > 20) throw new Invalid('Use 20 images or fewer');
  let shared: PostInput['shared'] = null;
  if (body.shared != null) {
    if (typeof body.shared !== 'object' || Array.isArray(body.shared)) throw new Invalid('shared must be an object');
    const s = body.shared as Body;
    shared = { author: text(s.author, 'shared author', 120, true), text: text(s.text, 'shared text', 3000) };
  }
  const words = text(body.text, 'text', 3000);
  if (!words && !images.length) throw new Invalid('A post needs text or images');
  return {
    url,
    text: words,
    images: images.map((src) => link(src, 'image', true)).filter((src): src is string => !!src),
    likes: count(body.likes, 'likes'),
    comments: count(body.comments, 'comments'),
    shared,
    posted_at: postedAt.toISOString(),
  };
}

export function parseToken(body: Body): { name: string; scopes: Scope[] } {
  const name = text(body.name, 'name', 60, true);
  const scopes = Array.isArray(body.scopes)
    ? SCOPES.filter((scope) => (body.scopes as unknown[]).includes(scope))
    : [];
  if (!scopes.length) throw new Invalid('Pick at least one permission');
  return { name, scopes };
}

/** Body: { "groups": [{ "group": "Languages", "color": "#ffc93c", "items": ["Python"] }] }. Repeats are dropped. */
export function parseSkills(body: Body): SkillGroup[] {
  const raw = body.groups;
  if (!Array.isArray(raw)) throw new Invalid('groups must be a list');
  if (raw.length > 12) throw new Invalid('Use 12 groups or fewer');
  const names = new Set<string>();
  return raw.map((entry) => {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) throw new Invalid('Each group must be an object');
    const g = entry as Body;
    const group = text(g.group, 'Group name', 30, true);
    if (names.has(group.toLowerCase())) throw new Invalid(`There are two groups called "${group}"`);
    names.add(group.toLowerCase());
    if (!Array.isArray(g.items)) throw new Invalid(`${group}: items must be a list`);
    if (g.items.length > 40) throw new Invalid(`${group}: use 40 skills or fewer`);
    const seen = new Set<string>();
    const items: string[] = [];
    for (const item of g.items) {
      const name = text(item, 'Skill', 32);
      if (!name || seen.has(name.toLowerCase())) continue;
      seen.add(name.toLowerCase());
      items.push(name);
    }
    const hex = typeof g.color === 'string' && /^#[0-9a-f]{6}$/i.test(g.color) ? g.color.toLowerCase() : '#eef0f7';
    return { group, color: hex, items };
  });
}

export function uniqueSlug(title: string, taken: string[]): string {
  const base =
    title
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'project';
  let slug = base;
  for (let n = 2; taken.includes(slug); n++) slug = `${base}-${n}`;
  return slug;
}
