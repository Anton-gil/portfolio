// Supabase store. Talks to PostgREST and Storage directly with the service role key,
// so the key must only ever be set on the server.
import { randomUUID } from 'node:crypto';
import type { Post, Project, SkillGroup, Store, Token, Visit } from '../types';
import { uniqueSlug } from '../validate';

export function supabaseStore(url: string, key: string, bucket: string): Store {
  const base = url.replace(/\/+$/, '');
  const auth = { apikey: key, Authorization: `Bearer ${key}` };
  const q = encodeURIComponent;

  async function rest<T>(query: string, method = 'GET', body?: unknown, prefer?: string): Promise<T> {
    const res = await fetch(`${base}/rest/v1/${query}`, {
      method,
      headers: { ...auth, 'Content-Type': 'application/json', ...(prefer ? { Prefer: prefer } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const raw = await res.text();
    if (!res.ok) throw new Error(`Supabase ${method} ${query.split('?')[0]} failed (${res.status}): ${raw}`);
    return (raw ? JSON.parse(raw) : undefined) as T;
  }

  const rows = 'return=representation';

  return {
    listProjects: () => rest<Project[]>('projects?select=*&order=sort.asc'),

    async createProject(input) {
      const existing = await rest<Pick<Project, 'slug' | 'sort'>[]>('projects?select=slug,sort');
      const now = new Date().toISOString();
      const row: Project = {
        ...input,
        id: randomUUID(),
        slug: uniqueSlug(input.title, existing.map((p) => p.slug)),
        sort: existing.reduce((max, p) => Math.max(max, p.sort), -1) + 1,
        created_at: now,
        updated_at: now,
      };
      return (await rest<Project[]>('projects', 'POST', row, rows))[0];
    },

    async updateProject(id, patch) {
      const out = await rest<Project[]>(
        `projects?id=eq.${q(id)}`,
        'PATCH',
        { ...patch, updated_at: new Date().toISOString() },
        rows,
      );
      return out[0] ?? null;
    },

    async deleteProject(id) {
      return (await rest<Project[]>(`projects?id=eq.${q(id)}`, 'DELETE', undefined, rows)).length > 0;
    },

    async reorderProjects(ids) {
      await Promise.all(ids.map((id, sort) => rest(`projects?id=eq.${q(id)}`, 'PATCH', { sort })));
    },

    listPosts: (limit = 20) => rest<Post[]>(`posts?select=*&order=posted_at.desc&limit=${limit}`),

    async upsertPost(input) {
      const found = await rest<Post[]>(`posts?select=id&url=eq.${q(input.url)}`);
      if (found[0]) return (await rest<Post[]>(`posts?id=eq.${q(found[0].id)}`, 'PATCH', input, rows))[0];
      const row: Post = { ...input, id: randomUUID(), created_at: new Date().toISOString() };
      return (await rest<Post[]>('posts', 'POST', row, rows))[0];
    },

    async deletePost(id) {
      return (await rest<Post[]>(`posts?id=eq.${q(id)}`, 'DELETE', undefined, rows)).length > 0;
    },

    listTokens: () => rest<Token[]>('tokens?select=*&order=created_at.asc'),

    async createToken(token) {
      await rest('tokens', 'POST', token);
    },

    async findTokenByHash(hash) {
      return (await rest<Token[]>(`tokens?select=*&hash=eq.${q(hash)}`))[0] ?? null;
    },

    async touchToken(id) {
      await rest(`tokens?id=eq.${q(id)}`, 'PATCH', { last_used_at: new Date().toISOString() });
    },

    async deleteToken(id) {
      return (await rest<Token[]>(`tokens?id=eq.${q(id)}`, 'DELETE', undefined, rows)).length > 0;
    },

    async saveUpload(name, type, bytes) {
      const res = await fetch(`${base}/storage/v1/object/${q(bucket)}/${q(name)}`, {
        method: 'POST',
        headers: { ...auth, 'Content-Type': type, 'Cache-Control': 'max-age=31536000', 'x-upsert': 'true' },
        body: bytes,
      });
      if (!res.ok) throw new Error(`Supabase upload failed (${res.status}): ${await res.text()}`);
      return `${base}/storage/v1/object/public/${q(bucket)}/${q(name)}`;
    },

    async getSkills() {
      const found = await rest<{ value: SkillGroup[] }[]>('settings?select=value&key=eq.skills');
      return found[0]?.value ?? null;
    },

    async saveSkills(groups) {
      await rest('settings', 'POST', { key: 'skills', value: groups, updated_at: new Date().toISOString() }, 'resolution=merge-duplicates');
    },

    async getDefaultPanorama() {
      const found = await rest<{ value: { default?: string } }[]>('settings?select=value&key=eq.panorama');
      return found[0]?.value?.default ?? null;
    },

    async saveDefaultPanorama(id) {
      await rest('settings', 'POST', { key: 'panorama', value: { default: id }, updated_at: new Date().toISOString() }, 'resolution=merge-duplicates');
    },

    async recordVisit(visit) {
      await rest('visits', 'POST', visit, 'resolution=ignore-duplicates');
    },

    async updateVisit(id, progress) {
      // Only page views from the last day can still be updated, so an old id can't rewrite history.
      const since = new Date(Date.now() - 864e5).toISOString();
      await rest(`visits?id=eq.${q(id)}&started_at=gte.${q(since)}`, 'PATCH', { ...progress, updated_at: new Date().toISOString() });
    },

    listVisits: (since, limit) => rest<Visit[]>(`visits?select=*&started_at=gte.${q(since)}&order=started_at.desc&limit=${limit}`),
  };
}
