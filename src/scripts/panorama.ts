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

  function aim(now: number) {
    const dt = Math.min(0.1, (now - (last || now)) / 1000);
    last = now;
    const page = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    const through = Math.min(1, Math.max(0, scrollY / page));
    if (moving) drift += dt * DRIFT;
    // Ease toward the target so a flick of the wheel swings the view instead of snapping it.
    const target = 20 + drift + through * 360;
    yaw = moving ? yaw + (target - yaw) * Math.min(1, dt * 5) : target;
    // Look a little up at the sky at the top of the page and a little down near the bottom.
    const pitch = 6 - through * 14;
    cube.style.transform = `translateZ(var(--p)) rotateX(${pitch.toFixed(2)}deg) rotateY(${(-yaw).toFixed(2)}deg)`;
  }

  function loop(now: number) {
    aim(now);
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
      const urls = faces.map((_, n) => `/panoramas/${id}/${n}.webp`);
      // Wait for all six faces so the cube never shows a missing side.
      await Promise.all(
        urls.map((url) => {
          const img = new Image();
          img.src = url;
          return img.decode().catch(() => undefined);
        }),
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
