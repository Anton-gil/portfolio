// Snow, pollen, dust, spores and embers. One canvas drawn at a third of the screen's
// resolution, so each particle is a chunky square and the whole thing stays cheap.

export type Weather = 'none' | 'snow' | 'pollen' | 'dust' | 'spores' | 'embers';

type Range = [number, number];

interface Kind {
  count: number;
  colors: string[];
  vx: Range;
  vy: Range;
  life: Range;
  from: 'top' | 'bottom' | 'any';
  twinkle?: boolean;
}

// Speeds are in canvas pixels per second.
const KINDS: Record<Exclude<Weather, 'none'>, Kind> = {
  snow: { count: 70, colors: ['#ffffff', '#e6f2fb', '#cfe6f7'], vx: [-6, 6], vy: [8, 22], life: [8, 16], from: 'top' },
  pollen: { count: 22, colors: ['#fff7c2', '#d8f0a0', '#ffffff'], vx: [3, 10], vy: [-3, 3], life: [5, 10], from: 'any' },
  dust: { count: 18, colors: ['#b8bcc4', '#8d929c'], vx: [-2, 2], vy: [-2, 3], life: [5, 9], from: 'any' },
  spores: { count: 42, colors: ['#5ff0c8', '#9ffbe0', '#2fd0a8'], vx: [-3, 3], vy: [-9, -2], life: [5, 10], from: 'any', twinkle: true },
  embers: { count: 60, colors: ['#ffb347', '#ff7a3d', '#ffd27a', '#ff4d2e'], vx: [-6, 6], vy: [-34, -12], life: [3, 7], from: 'bottom', twinkle: true },
};

interface Particle {
  kind: Exclude<Weather, 'none'>;
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  color: string;
}

const SCALE = 3;
const between = (range: Range) => range[0] + Math.random() * (range[1] - range[0]);

/** `onSlow` fires once if the first couple of seconds average under about 33 frames a second. */
export function initParticles(canvas: HTMLCanvasElement, onSlow: () => void) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return { set(_kind: Weather) {}, start() {}, stop() {} };
  const draw = ctx;

  const particles: Particle[] = [];
  let kind: Weather = 'none';
  let width = 0;
  let height = 0;
  let raf = 0;
  let last = 0;
  let frames = 0;
  let slowTime = 0;

  function resize() {
    width = canvas.width = Math.ceil(canvas.clientWidth / SCALE);
    height = canvas.height = Math.ceil(canvas.clientHeight / SCALE);
  }

  function spawn(p: Particle, anywhere: boolean) {
    if (kind === 'none') return;
    const k = KINDS[kind];
    p.kind = kind;
    p.x = Math.random() * width;
    p.y = anywhere || k.from === 'any' ? Math.random() * height : k.from === 'top' ? -2 : height + 2;
    p.vx = between(k.vx);
    p.vy = between(k.vy);
    p.life = between(k.life);
    p.age = 0;
    p.color = k.colors[(Math.random() * k.colors.length) | 0];
  }

  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    // Skip the first frames while the page settles, then time the next ninety.
    frames++;
    if (frames > 20 && frames <= 110) {
      slowTime += dt;
      if (frames === 110 && slowTime / 90 > 0.03) onSlow();
    }

    const want = kind === 'none' ? 0 : KINDS[kind].count;
    while (particles.length < want) {
      const p = {} as Particle;
      spawn(p, true);
      particles.push(p);
    }

    draw.clearRect(0, 0, width, height);
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      // Leftovers from the previous layer age fast, so they fade out in about a second.
      p.age += p.kind === kind ? dt : dt * 8;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const gone = p.age > p.life || p.y < -4 || p.y > height + 4 || p.x < -4 || p.x > width + 4;
      if (gone) {
        // Old weather drains away; the current kind takes over the slot.
        if (i >= want) {
          particles.splice(i, 1);
          continue;
        }
        spawn(p, false);
      }
      let alpha = Math.max(0, Math.min(1, p.age * 2, (p.life - p.age) * 2));
      if (KINDS[p.kind].twinkle) alpha *= 0.55 + 0.45 * Math.sin(p.age * 6 + p.x);
      draw.globalAlpha = alpha;
      draw.fillStyle = p.color;
      draw.fillRect(p.x | 0, p.y | 0, 1, 1);
    }
    draw.globalAlpha = 1;
  }

  function start() {
    if (raf) return;
    resize();
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }

  function stop() {
    cancelAnimationFrame(raf);
    raf = 0;
    draw.clearRect(0, 0, width, height);
  }

  addEventListener('resize', () => {
    if (raf) resize();
  });

  return {
    set(next: Weather) {
      kind = next;
    },
    start,
    stop,
  };
}
