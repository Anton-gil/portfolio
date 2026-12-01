// Terrain outlines, made into CSS masks so every edge is built from whole blocks.
import { rng } from './banner';

export const svgUrl = (w: number, h: number, d: string) =>
  `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${w} ${h}' preserveAspectRatio='none' shape-rendering='crispEdges'%3E%3Cpath d='${d}'/%3E%3C/svg%3E")`;

/** A strip of ground `cols` blocks wide whose surface wanders between 1 and `max` blocks high. It repeats seamlessly. */
export function terrain(seed: number, max: number, cols = 24) {
  const r = rng(seed);
  const hs: number[] = [];
  let h = 1 + Math.floor(r() * max);
  for (let i = 0; i < cols; i++) {
    const roll = r();
    if (roll < 0.28) h--;
    else if (roll > 0.72) h++;
    h = Math.max(1, Math.min(max, h));
    hs.push(h);
  }
  hs[cols - 1] = hs[0];
  const edge = `M0 ${max}` + hs.map((height, i) => `V${max - height}H${i + 1}`).join('') + `V${max}Z`;
  const cap = hs.map((height, i) => `M${i} ${max - height}h1v1h-1z`).join('');
  return { hs, max, style: `--m:${svgUrl(cols, max, edge)};--c:${svgUrl(cols, max, cap)};--mh:${max}` };
}
