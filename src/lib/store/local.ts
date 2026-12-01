// JSON-file store for local development. Cloudflare has no disk, so production uses Supabase.
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import type { Post, Project, ProjectInput, SkillGroup, Store, Token, Visit } from '../types';
import { uniqueSlug } from '../validate';

interface Db {
  projects: Project[];
  posts: Post[];
  tokens: Token[];
  skills?: SkillGroup[];
  panorama?: string;
  visits?: Visit[];
}

const DIR = path.resolve(process.cwd(), 'data');
const FILE = path.join(DIR, 'db.json');
const SEED = path.join(DIR, 'seed.json');
export const UPLOAD_DIR = path.join(DIR, 'uploads');

// Writes run one at a time so two requests can't clobber each other.
let queue: Promise<unknown> = Promise.resolve();

async function seed(): Promise<Db> {
  const raw = JSON.parse(await fs.readFile(SEED, 'utf8')) as { projects: ProjectInput[] };
  const now = new Date().toISOString();
  const projects: Project[] = [];
  raw.projects.forEach((input, sort) => {
    const slug = uniqueSlug(input.title, projects.map((p) => p.slug));
    projects.push({ ...input, id: randomUUID(), slug, sort, created_at: now, updated_at: now });
  });
  return { projects, posts: [], tokens: [] };
}

async function write(db: Db): Promise<void> {
  await fs.mkdir(DIR, { recursive: true });
  const tmp = `${FILE}.${process.pid}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(db, null, 2));
  await fs.rename(tmp, FILE);
}

// Creates db.json from the seed on first use. Shared so simultaneous first reads don't both write it.
let ready: Promise<void> | undefined;
function ensure(): Promise<void> {
  ready ??= fs
    .access(FILE)
    .catch(async () => write(await seed()))
    .catch((err) => {
      ready = undefined;
      throw err;
    });
  return ready;
}

async function read(): Promise<Db> {
  await ensure();
  try {
    return JSON.parse(await fs.readFile(FILE, 'utf8')) as Db;
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== 'ENOENT') throw err;
    // Someone deleted db.json while the server was running: seed it again.
    ready = undefined;
    await ensure();
    return JSON.parse(await fs.readFile(FILE, 'utf8')) as Db;
  }
}

function mutate<T>(fn: (db: Db) => T): Promise<T> {
  const run = queue.then(async () => {
    const db = await read();
    const out = fn(db);
    await write(db);
    return out;
  });
  queue = run.catch(() => {});
  return run;
}

const view = <T>(fn: (db: Db) => T): Promise<T> => queue.then(read).then(fn);

export function localStore(): Store {
  return {
    listProjects: () => view((db) => [...db.projects].sort((a, b) => a.sort - b.sort)),

    createProject: (input) =>
      mutate((db) => {
        const now = new Date().toISOString();
        const project: Project = {
          ...input,
          id: randomUUID(),
          slug: uniqueSlug(input.title, db.projects.map((p) => p.slug)),
          sort: db.projects.reduce((max, p) => Math.max(max, p.sort), -1) + 1,
          created_at: now,
          updated_at: now,
        };
        db.projects.push(project);
        return project;
      }),

    updateProject: (id, patch) =>
      mutate((db) => {
        const project = db.projects.find((p) => p.id === id);
        if (!project) return null;
        Object.assign(project, patch, { updated_at: new Date().toISOString() });
        return project;
      }),

    deleteProject: (id) =>
      mutate((db) => {
        const before = db.projects.length;
        db.projects = db.projects.filter((p) => p.id !== id);
        return db.projects.length < before;
      }),

    reorderProjects: (ids) =>
      mutate((db) => {
        ids.forEach((id, sort) => {
          const project = db.projects.find((p) => p.id === id);
          if (project) project.sort = sort;
        });
      }),

    listPosts: (limit = 20) =>
      view((db) => [...db.posts].sort((a, b) => b.posted_at.localeCompare(a.posted_at)).slice(0, limit)),

    upsertPost: (input) =>
      mutate((db) => {
        const existing = db.posts.find((p) => p.url === input.url);
        if (existing) return Object.assign(existing, input);
        const post: Post = { ...input, id: randomUUID(), created_at: new Date().toISOString() };
        db.posts.push(post);
        return post;
      }),

    deletePost: (id) =>
      mutate((db) => {
        const before = db.posts.length;
        db.posts = db.posts.filter((p) => p.id !== id);
        return db.posts.length < before;
      }),

    listTokens: () => view((db) => db.tokens),

    createToken: (token) =>
      mutate((db) => {
        db.tokens.push(token);
      }),

    findTokenByHash: (hash) => view((db) => db.tokens.find((t) => t.hash === hash) ?? null),

    touchToken: (id) =>
      mutate((db) => {
        const token = db.tokens.find((t) => t.id === id);
        if (token) token.last_used_at = new Date().toISOString();
      }),

    deleteToken: (id) =>
      mutate((db) => {
        const before = db.tokens.length;
        db.tokens = db.tokens.filter((t) => t.id !== id);
        return db.tokens.length < before;
      }),

    async saveUpload(name, _type, bytes) {
      await fs.mkdir(UPLOAD_DIR, { recursive: true });
      await fs.writeFile(path.join(UPLOAD_DIR, name), bytes);
      return `/uploads/${name}`;
    },

    getSkills: () => view((db) => db.skills ?? null),

    saveSkills: (groups) =>
      mutate((db) => {
        db.skills = groups;
      }),

    getDefaultPanorama: () => view((db) => db.panorama ?? null),

    saveDefaultPanorama: (id) =>
      mutate((db) => {
        db.panorama = id;
      }),

    recordVisit: (visit) =>
      mutate((db) => {
        db.visits ??= [];
        if (!db.visits.some((v) => v.id === visit.id)) db.visits.push(visit);
      }),

    updateVisit: (id, progress) =>
      mutate((db) => {
        const found = db.visits?.find((v) => v.id === id);
        if (found) Object.assign(found, progress, { updated_at: new Date().toISOString() });
      }),

    listVisits: (since, limit) =>
      view((db) =>
        (db.visits ?? [])
          .filter((v) => v.started_at >= since)
          .sort((a, b) => b.started_at.localeCompare(a.started_at))
          .slice(0, limit),
      ),
  };
}
