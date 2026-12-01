// Turns the beacons sent by src/scripts/track.ts into page views for the editor's Visitors tab.
// Everything is checked here, since anyone can send to the endpoint.
import type { Visit, VisitProgress } from './types';

type Body = Record<string, unknown>;

const UUID = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const SECTION = /^[a-z][a-z0-9-]{0,30}$/;
const EVENT = /^[a-z][a-z-]{0,20}:[\w.-]{1,80}$/;

const text = (v: unknown, max: number) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null);

function list(v: unknown, pattern: RegExp, max: number): string[] {
  if (!Array.isArray(v)) return [];
  return [...new Set(v.filter((x): x is string => typeof x === 'string' && pattern.test(x)))].slice(0, max);
}

/** Link previews, crawlers and test tools. They rarely run script, but some do. */
export const isBot = (ua: string) =>
  !ua || /bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview|facebookexternalhit|embedly|curl|wget|python|node-fetch|axios|go-http/i.test(ua);

/** A rough reading of the browser's own description: enough to tell phones from laptops. */
export function describeAgent(ua: string): Pick<Visit, 'device' | 'browser' | 'os'> {
  const device = /iPad|Tablet|Android(?!.*Mobile)/i.test(ua) ? 'Tablet' : /Mobi|iPhone|Android/i.test(ua) ? 'Phone' : 'Desktop';
  const browser = /Edg\//.test(ua)
    ? 'Edge'
    : /OPR\/|Opera/.test(ua)
      ? 'Opera'
      : /SamsungBrowser/.test(ua)
        ? 'Samsung Internet'
        : /Firefox\/|FxiOS/.test(ua)
          ? 'Firefox'
          : /Chrome\/|CriOS/.test(ua)
            ? 'Chrome'
            : /Safari\//.test(ua)
              ? 'Safari'
              : 'Other';
  const os = /Windows/.test(ua)
    ? 'Windows'
    : /iPhone|iPad|iPod/.test(ua)
      ? 'iOS'
      : /Android/.test(ua)
        ? 'Android'
        : /CrOS/.test(ua)
          ? 'ChromeOS'
          : /Mac OS X/.test(ua)
            ? 'macOS'
            : /Linux/.test(ua)
              ? 'Linux'
              : 'Other';
  return { device, browser, os };
}

/** Where they came from, as a host name. Visits from this site itself count as direct. */
function referrerHost(value: unknown, ownHost: string): string | null {
  if (typeof value !== 'string' || !value) return null;
  try {
    const host = new URL(value).hostname.replace(/^www\./, '').slice(0, 100);
    return host && host !== ownHost.replace(/^www\./, '') ? host : null;
  } catch {
    return null;
  }
}

/** What Cloudflare knows about where the request came from. Missing when running locally. */
export interface Place {
  country?: string;
  region?: string;
  city?: string;
  asOrganization?: string;
}

export function parseVisitStart(body: Body, ua: string, place: Place, ownHost: string): Visit | null {
  if (typeof body.id !== 'string' || !UUID.test(body.id)) return null;
  if (typeof body.visitor !== 'string' || !UUID.test(body.visitor)) return null;
  const path = text(body.path, 200);
  if (!path?.startsWith('/')) return null;
  const now = new Date().toISOString();
  return {
    id: body.id,
    visitor: body.visitor,
    started_at: now,
    updated_at: now,
    path,
    referrer: referrerHost(body.referrer, ownHost),
    campaign: text(body.campaign, 60),
    country: text(place.country, 8),
    region: text(place.region, 80),
    city: text(place.city, 80),
    org: text(place.asOrganization, 120),
    ...describeAgent(ua),
    screen: typeof body.screen === 'string' && /^\d{2,5}x\d{2,5}$/.test(body.screen) ? body.screen : null,
    lang: text(body.lang, 20),
    seconds: 0,
    sections: [],
    events: [],
  };
}

export function parseVisitUpdate(body: Body): { id: string; progress: VisitProgress } | null {
  if (typeof body.id !== 'string' || !UUID.test(body.id)) return null;
  const seconds = Math.round(Number(body.seconds));
  return {
    id: body.id,
    progress: {
      // A tab left open for days isn't a day of reading; cap it at three hours.
      seconds: Number.isFinite(seconds) ? Math.max(0, Math.min(10800, seconds)) : 0,
      sections: list(body.sections, SECTION, 20),
      events: list(body.events, EVENT, 60),
    },
  };
}
