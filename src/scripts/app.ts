// Everything interactive on the public page: the descent, the depth meter, the sideways
// rows, settings, project details and the command menu.
import { initAchievements } from './achievements';
import { initParticles, type Weather } from './particles';
import { initPet } from './pet';
import { click, pop, setSound, tick } from './sound';
import { buildTextures } from './textures';
import { startTracking } from './track';
import type { PanoramaView } from './panorama';
import type { World } from './world';

interface ProjectData {
  id: string;
  slug: string;
  title: string;
  tagline: string;
  description: string;
  tags: string[];
  year: number | null;
  link: string | null;
  repo: string | null;
  image: string | null;
}

interface PanoramaData {
  id: string;
  name: string;
  author: string;
  license: string;
  licenseUrl: string;
  source: string;
}

interface PageData {
  projects: ProjectData[];
  latestPost: string | null;
  panorama: string;
  panoramas: PanoramaData[];
  email: string;
  github: string;
  linkedin: string;
  cv: string;
}

const root = document.documentElement;
const $ = <T extends HTMLElement>(sel: string) => document.querySelector<T>(sel)!;
const $$ = <T extends HTMLElement>(sel: string, from: ParentNode = document) => [...from.querySelectorAll<T>(sel)];
const make = <K extends keyof HTMLElementTagNameMap>(tag: K, text = '', className = '') => {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
};

const data: PageData = JSON.parse($('#data').textContent || '{}');

// localStorage throws in some private modes, and nothing here depends on it.
const saved = {
  get(key: string): string | null {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set(key: string, value: string) {
    try {
      localStorage.setItem(key, value);
    } catch {
      // carry on without it
    }
  },
};

const tracker = startTracking();

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const calm = () => reducedMotion.matches || root.dataset.motion === 'off';

const pet = initPet();

// ---------------------------------------------------------------- settings

/** What "Auto" graphics means on this device. Only clearly weak devices start on Fast. */
function autoGfx(): 'high' | 'low' {
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  const weak =
    (nav.deviceMemory ?? 8) <= 2 || (nav.hardwareConcurrency ?? 8) <= 2 || !!nav.connection?.saveData || reducedMotion.matches;
  return weak ? 'low' : 'high';
}

function phaseNow(): string {
  const now = new Date();
  const hour = (now.getUTCHours() + 5.5 + now.getUTCMinutes() / 60) % 24;
  return hour < 5 ? 'night' : hour < 7 ? 'dawn' : hour < 17.5 ? 'day' : hour < 19 ? 'dusk' : 'night';
}

/** The device can't keep up: step down to Fast, unless the visitor chose Fancy themselves. */
function stepDown() {
  if ((saved.get('gfx') ?? 'auto') !== 'auto') return;
  root.dataset.gfx = 'low';
  syncEffects();
}

const particles = initParticles($<HTMLCanvasElement>('#fx'), stepDown);

// The world background: its block textures and its 3D code are only loaded once it's actually shown,
// so visitors on the panorama never pay for them.
let texturesBuilt = false;
let worldView: Promise<World> | null = null;

function syncWorld(fancy: boolean, panorama: boolean) {
  if (panorama) {
    worldView?.then((w) => w.stop());
    return;
  }
  if (!texturesBuilt) {
    texturesBuilt = true;
    buildTextures();
  }
  if (!fancy) {
    worldView?.then((w) => w.stop());
    return;
  }
  worldView ??= import('./world').then((m) => m.initWorld($<HTMLCanvasElement>('#world'), $('#world-strip'), stepDown));
  worldView.then((w) => {
    // The setting may have changed while the code was loading.
    const still = root.dataset.gfx === 'high' && root.dataset.bg !== 'panorama';
    if (!still || !w.start(root.dataset.world === 'live' ? 'live' : 'baked')) w.stop();
  });
}

// Fancy paints the 3D world once and scrolls it; Ultra draws it live every frame.
// If neither can run here, the painted scenery stays. The panorama background replaces both.
function syncEffects() {
  const fancy = root.dataset.gfx === 'high';
  const panorama = root.dataset.bg === 'panorama';
  if (fancy && !calm() && !document.hidden) particles.start();
  else particles.stop();
  syncWorld(fancy, panorama);
  syncPanorama();
}

// ---------------------------------------------------------------- panorama background

const panoramaById = (id: string | null) => data.panoramas.find((p) => p.id === id);
let panoramaScene = panoramaById(data.panorama) ? data.panorama : data.panoramas[0]?.id ?? '';
let panoramaView: Promise<PanoramaView> | null = null;

function syncPanorama() {
  const on = root.dataset.bg === 'panorama';
  creditPanorama(on);
  if (!on) {
    panoramaView?.then((view) => view.hide());
    return;
  }
  // The panorama code and its images load only once someone turns it on.
  panoramaView ??= import('./panorama').then((m) => m.initPanorama($('#pano')));
  panoramaView.then((view) => view.show(panoramaScene, !calm()));
}

/** Each panorama's licence asks for credit, shown in Settings and at the foot of the page. */
function creditPanorama(on: boolean) {
  const p = panoramaById(panoramaScene);
  for (const node of $$('[data-pano-credit]')) {
    if (!on || !p) {
      node.replaceChildren();
      continue;
    }
    const by = make('a', p.author);
    by.href = p.source;
    by.target = '_blank';
    by.rel = 'noopener noreferrer';
    const license = make('a', p.license);
    license.href = p.licenseUrl;
    license.target = '_blank';
    license.rel = 'noopener noreferrer';
    node.replaceChildren(
      `Panorama "${p.name}" by `,
      by,
      ', ',
      license,
      '. Not an official Minecraft website. Not approved by or associated with Mojang or Microsoft.',
    );
  }
}

const settings: Record<string, (value: string) => void> = {
  gfx: (value) => {
    root.dataset.gfx = value === 'auto' ? autoGfx() : value === 'ultra' ? 'high' : value;
    root.dataset.world = value === 'ultra' ? 'live' : 'baked';
  },
  motion: (value) => (root.dataset.motion = value),
  sky: (value) => (root.dataset.phase = value === 'auto' ? phaseNow() : value),
  pet: (value) => (root.dataset.pet = value),
  sound: (value) => setSound(value === 'on'),
  bg: (value) => (root.dataset.bg = value === 'panorama' ? 'panorama' : 'world'),
  pano: (value) => {
    if (panoramaById(value)) panoramaScene = value;
  },
};
// The panorama is the normal background. Until a visitor picks one, they get the editor's default.
const defaults: Record<string, string> = { gfx: 'auto', motion: 'on', sky: 'dusk', pet: 'on', sound: 'on', bg: 'panorama', pano: panoramaScene };

function applySetting(name: string, value: string, remember = true) {
  if (!settings[name]) return;
  if (remember) {
    saved.set(name, value);
    tracker.event(`setting:${name}-${value}`);
  }
  settings[name](value);
  syncEffects();
  for (const input of $$<HTMLInputElement>(`#settings input[name="${name}"]`)) input.checked = input.value === value;
}

for (const name of Object.keys(settings)) applySetting(name, saved.get(name) ?? defaults[name], false);
$('#settings').addEventListener('change', (event) => {
  const input = event.target as HTMLInputElement;
  applySetting(input.name, input.value);
});
setInterval(() => {
  if ((saved.get('sky') ?? 'auto') === 'auto') root.dataset.phase = phaseNow();
}, 5 * 60 * 1000);
document.addEventListener('visibilitychange', syncEffects);

// ---------------------------------------------------------------- the descent

const achievements = initAchievements();
const sections = $$('[data-sec]');
const nodes = $$('.meter a');
const pin = $('#pin');
const darkness = $('#dark');
const postsNode = nodes.find((n) => n.dataset.go === 'posts');

let tops: number[] = [];
let pageEnd = 1;
let current = -1;
let queued = false;

function measure() {
  tops = sections.map((s) => s.getBoundingClientRect().top + scrollY);
  pageEnd = root.scrollHeight;
  update();
}

function update() {
  queued = false;
  // The section under the middle of the screen is the one you are "in".
  const probe = scrollY + root.clientHeight / 2;
  let index = 0;
  for (let i = 0; i < tops.length; i++) if (probe >= tops[i]) index = i;

  const start = tops[index];
  const end = tops[index + 1] ?? pageEnd;
  const through = Math.max(0, Math.min(1, (probe - start) / (end - start)));

  // The meter's nodes are evenly spaced, so the fill tracks sections, not raw pixels.
  const last = sections.length - 1;
  pin.style.transform = `scaleY(${Math.min(last, index + through) / last})`;
  if (index !== current) enter(index);
}

function enter(index: number) {
  current = index;
  const section = sections[index];
  for (const node of nodes) node.setAttribute('aria-current', String(node.dataset.go === section.id));
  root.dataset.biome = section.id;
  tracker.section(section.id);
  const dark = Number(section.dataset.dark);
  darkness.style.opacity = String(dark);
  pet.light(dark >= 0.3);
  particles.set((section.dataset.weather as Weather) ?? 'none');
  if (section.id === 'posts') seePosts();
  // Behind the loading screen nobody would see it, so the boot code catches up once it lifts.
  if (root.classList.contains('ready')) achievements.reach(section);
}

function queueUpdate() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(update);
}

addEventListener('scroll', queueUpdate, { passive: true });
addEventListener('resize', measure);
new ResizeObserver(measure).observe(document.body);

function goTo(id: string) {
  const section = document.getElementById(id);
  if (!section) return;
  section.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'start' });
  history.replaceState(null, '', `#${id}`);
}

// In the dark layers the mouse is a torch: it cuts a soft hole in the darkness.
let torchQueued = false;
addEventListener(
  'pointermove',
  (event) => {
    if (event.pointerType !== 'mouse' || torchQueued || root.dataset.gfx !== 'high' || darkness.style.opacity === '0') return;
    torchQueued = true;
    requestAnimationFrame(() => {
      torchQueued = false;
      darkness.style.setProperty('--mx', `${event.clientX}px`);
      darkness.style.setProperty('--my', `${event.clientY}px`);
    });
  },
  { passive: true },
);

// Things fade up the first time they scroll into view.
const reveal = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('in');
      reveal.unobserve(entry.target);
    }
  },
  { threshold: 0.12, rootMargin: '0px 0px -6% 0px' },
);
for (const node of $$('[data-reveal]')) reveal.observe(node);

// ---------------------------------------------------------------- sideways rows

// When the page was last wheel-scrolled outside any row. A scroll that started on the page and drifts
// over a row keeps scrolling the page instead of being caught by the row.
let pageWheelAt = -1e9;
addEventListener(
  'wheel',
  (event) => {
    if (!(event.target as Element).closest?.('.rail-track')) pageWheelAt = event.timeStamp;
  },
  { passive: true },
);

for (const rail of $$('[data-rail]')) {
  const track = $$('.rail-track', rail)[0];
  const fill = $$('.rail-bar i', rail)[0];
  const cart = $$('.cart', rail)[0];
  const count = $$('.rail-count', rail)[0];
  // The "See all" card at the end of a row isn't counted.
  const cards = $$(':scope > :not([data-end])', track);
  let railQueued = false;

  const sync = () => {
    railQueued = false;
    const room = track.scrollWidth - track.clientWidth;
    const progress = room > 0 ? track.scrollLeft / room : 0;
    const shown = room > 0 ? track.clientWidth / track.scrollWidth : 1;
    if (fill) fill.style.transform = `translate3d(${progress * (1 - shown) * 100}%,0,0) scaleX(${shown})`;
    if (count && cards.length > 1) {
      // The first card still mostly on screen, or the last one once the row is at its end.
      const left = track.getBoundingClientRect().left;
      let at = cards.findIndex((card) => card.getBoundingClientRect().right > left + card.offsetWidth * 0.5);
      if (at < 0 || progress > 0.995) at = cards.length - 1;
      count.textContent = `${at + 1} / ${cards.length}`;
    }
    if (cart) {
      const lane = cart.parentElement!;
      cart.style.transform = `translate3d(${progress * (lane.clientWidth - cart.offsetWidth)}px,0,0)`;
    }
  };
  const queueSync = () => {
    if (railQueued) return;
    railQueued = true;
    requestAnimationFrame(sync);
  };
  track.addEventListener('scroll', queueSync, { passive: true });
  new ResizeObserver(sync).observe(track);
  sync();

  const step = (direction: number) => {
    const card = track.firstElementChild as HTMLElement | null;
    const by = card ? card.offsetWidth + 18 : track.clientWidth * 0.8;
    track.scrollBy({ left: direction * by, behavior: calm() ? 'auto' : 'smooth' });
  };
  $$('[data-prev]', rail)[0]?.addEventListener('click', () => step(-1));
  $$('[data-next]', rail)[0]?.addEventListener('click', () => step(1));

  // A mouse wheel over a short row scrolls it sideways until it reaches an end, then the page carries on down.
  // A tall row (like the posts) would trap people, so there only the first gesture slides it; after that,
  // only scrolling over the middle band of the cards slides it, and anywhere else scrolls the page.
  const hint = $$('.rail-hint', rail)[0];
  let gestures = 0;
  let lastWheel = -1e9;
  let sideways = true;
  let hinted = false;
  const tall = () => track.getBoundingClientRect().height > innerHeight * 0.55;
  const inBand = (y: number) => {
    const r = track.getBoundingClientRect();
    const top = Math.max(r.top, 0);
    const bottom = Math.min(r.bottom, innerHeight);
    return Math.abs(y - (top + bottom) / 2) <= Math.max(80, (bottom - top) * 0.2);
  };
  const showHint = () => {
    if (hinted || !hint) return;
    hinted = true;
    hint.hidden = false;
    setTimeout(() => (hint.hidden = true), 7000);
  };
  track.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'mouse') track.classList.toggle('slide-zone', gestures > 0 && tall() && inBand(event.clientY));
  });
  track.addEventListener('pointerleave', () => track.classList.remove('slide-zone'));

  let wheelGoal = -1;
  let wheelRaf = 0;
  let wheelFrames = 0;
  const glide = () => {
    const gap = wheelGoal - track.scrollLeft;
    if (Math.abs(gap) < 1 || calm() || ++wheelFrames > 90) {
      track.scrollLeft = wheelGoal;
      wheelRaf = 0;
      wheelGoal = -1;
      track.classList.remove('wheeling');
      return;
    }
    track.scrollLeft += gap * 0.2;
    wheelRaf = requestAnimationFrame(glide);
  };
  track.addEventListener(
    'wheel',
    (event) => {
      // Pinch zoom and sideways trackpad swipes are left to the browser.
      if (event.ctrlKey || Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;
      const room = track.scrollWidth - track.clientWidth;
      if (room <= 0) return;
      // Decide once per gesture (a pause of a third of a second starts a new one), so a swipe never changes direction halfway.
      if (event.timeStamp - lastWheel > 350) {
        if (event.timeStamp - pageWheelAt < 350) sideways = false;
        else {
          gestures++;
          sideways = !tall() || gestures === 1 || inBand(event.clientY);
          if (tall() && gestures === 1) showHint();
        }
      }
      lastWheel = event.timeStamp;
      if (!sideways) return;
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? track.clientWidth : 1;
      const delta = event.deltaY * unit;
      const from = wheelGoal < 0 ? track.scrollLeft : wheelGoal;
      if ((delta < 0 && from <= 0) || (delta > 0 && from >= room - 1)) return;
      event.preventDefault();
      wheelGoal = Math.max(0, Math.min(room, from + delta));
      wheelFrames = 0;
      track.classList.add('wheeling');
      if (!wheelRaf) wheelRaf = requestAnimationFrame(glide);
    },
    { passive: false },
  );

  // Mouse users can grab the row and drag it.
  let drag: { x: number; left: number; moved: boolean } | null = null;
  track.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'mouse' && event.button === 0) drag = { x: event.clientX, left: track.scrollLeft, moved: false };
  });
  addEventListener('pointermove', (event) => {
    if (!drag) return;
    const dx = event.clientX - drag.x;
    if (!drag.moved && Math.abs(dx) < 6) return;
    drag.moved = true;
    track.classList.add('dragging');
    track.scrollLeft = drag.left - dx;
  });
  addEventListener('pointerup', () => {
    if (!drag) return;
    const moved = drag.moved;
    drag = null;
    track.classList.remove('dragging');
    // Swallow the click that ends a drag so it doesn't open a card.
    if (moved) track.addEventListener('click', (event) => (event.preventDefault(), event.stopPropagation()), { capture: true, once: true });
  });
}

// Cards tilt toward the mouse.
let tilted: HTMLElement | null = null;
document.addEventListener(
  'pointermove',
  (event) => {
    const card = event.pointerType === 'mouse' ? (event.target as Element).closest<HTMLElement>('.slab') : null;
    if (tilted && tilted !== card) {
      tilted.style.removeProperty('--ta');
      tilted = null;
    }
    if (!card || root.dataset.gfx !== 'high' || calm()) return;
    tilted = card;
    const r = card.getBoundingClientRect();
    const px = (event.clientX - r.left) / r.width - 0.5;
    const py = (event.clientY - r.top) / r.height - 0.5;
    card.style.setProperty('--tx', (-py).toFixed(3));
    card.style.setProperty('--ty', px.toFixed(3));
    card.style.setProperty('--ta', `${(Math.hypot(px, py) * 14).toFixed(2)}deg`);
  },
  { passive: true },
);

// ---------------------------------------------------------------- inventory

// The hotbar stays closed. Hovering a slot peeks into it; a click or tap keeps it open until clicked again.
const inv = document.querySelector<HTMLElement>('.inv');
const drawer = inv?.querySelector<HTMLElement>('.inv-drawer');
const hotbar = $$<HTMLButtonElement>('.hb');
const panels = $$<HTMLElement>('.inv-panel');
let pinned = -1;
let peek = -1;

function showInv(): void {
  const open = peek >= 0 ? peek : pinned;
  hotbar.forEach((b, i) => b.setAttribute('aria-expanded', String(i === open)));
  if (open >= 0) panels.forEach((p, i) => (p.hidden = i !== open));
  if (drawer) {
    drawer.classList.toggle('open', open >= 0);
    drawer.inert = open < 0;
  }
}

const canHover = matchMedia('(hover: hover) and (pointer: fine)');
hotbar.forEach((button, i) => {
  button.addEventListener('click', () => {
    pinned = pinned === i ? -1 : i;
    peek = -1;
    showInv();
  });
  button.addEventListener('pointerenter', (event) => {
    if (event.pointerType !== 'mouse' || !canHover.matches) return;
    peek = i;
    showInv();
  });
});
inv?.addEventListener('pointerleave', (event) => {
  if (event.pointerType !== 'mouse' || peek < 0) return;
  peek = -1;
  showInv();
});
inv?.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || (pinned < 0 && peek < 0)) return;
  pinned = peek = -1;
  showInv();
});

// ---------------------------------------------------------------- sound effects

const SFX = '.btn, .slab, .hb, .meter a, .seg span, #palette li button';
let sfxOver: Element | null = null;
document.addEventListener('pointerover', (event) => {
  if (event.pointerType !== 'mouse') return;
  const el = (event.target as Element).closest(SFX);
  if (el === sfxOver) return;
  sfxOver = el;
  if (el) tick();
});
document.addEventListener('pointerdown', (event) => {
  if ((event.target as Element).closest(SFX)) click();
});

// ---------------------------------------------------------------- hero typing

const typed = document.getElementById('typed');
if (typed && !calm()) {
  const phrases: string[] = JSON.parse(typed.dataset.phrases || '[]');
  let phrase = 0;
  let shown = phrases[0]?.length ?? 0;
  let erasing = true;
  const tick = () => {
    if (calm() || phrases.length < 2) return;
    const full = phrases[phrase];
    shown += erasing ? -1 : 1;
    typed.textContent = full.slice(0, shown);
    let wait = erasing ? 28 : 55;
    if (!erasing && shown === full.length) {
      erasing = true;
      wait = 1900;
    } else if (erasing && shown === 0) {
      erasing = false;
      phrase = (phrase + 1) % phrases.length;
      wait = 320;
    }
    setTimeout(tick, wait);
  };
  setTimeout(tick, 2600);
}

// ---------------------------------------------------------------- dialogs

const palette = $<HTMLDialogElement>('#palette');
const settingsDialog = $<HTMLDialogElement>('#settings');
const viewer = $<HTMLDialogElement>('#viewer');
const dialogs = [palette, settingsDialog, viewer];

function openOnly(dialog: HTMLDialogElement) {
  for (const other of dialogs) if (other !== dialog && other.open) other.close();
  if (dialog.open) return;
  dialog.showModal();
  pop();
}

async function copyEmail(button?: HTMLElement) {
  try {
    await navigator.clipboard.writeText(data.email);
    if (!button) return;
    // Only the label changes, so the icon stays.
    const label = button.querySelector('span') ?? button;
    const text = label.textContent;
    label.textContent = 'Copied to clipboard';
    button.classList.add('copied');
    setTimeout(() => {
      label.textContent = text;
      button.classList.remove('copied');
    }, 1600);
  } catch {
    location.href = `mailto:${data.email}`;
  }
}

document.addEventListener('click', (event) => {
  const target = event.target as Element;
  const go = target.closest<HTMLElement>('[data-go]');
  if (go) {
    event.preventDefault();
    goTo(go.dataset.go!);
    return;
  }
  // The email button copies the address instead of opening a mail app.
  const copy = target.closest<HTMLElement>('[data-copy]');
  if (copy) {
    event.preventDefault();
    return void copyEmail(copy);
  }
  if (target.closest('[data-close]')) target.closest('dialog')?.close();
});

// Clicking the dimmed area around a dialog closes it.
for (const dialog of dialogs) {
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
}

$('#open-settings').addEventListener('click', () => openOnly(settingsDialog));

// ---------------------------------------------------------------- posts

const viewerImg = $<HTMLImageElement>('#viewer-img');
let photos: string[] = [];
let photoAt = 0;

function showPhoto(index: number) {
  photoAt = (index + photos.length) % photos.length;
  viewerImg.src = photos[photoAt];
  $('#viewer-count').textContent = photos.length > 1 ? `${photoAt + 1} / ${photos.length}` : '';
  viewer.classList.toggle('single', photos.length < 2);
}

document.addEventListener('click', (event) => {
  const target = event.target as Element;
  const photo = target.closest<HTMLElement>('[data-photo]');
  const post = target.closest<HTMLElement>('.li-post');
  if (photo && post) {
    // Every photo in the post, including the ones folded behind "+3".
    photos = $$<HTMLImageElement>('.li-photo img', post).map((img) => img.src);
    $<HTMLAnchorElement>('#viewer-link').href = post.querySelector<HTMLAnchorElement>('.li-open')!.href;
    showPhoto(Number(photo.dataset.photo));
    openOnly(viewer);
    tracker.event('post:photos');
    return;
  }
  const step = target.closest<HTMLElement>('[data-step]');
  if (step && viewer.open) return void showPhoto(photoAt + Number(step.dataset.step));
  const unfold = target.closest<HTMLElement>('.li-unfold');
  if (unfold && post) {
    const open = post.classList.toggle('unfolded');
    unfold.textContent = open ? 'see less' : '…see more';
    unfold.setAttribute('aria-expanded', String(open));
  }
});

viewer.addEventListener('keydown', (event) => {
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    showPhoto(photoAt + (event.key === 'ArrowLeft' ? -1 : 1));
  }
});

// ---------------------------------------------------------------- command menu

interface Command {
  label: string;
  hint: string;
  run: () => void;
}

const open = (url: string) => window.open(url, '_blank', 'noopener');

const commands: Command[] = [
  ...sections.map((s) => ({ label: `Go to ${s.dataset.title?.toLowerCase()}`, hint: 'Section', run: () => goTo(s.id) })),
  ...data.projects.map((p) => ({ label: p.title, hint: 'Project', run: () => (location.href = `/projects/${p.slug}`) })),
  { label: 'Copy email', hint: 'Contact', run: () => void copyEmail() },
  { label: 'Open GitHub', hint: 'Contact', run: () => open(data.github) },
  { label: 'Open LinkedIn', hint: 'Contact', run: () => open(data.linkedin) },
  { label: 'Open settings', hint: 'Settings', run: () => openOnly(settingsDialog) },
  { label: 'Graphics: fancy', hint: 'Settings', run: () => applySetting('gfx', 'high') },
  { label: 'Graphics: ultra (live 3D)', hint: 'Settings', run: () => applySetting('gfx', 'ultra') },
  { label: 'Graphics: fast', hint: 'Settings', run: () => applySetting('gfx', 'low') },
  { label: 'Graphics: auto', hint: 'Settings', run: () => applySetting('gfx', 'auto') },
  { label: 'Background: panorama', hint: 'Settings', run: () => applySetting('bg', 'panorama') },
  { label: 'Background: world', hint: 'Settings', run: () => applySetting('bg', 'world') },
  { label: 'Sky: follow Chennai time', hint: 'Sky', run: () => applySetting('sky', 'auto') },
  { label: 'View CV', hint: 'Contact', run: () => open(data.cv) },
  { label: 'Sky: dawn', hint: 'Sky', run: () => applySetting('sky', 'dawn') },
  { label: 'Sky: day', hint: 'Sky', run: () => applySetting('sky', 'day') },
  { label: 'Sky: dusk', hint: 'Sky', run: () => applySetting('sky', 'dusk') },
  { label: 'Sky: night', hint: 'Sky', run: () => applySetting('sky', 'night') },
  { label: 'Pet Maxie', hint: 'Mascot', run: () => pet.pet() },
  { label: 'Make Maxie dance', hint: 'Mascot', run: () => pet.dance() },
  { label: 'Wake Maxie', hint: 'Mascot', run: () => pet.wake() },
  { label: 'Send Maxie to sleep', hint: 'Mascot', run: () => pet.nap() },
];

const paletteInput = $<HTMLInputElement>('#palette-input');
const paletteList = $('#palette-list');
let matches: Command[] = [];
let active = 0;

function renderPalette() {
  const query = paletteInput.value.trim().toLowerCase();
  matches = commands.filter((c) => `${c.label} ${c.hint}`.toLowerCase().includes(query)).slice(0, 12);
  active = Math.min(active, Math.max(0, matches.length - 1));
  if (!matches.length) {
    paletteList.replaceChildren(make('li', 'No command matches that.', 'none'));
    return;
  }
  paletteList.replaceChildren(
    ...matches.map((command, i) => {
      const button = make('button', command.label);
      button.type = 'button';
      button.setAttribute('aria-selected', String(i === active));
      button.append(make('span', command.hint));
      button.addEventListener('click', () => runCommand(i));
      const item = make('li');
      item.append(button);
      return item;
    }),
  );
  paletteList.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
}

function runCommand(index: number) {
  const command = matches[index];
  if (!command) return;
  palette.close();
  command.run();
}

function openPalette() {
  if (palette.open) return;
  paletteInput.value = '';
  active = 0;
  renderPalette();
  openOnly(palette);
}

$('#open-palette').addEventListener('click', openPalette);
paletteInput.addEventListener('input', () => {
  active = 0;
  renderPalette();
});
paletteInput.addEventListener('keydown', (event) => {
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault();
    const step = event.key === 'ArrowDown' ? 1 : -1;
    active = (active + step + matches.length) % Math.max(1, matches.length);
    renderPalette();
    tick();
  } else if (event.key === 'Enter') {
    event.preventDefault();
    runCommand(active);
  }
});

// Keyboard: "/" or Ctrl+K opens the menu, 1 to 7 jump between layers.
document.addEventListener('keydown', (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    openPalette();
    return;
  }
  const typing = (event.target as Element).closest('input, textarea, select, [contenteditable]');
  if (typing || event.ctrlKey || event.metaKey || event.altKey || document.querySelector('dialog[open]')) return;
  if (event.key === '/') {
    event.preventDefault();
    openPalette();
  } else if (/^[1-9]$/.test(event.key) && sections[Number(event.key) - 1]) {
    goTo(sections[Number(event.key) - 1].id);
  }
});

// ---------------------------------------------------------------- new posts

function seePosts() {
  if (data.latestPost) saved.set('seenPost', data.latestPost);
  postsNode?.classList.remove('has-new');
  postsNode?.querySelector('.sr-only')?.remove();
  pet.dropParcel();
}

// A post this browser hasn't seen: the mascot carries a parcel over to the depth meter
// and leaves a badge on the layer where posts live.
if (postsNode && data.latestPost && saved.get('seenPost') !== data.latestPost) {
  setTimeout(() => {
    if (saved.get('seenPost') === data.latestPost) return;
    pet.deliver(postsNode, () => {
      if (saved.get('seenPost') === data.latestPost) return;
      postsNode.classList.add('has-new');
      postsNode.append(make('span', ', new post', 'sr-only'));
    });
  }, 2600);
}

// ---------------------------------------------------------------- boot

// The loading screen lifts once the textures exist and the heading font has arrived
// (or after a short wait, so a slow font never holds the page hostage).
const fontsReady = document.fonts?.ready ?? Promise.resolve();
Promise.race([fontsReady, new Promise((resolve) => setTimeout(resolve, 1500))]).then(() => {
  measure();
  root.classList.add('ready');
  syncEffects();
  if (current >= 0) achievements.reach(sections[current]);
  setTimeout(offerTip, 3500);
});

// ---------------------------------------------------------------- first-visit tip

// Points first-time visitors at Settings, so the panorama doesn't look like the only look the site has.
// Shown once, and only while they're still near the top; it never comes back once it's been seen.
function offerTip() {
  const tip = $('#tip');
  const button = $('#open-settings');
  // Anyone who has already picked a background has found Settings on their own.
  if (saved.get('tip') || saved.get('bg') || saved.get('pano')) return;
  if (scrollY > innerHeight * 0.5 || document.querySelector('dialog[open]')) return;

  const box = button.getBoundingClientRect();
  tip.style.setProperty('--arrow', `${Math.round(innerWidth - (box.left + box.width / 2))}px`);
  tip.hidden = false;
  button.classList.add('beckon');
  saved.set('tip', 'seen');

  const close = () => {
    tip.hidden = true;
    button.classList.remove('beckon');
    removeEventListener('scroll', onScroll);
    clearTimeout(timer);
  };
  const onScroll = () => {
    if (scrollY > innerHeight * 0.5) close();
  };
  const timer = setTimeout(close, 20000);
  addEventListener('scroll', onScroll, { passive: true });
  button.addEventListener('click', close, { once: true });
  tip.addEventListener('click', (event) => {
    const choice = (event.target as Element).closest<HTMLElement>('[data-tip]')?.dataset.tip;
    if (!choice) return;
    close();
    if (choice !== 'open') return;
    tracker.event('tip:open');
    openOnly(settingsDialog);
    settingsDialog.querySelector('input[name="bg"]')?.closest('fieldset')?.scrollIntoView({ block: 'start' });
  });
}
