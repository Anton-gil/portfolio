/** A small seeded random number generator, so drawings come out the same on every visit. */
export const rng = (seed: number) => () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);

/** A mirrored pixel pattern in the project's colour, used when a project has no image. Fits a 16x6 viewBox. */
export function banner(id: string, color: string) {
  let seed = 7;
  for (const ch of id) seed = (Math.imul(seed, 31) + ch.charCodeAt(0)) >>> 0;
  const r = rng(seed);
  let rects = '';
  for (let y = 0; y < 6; y++) {
    for (let x = 0; x < 8; x++) {
      if (r() > 0.46) continue;
      const o = (0.35 + r() * 0.65).toFixed(2);
      rects += `<rect x="${x}" y="${y}" width="1" height="1" fill="${color}" opacity="${o}"/><rect x="${15 - x}" y="${y}" width="1" height="1" fill="${color}" opacity="${o}"/>`;
    }
  }
  return rects;
}
