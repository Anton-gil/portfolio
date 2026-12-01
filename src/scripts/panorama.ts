// The panorama background: six faces of a cube around the camera, the way Minecraft draws its title screen.
// It turns a full circle over the length of the page as you scroll and drifts slowly on its own.
// Loaded only when a visitor switches the background to Panorama.

export interface PanoramaView {
  /** Shows a panorama by id. Pass moving=false to hold it still (Motion off or reduced motion). */
  show(id: string, moving: boolean): void;
  hide(): void;
}

// panorama_0..5: front, right, back, left, top, bottom. Each face sits one radius (--p) from the camera.
const FACES = [
  'translateZ(calc(var(--p) * -1))',
  'rotateY(-90deg) translateZ(calc(var(--p) * -1))',
  'rotateY(180deg) translateZ(calc(var(--p) * -1))',
  'rotateY(90deg) translateZ(calc(var(--p) * -1))',
  'rotateX(-90deg) translateZ(calc(var(--p) * -1))',
  'rotateX(90deg) translateZ(calc(var(--p) * -1))',
];
const DRIFT = 1.2; // degrees per second when nobody is scrolling
// After a minute with no scrolling, pointer or keys, the drift stops so an idle tab stops drawing.
const IDLE_MS = 60_000;

/**
 * Phones and data-saver connections get the half-size faces (s0..s5, 512px), about a quarter of the download.
 * The same rule is in the boot script in index.astro, which starts loading the faces before this file arrives.
 */
export function smallFaces(): boolean {
  const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
  return Math.min(screen.width || innerWidth, screen.height || innerHeight) <= 600 || !!saveData;
}

export function initPanorama(host: HTMLElement): PanoramaView {
  const cube = document.createElement('div');
  cube.className = 'pano-cube';
  const faces = FACES.map((transform) => {
    const face = document.createElement('i');
    face.style.transform = transform;
    cube.append(face);
    return face;
  });
  host.append(cube);

  // A vertical field of view of about 85 degrees, like the game's.
  const fit = () => host.style.setProperty('--p', `${Math.round(innerHeight * 0.55)}px`);
  fit();
  addEventListener('resize', fit);

  let scene = '';
  let moving = true;
  let frame = 0;
  let last = 0;
  let drift = 0;
  let yaw = 0;
  let lastInput = performance.now();
  let sleeping = false;
  const prefix = smallFaces() ? 's' : '';

  // Any sign of life wakes the drift back up.
  const wake = () => {
    lastInput = performance.now();
    if (sleeping && scene) {
      sleeping = false;
      run();
    }
  };
  for (const type of ['scroll', 'wheel', 'pointermove', 'pointerdown', 'keydown', 'touchstart']) addEventListener(type, wake, { passive: true });

  /** Turns the cube toward where it should face. Returns true once it's there. */
  function aim(now: number): boolean {
    const dt = Math.min(0.1, (now - (last || now)) / 1000);
    last = now;
    const page = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    const through = Math.min(1, Math.max(0, scrollY / page));
    // Drift only while someone's around; once idle, the view eases to a stop and the loop can sleep.
    if (moving && now - lastInput < IDLE_MS) drift += dt * DRIFT;
    // Ease toward the target so a flick of the wheel swings the view instead of snapping it.
    const target = 20 + drift + through * 360;
    yaw = moving ? yaw + (target - yaw) * Math.min(1, dt * 5) : target;
    // Look a little up at the sky at the top of the page and a little down near the bottom.
    const pitch = 6 - through * 14;
    cube.style.transform = `translateZ(var(--p)) rotateX(${pitch.toFixed(2)}deg) rotateY(${(-yaw).toFixed(2)}deg)`;
    return Math.abs(target - yaw) < 0.05;
  }

  function loop(now: number) {
    const settled = aim(now);
    if (settled && now - lastInput > IDLE_MS) {
      sleeping = true;
      return;
    }
    frame = requestAnimationFrame(loop);
  }

  // Held still, it only needs redrawing when the page scrolls.
  const still = () => aim(performance.now());

  function run() {
    cancelAnimationFrame(frame);
    removeEventListener('scroll', still);
    last = 0;
    if (moving) frame = requestAnimationFrame(loop);
    else {
      addEventListener('scroll', still, { passive: true });
      still();
    }
  }

  return {
    async show(id, move) {
      moving = move;
      if (id === scene) return run();
      scene = id;
      host.classList.remove('loaded');
      const urls = faces.map((_, n) => `/panoramas/${id}/${prefix}${n}.webp`);
      // Wait for all six faces so the cube never shows a missing side. (Not decode(): in a background tab it
      // can wait until the tab is shown.)
      await Promise.all(
        urls.map(
          (url) =>
            new Promise<void>((done) => {
              const img = new Image();
              img.onload = img.onerror = () => done();
              img.src = url;
            }),
        ),
      );
      if (scene !== id) return; // switched again while these were loading
      faces.forEach((face, n) => (face.style.backgroundImage = `url(${urls[n]})`));
      host.classList.add('loaded');
      run();
    },
    hide() {
      cancelAnimationFrame(frame);
      removeEventListener('scroll', still);
      host.classList.remove('loaded');
      // Let the browser free the images while the world background is showing.
      for (const face of faces) face.style.backgroundImage = '';
      scene = '';
    },
  };
}
