import { profile } from '../data/profile';
import { store } from './store';
import type { SkillGroup } from './types';

/** The skills set in the editor, or the starting list in profile.ts until some are saved. */
export async function loadSkills(): Promise<SkillGroup[]> {
  try {
    const saved = await store().getSkills();
    if (saved) return saved;
  } catch (err) {
    // For example, the settings table hasn't been created in Supabase yet.
    console.error('Could not load skills, using the starting list', err);
  }
  return profile.skills.map((g) => ({ ...g, items: [...g.items] }));
}
