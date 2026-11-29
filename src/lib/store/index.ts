import type { Store } from '../types';
import { supabaseStore } from './supabase';

let real: Promise<Store> | undefined;

/** Supabase when its env vars are set, otherwise the local JSON file (for development only). */
function load(): Promise<Store> {
  real ??= (async () => {
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (url && key) return supabaseStore(url, key, process.env.SUPABASE_BUCKET || 'portfolio');
    // Loaded only when needed: the file store uses the disk, which Cloudflare's servers don't have.
    const { localStore } = await import('./local');
    return localStore();
  })();
  return real;
}

/** The data store. Every method is async, so each call waits for the right backend to load first. */
export function store(): Store {
  return new Proxy({} as Store, {
    get:
      (_target, name: keyof Store) =>
      async (...args: unknown[]) =>
        ((await load())[name] as (...a: unknown[]) => unknown)(...args),
  });
}
