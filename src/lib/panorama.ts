import { DEFAULT_PANORAMA, isPanorama } from '../data/panoramas';
import { store } from './store';

/** The editor's chosen default panorama, or the built-in one if none is saved or it no longer exists. */
export async function loadDefaultPanorama(): Promise<string> {
  try {
    const saved = await store().getDefaultPanorama();
    return isPanorama(saved) ? saved : DEFAULT_PANORAMA;
  } catch (err) {
    console.error('Could not load the default panorama', err);
    return DEFAULT_PANORAMA;
  }
}
