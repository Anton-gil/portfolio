// Paints every block texture on a tiny canvas at load, so the site ships no image files.
// Each one is published as a CSS variable (--tx-stone and so on) that the stylesheet tiles.

type Pixel = (x: number, y: number) => string;

const rand = (seed: number) => () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);

/** Lightens (amount > 0) or darkens (amount < 0) a #rrggbb colour. */
function shade(hex: string, amount: number): string {
  const n = parseInt(hex.slice(1), 16);
  const mix = (c: number) => Math.round(amount > 0 ? c + (255 - c) * amount : c * (1 + amount));
  const r = mix(n >> 16);
  const g = mix((n >> 8) & 255);
  const b = mix(n & 255);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

/** Gives a block a lit top-left edge and a shadowed bottom-right edge, so each one reads as a cube. */
function bevel(pixel: Pixel, size = 16, light = 0.14, dark = -0.24): Pixel {
  return (x, y) => {
    const base = pixel(x, y);
    if (y === 0 || x === 0) return shade(base, light);
    if (y === size - 1 || x === size - 1) return shade(base, dark);
    return base;
  };
}

function paint(size: number, pixel: Pixel): string {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return 'none';
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      ctx.fillStyle = pixel(x, y);
      ctx.fillRect(x, y, 1, 1);
    }
  }
  return `url(${canvas.toDataURL()})`;
}

/** Speckled material. Each pixel picks from the palette, or copies a neighbour so colours form clumps. */
function grain(seed: number, palette: string[], clump = 0.35, vertical = false, size = 16): Pixel {
  const r = rand(seed);
  const grid: string[] = [];
  for (let i = 0; i < size * size; i++) {
    const neighbour = vertical ? grid[i - size] : i % size ? grid[i - 1] : undefined;
    grid.push(neighbour && r() < clump ? neighbour : palette[(r() * palette.length) | 0]);
  }
  return (x, y) => grid[y * size + x];
}

/** A base material with a few small clusters of another colour set into it. */
function ore(seed: number, base: Pixel, colors: string[]): Pixel {
  const r = rand(seed);
  const spots = new Map<number, string>();
  for (let k = 0; k < 5; k++) {
    const cx = 2 + ((r() * 12) | 0);
    const cy = 2 + ((r() * 12) | 0);
    for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [-1, 0], [1, 1]]) {
      if (r() < 0.75) spots.set((cy + dy) * 16 + cx + dx, colors[(r() * colors.length) | 0]);
    }
  }
  return (x, y) => spots.get(y * 16 + x) ?? base(x, y);
}

/** Smooth blobs that wrap at the edges, for liquids. */
function flow(palette: string[], size: number): Pixel {
  const step = (Math.PI * 2) / size;
  return (x, y) => {
    const v = Math.sin(x * step * 2 + Math.sin(y * step) * 2) + Math.sin(y * step * 3 + Math.sin(x * step * 2) * 1.5);
    return palette[Math.max(0, Math.min(palette.length - 1, Math.round(((v + 2) / 4) * (palette.length - 1))))];
  };
}

/** Grey static for the film grain overlay. */
function noise(seed: number, size: number): Pixel {
  const r = rand(seed);
  const grid = Array.from({ length: size * size }, () => {
    const v = (96 + r() * 64) | 0;
    return `rgb(${v},${v},${v})`;
  });
  return (x, y) => grid[y * size + x];
}

export function buildTextures(): void {
  // Cool, slightly blue stone with real contrast, rather than flat grey.
  const stone = grain(1, ['#7c8089', '#6e727b', '#8a8e97', '#5f636c', '#868a92', '#73777f'], 0.45);
  const dirt = grain(2, ['#8b5a36', '#7a4c2c', '#9c6a41', '#6a3f24', '#94633c'], 0.3);
  const green = grain(3, ['#4fb02f', '#62c43b', '#3f9a26', '#78d64a', '#58b834', '#8be05a'], 0.3);
  const deep = grain(4, ['#2b2f3d', '#252836', '#343849', '#1c1f2b', '#2f3445'], 0.6);
  const hell = grain(5, ['#7a1f24', '#8f282c', '#62161b', '#a2343a', '#53121a'], 0.35);

  // Grass sits on dirt with a ragged lower edge.
  const fringe = rand(6);
  const depth = Array.from({ length: 16 }, () => 3 + ((fringe() * 3) | 0));
  const turf: Pixel = (x, y) => (y < depth[x] ? green(x, y) : dirt(x, y));

  const tiles: Record<string, string> = {
    stone: paint(16, bevel(stone)),
    dirt: paint(16, bevel(dirt, 16, 0.08, -0.18)),
    grass: paint(16, bevel(turf, 16, 0.18, -0.18)),
    deep: paint(16, bevel(deep, 16, 0.1, -0.3)),
    hell: paint(16, bevel(hell, 16, 0.12, -0.28)),
    snow: paint(16, bevel(grain(7, ['#f6fafd', '#e4eef6', '#ffffff', '#d6e4f0', '#eef5fa'], 0.4), 16, 0.3, -0.1)),
    basalt: paint(16, bevel(grain(8, ['#2c2b33', '#232229', '#36353e', '#1a1920', '#302f38'], 0.6, true), 16, 0.12, -0.3)),
    wood: paint(16, bevel(grain(9, ['#704a29', '#5c3b1f', '#835834', '#4d3017'], 0.7, true), 16, 0.1, -0.25)),
    leaf: paint(16, bevel(grain(10, ['#2f8a22', '#257519', '#3ca42b', '#1d6013', '#4cb637', '#2a7d1e'], 0.25), 16, 0.16, -0.26)),
    pine: paint(16, bevel(grain(11, ['#1f5d37', '#184c2c', '#287043', '#123d22', '#2f7b4b'], 0.25), 16, 0.14, -0.26)),
    lava: paint(32, flow(['#d94300', '#ff6200', '#ff8a12', '#ffab1f', '#ffd54a', '#fff0a0'], 32)),
    water: paint(16, flow(['#1f6fd1', '#2d84e6', '#4aa2f3', '#86c8ff'], 16)),
    'ore-diamond': paint(16, bevel(ore(12, stone, ['#4ff0ff', '#c2fbff', '#1fb6d8']))),
    'ore-gold': paint(16, bevel(ore(13, stone, ['#ffcf2e', '#fff0a0', '#e09a12']))),
    'ore-ruby': paint(16, bevel(ore(14, stone, ['#ff3d55', '#ff9aa8', '#c41530']))),
    'ore-emerald': paint(16, bevel(ore(15, stone, ['#2ef07a', '#a8ffc8', '#12a84e']))),
    'ore-glow': paint(16, bevel(ore(16, deep, ['#3ff0c4', '#c2fff0', '#12b890']), 16, 0.1, -0.3)),
    'ore-ember': paint(16, bevel(ore(17, hell, ['#ffcf2e', '#fff0a0', '#ff8a12']), 16, 0.12, -0.28)),
    noise: paint(64, noise(18, 64)),
  };

  const style = document.documentElement.style;
  for (const [name, url] of Object.entries(tiles)) style.setProperty(`--tx-${name}`, url);
}
