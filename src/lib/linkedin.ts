// Reads a public LinkedIn post. LinkedIn puts each post's text, date, photos and counts in a
// schema.org block for search engines, so no login or API key is needed.
import { createHash } from 'node:crypto';
import { profile } from '../data/profile';
import { IMAGE_EXT, sniffImage } from './images';
import { store } from './store';
import type { PostInput, SharedPost } from './types';
import { Invalid } from './validate';

const BROWSER = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
// Cloudflare allows 50 outgoing requests per visit; each photo costs a download and an upload.
const MAX_PHOTOS = 16;

type Json = Record<string, unknown>;
const obj = (v: unknown): Json | null => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Json) : null);
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : v == null ? [] : [v]);
const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');

const isLinkedIn = (host: string) => host === 'lnkd.in' || host === 'linkedin.com' || host.endsWith('.linkedin.com');
const profilePath = (href: string) => new URL(href).pathname.replace(/\/+$/, '').toLowerCase();

/** Fetches a LinkedIn page, following redirects by hand so a short link can never lead the server off LinkedIn. */
async function fetchLinkedIn(link: string): Promise<string> {
  let url: URL;
  try {
    url = new URL(link.trim());
  } catch {
    throw new Invalid(`"${link}" isn't a link`);
  }
  for (let hop = 0; hop < 5; hop++) {
    if (url.protocol !== 'https:' || !isLinkedIn(url.hostname)) throw new Invalid('Use a link to a LinkedIn post');
    const res = await fetch(url, { headers: { 'User-Agent': BROWSER, 'Accept-Language': 'en' }, redirect: 'manual' });
    const next = res.status >= 300 && res.status < 400 ? res.headers.get('location') : null;
    if (next) {
      url = new URL(next, url);
      continue;
    }
    if (res.status === 999 || res.status === 429) throw new Invalid('LinkedIn is refusing requests right now. Try again in a few minutes.');
    if (!res.ok) throw new Invalid(`LinkedIn answered ${res.status} for that link`);
    return res.text();
  }
  throw new Invalid('That link redirects too many times');
}

function findPosting(html: string): Json | null {
  for (const [, raw] of html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)) {
    let data: unknown;
    try {
      data = JSON.parse(raw);
    } catch {
      continue;
    }
    for (const item of list(obj(data)?.['@graph'] ?? data)) {
      if (obj(item)?.['@type'] === 'SocialMediaPosting') return item as Json;
    }
  }
  return null;
}

function counter(post: Json, kind: string): number {
  for (const stat of list(post.interactionStatistic)) {
    const s = obj(stat);
    if (s && str(s.interactionType).endsWith(kind)) return Math.max(0, Math.floor(Number(s.userInteractionCount) || 0));
  }
  return 0;
}

export interface LinkedInPost extends Omit<PostInput, 'images'> {
  /** Photo addresses on LinkedIn's servers. */
  photos: string[];
  author: string;
  authorUrl: string;
}

export async function readLinkedInPost(link: string): Promise<LinkedInPost> {
  const post = findPosting(await fetchLinkedIn(link));
  if (!post) throw new Invalid('No public post at that link. Check the post is set to Anyone, not Connections only.');

  const id = str(post['@id']) || str(post.url);
  let url: URL;
  try {
    url = new URL(id);
  } catch {
    throw new Invalid("LinkedIn didn't say where the post lives");
  }
  url.search = '';
  url.hash = '';

  const posted = new Date(str(post.datePublished));
  if (Number.isNaN(posted.getTime())) throw new Invalid("LinkedIn didn't give the post's date");

  const sources = [
    ...list(post.image).map((img) => str(obj(img)?.url) || str(img)),
    ...list(post.video).map((video) => str(obj(video)?.thumbnailUrl)),
  ];
  const photos = [...new Set(sources.filter((src) => src && new URL(src).hostname === 'media.licdn.com'))];

  const sharedContent = obj(post.sharedContent);
  const sharedAuthor = str(obj(sharedContent?.author)?.name);
  const shared: SharedPost | null = sharedAuthor ? { author: sharedAuthor, text: str(sharedContent?.headline).slice(0, 3000) } : null;

  const author = obj(post.author);
  return {
    url: url.href,
    text: (str(post.articleBody) || str(post.headline)).slice(0, 3000),
    photos,
    likes: counter(post, 'LikeAction'),
    comments: counter(post, 'CommentAction'),
    shared,
    posted_at: posted.toISOString(),
    author: str(author?.name),
    authorUrl: str(author?.url),
  };
}

/** Copies a photo into the site's own storage. LinkedIn's photo links can stop working, so the site keeps its own. */
async function keepPhoto(src: string): Promise<string> {
  const res = await fetch(src, { headers: { 'User-Agent': BROWSER } });
  if (!res.ok) throw new Error(`Photo download failed (${res.status})`);
  const bytes = new Uint8Array(await res.arrayBuffer());
  if (bytes.length > MAX_PHOTO_BYTES) throw new Error('Photo is too large');
  const type = sniffImage(bytes);
  if (!type) throw new Error('Photo is not a PNG, JPEG, WebP or AVIF image');
  // Named after the source, so importing the same post again reuses the same files.
  const name = `li-${createHash('sha256').update(new URL(src).pathname).digest('hex').slice(0, 24)}.${IMAGE_EXT[type]}`;
  return store().saveUpload(name, type, bytes);
}

/** Reads a post from LinkedIn and stores its photos. Only the site owner's own posts are accepted. */
export async function importLinkedInPost(link: string): Promise<PostInput> {
  const { photos, author, authorUrl, ...post } = await readLinkedInPost(link);
  if (profile.links.linkedin && authorUrl && profilePath(authorUrl) !== profilePath(profile.links.linkedin)) {
    throw new Invalid(`That post is by ${author || 'someone else'}, not ${profile.name}`);
  }
  const images = await Promise.all(photos.slice(0, MAX_PHOTOS).map(keepPhoto));
  return { ...post, images };
}
