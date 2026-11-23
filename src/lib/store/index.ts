import type { Store } from '../types';
import { localStore } from './local';
import { supabaseStore } from './supabase';

let cached: Store | undefined;

/** Supabase when its env vars are set, otherwise the local JSON file. */
export function store(): Store {
  if (cached) return cached;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  cached = url && key ? supabaseStore(url, key, process.env.SUPABASE_BUCKET || 'portfolio') : localStore();
  return cached;
}
