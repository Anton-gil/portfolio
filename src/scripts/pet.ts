// The mascot's brain. It behaves like a desktop pet with gravity: it stands on the bottom edge
// of the screen, on cards and on terrain, rides them as the page scrolls, and parachutes down
// when what it's standing on leaves the screen. Animation frames only run while it moves,
// and it only ever changes `transform`, so it stays cheap on slow phones.
import { coo, jingle, pop, thud } from './sound';

type Mode = 'idle' | 'walk' | 'drag' | 'fall' | 'float' | 'jump' | 'sleep' | 'sit' | 'dance';

interface Jump {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  t: number;
  dur: number;
  arc: number;
  done: () => void;
}

/** Something to stand on. `top` is the screen y of its surface above `cx`, or null if `cx` isn't over it. */
interface Surface {
  el: HTMLElement;
  /** Terrain is solid all the way down; a card is only a ledge. */
  solid: boolean;
  top(cx: number): number | null;
}

export interface Pet {
  /** Carry a parcel to the spot under `target`, then call `done`. */
  deliver(target: HTMLElement, done: () => void): void;
  dropParcel(): void;
  /** Hold a lit torch, for the dark layers. */
  light(on: boolean): void;
  wake(): void;
  nap(): void;
  /** Hearts, a happy face and a coo. */
  pet(): void;
  dance(): void;
}

const SPEED = 150; // px per second
const GRAVITY = 2200;
const CHUTE_SPEED = 160;
const NAP_AFTER = 30_000;

export function initPet(): Pet {
  const found = document.getElementById('pet');
  if (!found) {
    return { deliver: (_target, done) => done(), dropParcel() {}, light() {}, wake() {}, nap() {}, pet() {}, dance() {} };
  }
  const pet = found;
  const root = document.documentElement;
  const layer = pet.parentElement!;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  // Checked live so the Motion setting applies without a reload.
  const calm = () => reduced.matches || root.dataset.motion === 'off';

  let x = 24;
  let y = 0; // height above the floor line
  let vy = 0;
  let facing = 1;
  let mode: Mode = 'idle';
  let perch: Surface | null = null;
  let target: number | null = null;
  let onArrive: (() => void) | null = null;
  let jump: Jump | null = null;
  let job: (() => void) | null = null; // an unfinished delivery
  let raf = 0;
  let last = 0;
  let lastActive = performance.now();
  let lastPointer = 0;

  // Sizes that only change on resize.
  let block = 48;
  let header = 64;
  let floor = innerHeight;
  function measure() {
    const style = getComputedStyle(root);
    block = parseFloat(style.getPropertyValue('--b')) || 48;
    header = document.querySelector('.top')?.getBoundingClientRect().bottom ?? 64;
    // Measured from the layer the pet lives in, not the window: phone browsers report a
    // window size that shifts as the address bar slides.
    floor = layer.getBoundingClientRect().bottom - (parseFloat(style.getPropertyValue('--ground')) || 0);
  }
  measure();

  const width = () => pet.offsetWidth || 48;
  const height = () => pet.offsetHeight || 64;
  const clampX = (value: number) => Math.max(4, Math.min(layer.clientWidth - width() - 4, value));
  const cx = () => x + width() / 2;
  const feet = () => floor - y;
  /** Whether a surface at screen y `t` is somewhere the pet can stand and still be seen. */
  const usable = (t: number) => t > header + height() * 0.7 && t < floor - 2;

  // ---------------------------------------------------------------- surfaces

  function surfaceFor(el: HTMLElement): Surface {
    // Terrain says how high each column is, in blocks, and how many blocks tall its outline is.
    if (el.dataset.hs) {
      const hs: number[] = JSON.parse(el.dataset.hs);
      const rows = Number(el.dataset.mh);
      const repeat = el.dataset.repeat !== 'no';
      const lift = Number(el.dataset.lift || 0); // the 3D top face sits a little above the outline
      return {
        el,
        solid: true,
        top(px) {
          const r = el.getBoundingClientRect();
          if (px < r.left || px > r.right) return null;
          let col = Math.floor((px - r.left) / block);
          if (repeat) col %= hs.length;
          else if (col >= hs.length) return null;
          return r.top + (rows - hs[col] - lift) * block;
        },
      };
    }
    // A card. Inside a sideways row, only the part the row shows counts.
    const clip = el.closest<HTMLElement>('.rail-track');
    return {
      el,
      solid: false,
      top(px) {
        const r = el.getBoundingClientRect();
        let left = r.left;
        let right = r.right;
        if (clip) {
          const c = clip.getBoundingClientRect();
          left = Math.max(left, c.left + 12);
          right = Math.min(right, c.right - 12);
        }
        return px >= left + 6 && px <= right - 6 ? r.top + 1 : null;
      },
    };
  }

  const surfaces = new Map<Element, Surface>();
  const visible = new Set<Surface>();
  const watcher = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const s = surfaces.get(entry.target);
      if (!s) continue;
      if (entry.isIntersecting) visible.add(s);
      else visible.delete(s);
    }
  });
  for (const el of document.querySelectorAll<HTMLElement>('[data-perch], [data-hs]')) {
    const s = surfaceFor(el);
    surfaces.set(el, s);
    watcher.observe(el);
  }

  /** The first surface the feet pass through while moving down from `from` to `to`. */
  function firstHit(px: number, from: number, to: number): Surface | null {
    let best: Surface | null = null;
    let bestTop = Infinity;
    for (const s of visible) {
      const t = s.top(px);
      if (t === null || t < from - 1 || t > to || !usable(t)) continue;
      if (t < bestTop) {
        best = s;
        bestTop = t;
      }
    }
    return best;
  }

  // Where each card was last time, so a card rising past the feet can pick the pet up.
  const lastTop = new Map<Surface, number>();

  // ---------------------------------------------------------------- movement

  function draw() {
    pet.style.transform = `translate3d(${Math.round(x)}px,${Math.round(-y)}px,0)`;
    pet.classList.toggle('flip', facing < 0);
  }

  function set(next: Mode) {
    mode = next;
    pet.dataset.mode = next;
  }

  // Restarts a one-shot CSS animation such as the wave or the landing squash.
  function bump(name: string, ms = 400) {
    pet.classList.remove(name);
    void pet.offsetWidth;
    pet.classList.add(name);
    setTimeout(() => pet.classList.remove(name), ms);
  }

  function go() {
    if (raf) return;
    last = performance.now();
    raf = requestAnimationFrame(tick);
  }

  function land(s: Surface | null, loud: boolean) {
    perch = s;
    lastTop.clear();
    const t = s?.top(cx());
    y = s && t != null ? Math.max(0, floor - t) : 0;
    set('idle');
    bump('land');
    draw();
    if (loud) thud();
    job?.();
  }

  function fall(chute: boolean) {
    perch = null;
    lastTop.clear();
    target = null;
    onArrive = null;
    vy = 0;
    if (calm()) return land(firstHit(cx(), feet(), floor), false);
    set(chute ? 'float' : 'fall');
    go();
  }

  function hop(x1: number, y1: number, done: () => void) {
    if (calm()) {
      x = x1;
      y = y1;
      draw();
      done();
      return;
    }
    const distance = Math.abs(x1 - x) + Math.abs(y1 - y);
    if (x1 !== x) facing = x1 > x ? 1 : -1;
    jump = { x0: x, y0: y, x1, y1, t: 0, dur: Math.min(0.75, 0.3 + distance / 1400), arc: 40 + distance * 0.12, done };
    set('jump');
    go();
  }

  /** Step onto a surface: climb with a hop if it's more than half a block up, otherwise just stand on it. */
  function stepOnto(s: Surface, t: number) {
    if (mode === 'walk' && feet() - t > block * 0.6 && !calm()) {
      const goal = target;
      const then = onArrive;
      target = null;
      onArrive = null;
      hop(x, floor - t, () => {
        land(s, false);
        if (goal !== null) walkTo(goal, then ?? undefined);
      });
      return;
    }
    perch = s;
    lastTop.clear();
    y = floor - t;
    draw();
  }

  /** Keeps the pet on whatever it's standing on as things move under it. */
  function evaluate() {
    if (mode !== 'idle' && mode !== 'walk' && mode !== 'sleep' && mode !== 'sit' && mode !== 'dance') return;
    const px = cx();

    if (perch) {
      const t = perch.top(px);
      if (t === null) return fall(false); // walked or was carried off the edge
      if (t >= floor - 1) {
        // The surface sank below the floor line: the floor takes over.
        perch = null;
        y = 0;
        return draw();
      }
      if (t < header + height() * 0.7) return fall(true); // carried up off the screen
      if (t - feet() > block * 0.45) return fall(false); // stepped off a ledge
      return stepOnto(perch, t);
    }

    // On the floor: terrain that has risen past the feet, or a card that just did, picks the pet up.
    const f = feet();
    let pick: Surface | null = null;
    let pickTop = -Infinity;
    for (const s of visible) {
      const t = s.top(px);
      if (!s.solid) {
        const was = lastTop.get(s);
        if (t === null) lastTop.delete(s);
        else lastTop.set(s, t);
        if (was === undefined || t === null || !(was > f + 0.5 && t <= f + 0.5)) continue;
      } else if (t === null || t > f + 0.5) {
        continue;
      }
      if (!usable(t)) continue;
      if (t > pickTop) {
        pick = s;
        pickTop = t;
      }
    }
    if (pick) stepOnto(pick, pickTop);
  }

  function tick(now: number) {
    const dt = Math.min(0.034, Math.max(0, (now - last) / 1000));
    last = now;
    raf = 0;
    let moving = false;

    if (mode === 'walk' && target !== null) {
      const gap = target - x;
      const step = SPEED * dt;
      if (Math.abs(gap) <= step) {
        x = target;
        target = null;
        set('idle');
        evaluate();
        const then = onArrive;
        onArrive = null;
        then?.();
      } else {
        facing = gap > 0 ? 1 : -1;
        x += facing * step;
        moving = true;
        evaluate();
      }
    } else if (mode === 'fall' || mode === 'float') {
      const before = feet();
      if (mode === 'float') vy = Math.max(-CHUTE_SPEED, vy - GRAVITY * 0.25 * dt);
      else vy -= GRAVITY * dt;
      y += vy * dt;
      const hit = firstHit(cx(), before, feet());
      if (hit) land(hit, mode === 'fall');
      else if (y <= 0) land(null, mode === 'fall');
      else moving = true;
    } else if (mode === 'jump' && jump) {
      jump.t += dt;
      const p = Math.min(1, jump.t / jump.dur);
      x = jump.x0 + (jump.x1 - jump.x0) * p;
      y = jump.y0 + (jump.y1 - jump.y0) * p + jump.arc * 4 * p * (1 - p);
      if (p >= 1) {
        const done = jump.done;
        jump = null;
        done();
      } else {
        moving = true;
      }
    }

    draw();
    if (moving && !raf) raf = requestAnimationFrame(tick);
  }

  function walkTo(to: number, then?: () => void) {
    if (mode === 'drag' || mode === 'fall' || mode === 'jump' || mode === 'float') return;
    const goal = clampX(to);
    if (calm()) {
      x = goal;
      set('idle');
      draw();
      evaluate();
      then?.();
      return;
    }
    target = goal;
    onArrive = then ?? null;
    set('walk');
    go();
  }

  /** Keeps a walk on the card the pet is standing on, so following the mouse doesn't tip it off. */
  function withinPerch(goal: number): number {
    if (!perch || perch.solid) return goal;
    const r = perch.el.getBoundingClientRect();
    return Math.max(r.left + 8, Math.min(r.right - width() - 8, goal));
  }

  function wake() {
    lastActive = performance.now();
    if (mode !== 'sleep') return;
    set('idle');
    bump('land');
  }

  function nap() {
    if (mode === 'idle') set('sleep');
  }

  // ---------------------------------------------------------------- petting and tricks

  /** Floats a heart or a music note up from his head. With motion off it only fades. */
  function spawn(kind: 'pet-heart' | 'pet-note', delay = 0) {
    const el = document.createElement('i');
    el.className = calm() ? `${kind} still` : kind;
    if (kind === 'pet-note') el.textContent = Math.random() < 0.5 ? '♪' : '♫';
    el.style.setProperty('--dx', `${Math.round((Math.random() - 0.5) * 36)}px`);
    if (delay) el.style.animationDelay = `${delay}ms`;
    pet.append(el);
    setTimeout(() => el.remove(), 1400 + delay);
  }

  // Petting: hearts, a happy ^ eye and a coo. Rate-limited so stroking him doesn't flood the page.
  let lastPet = 0;
  let happyTimer = 0;
  function petIt(hearts = 2) {
    const now = performance.now();
    if (now - lastPet < 260) return;
    lastPet = now;
    wake();
    pet.classList.add('happy');
    clearTimeout(happyTimer);
    happyTimer = window.setTimeout(() => pet.classList.remove('happy'), 1400);
    for (let i = 0; i < (calm() ? 1 : hearts); i++) spawn('pet-heart', i * 120);
    coo();
  }

  /** A tap or click: he gets petted, waves and does a little hop. */
  function poke() {
    if (mode === 'sit') set('idle');
    petIt(3);
    bump('wave', 900);
    if (mode === 'idle') {
      const s = perch;
      hop(x, y, () => land(s, false));
    }
  }

  // Stroke him with the mouse, back and forth across him, to pet him without clicking.
  let rubDir = 0;
  let rubX = 0;
  let rubTurns: number[] = [];
  pet.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse' || grab) return;
    const dx = event.clientX - rubX;
    rubX = event.clientX;
    if (Math.abs(dx) < 2) return;
    const dir = Math.sign(dx);
    if (dir === rubDir) return;
    rubDir = dir;
    const now = performance.now();
    rubTurns = rubTurns.filter((t) => now - t < 900);
    rubTurns.push(now);
    if (rubTurns.length >= 3) petIt(1);
  });
  pet.addEventListener('pointerleave', () => {
    rubTurns = [];
    rubDir = 0;
  });

  /** Stops whatever he's doing and stands him still, if he's free for a trick. */
  function ready(): boolean {
    if (job || mode === 'drag' || mode === 'fall' || mode === 'float' || mode === 'jump') return false;
    target = null;
    onArrive = null;
    stopDance();
    if (mode !== 'idle') set('idle');
    lastActive = performance.now();
    return true;
  }

  // Sitting lasts until he's tapped, told to stand or something moves him.
  function sit() {
    if (!ready()) return;
    set('sit');
    draw();
  }

  let danceTimer = 0;
  let noteTimer = 0;
  function stopDance() {
    clearTimeout(danceTimer);
    clearInterval(noteTimer);
    if (mode === 'dance') set('idle');
  }
  function dance() {
    if (!ready()) return;
    set('dance');
    jingle();
    spawn('pet-note');
    noteTimer = window.setInterval(() => spawn('pet-note'), 450);
    danceTimer = window.setTimeout(stopDance, 3600);
  }

  function wave() {
    wake();
    bump('wave', 900);
    pop();
  }

  function sleep() {
    if (ready()) nap();
  }

  // Right-click him, or hold him for half a second on a phone, for a menu of tricks.
  const menu = document.createElement('div');
  menu.className = 'pet-menu';
  menu.setAttribute('role', 'menu');
  menu.setAttribute('aria-label', 'Maxie');
  menu.hidden = true;
  document.body.append(menu);

  function openMenu(px: number, py: number) {
    const items: [string, string, () => void][] = [
      ['♥', 'Pet', () => petIt(3)],
      mode === 'sit' ? ['▲', 'Stand up', () => ready() && bump('land')] : ['▼', 'Sit', sit],
      ['♪', 'Dance', dance],
      ['o/', 'Wave', wave],
      mode === 'sleep' ? ['☼', 'Wake up', wake] : ['z', 'Sleep', sleep],
    ];
    const title = document.createElement('p');
    title.className = 'pet-menu-title';
    title.textContent = 'Maxie';
    menu.replaceChildren(
      title,
      ...items.map(([icon, label, run]) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.setAttribute('role', 'menuitem');
        const mark = document.createElement('span');
        mark.setAttribute('aria-hidden', 'true');
        mark.textContent = icon;
        button.append(mark, label);
        button.addEventListener('click', () => {
          closeMenu();
          run();
        });
        return button;
      }),
    );
    menu.hidden = false;
    const w = menu.offsetWidth;
    const h = menu.offsetHeight;
    menu.style.left = `${Math.max(8, Math.min(innerWidth - w - 8, px + 12))}px`;
    menu.style.top = `${Math.max(8, Math.min(innerHeight - h - 8, py - h - 12))}px`;
  }

  function closeMenu() {
    menu.hidden = true;
  }

  pet.addEventListener('contextmenu', (event) => {
    event.preventDefault();
    openMenu(event.clientX, event.clientY);
  });
  document.addEventListener('pointerdown', (event) => !menu.hidden && !menu.contains(event.target as Node) && closeMenu(), true);
  document.addEventListener('keydown', (event) => event.key === 'Escape' && closeMenu());
  addEventListener('scroll', () => !menu.hidden && closeMenu(), { passive: true, capture: true });
  addEventListener('resize', closeMenu);

  // ---------------------------------------------------------------- behaviour

  // Wandering and falling asleep. On a card it mostly stays on the card, but now and then walks off.
  function wander() {
    setTimeout(
      () => {
        const now = performance.now();
        if (!calm() && !document.hidden && !job && mode === 'idle') {
          if (now - lastActive > NAP_AFTER) set('sleep');
          else if (now - lastPointer > 4000) {
            const goal = Math.random() * layer.clientWidth;
            walkTo(Math.random() < 0.8 ? withinPerch(goal) : goal);
          }
        }
        wander();
      },
      7000 + Math.random() * 7000,
    );
  }

  // Scrolling the page or a row moves what the pet stands on. Capturing catches row scrolls too.
  let scrollQueued = false;
  addEventListener(
    'scroll',
    () => {
      lastActive = performance.now();
      if (scrollQueued) return;
      scrollQueued = true;
      requestAnimationFrame(() => {
        scrollQueued = false;
        evaluate();
      });
    },
    { passive: true, capture: true },
  );

  // Follow the mouse along whatever it's standing on.
  addEventListener(
    'pointermove',
    (event) => {
      if (event.pointerType !== 'mouse') return;
      const now = performance.now();
      const gap = event.clientX - cx();
      if (mode === 'sleep') {
        if (Math.abs(gap) < 70 && Math.abs(event.clientY - (feet() - height() / 2)) < 110) wake();
        return;
      }
      lastActive = now;
      if (now - lastPointer < 120) return;
      lastPointer = now;
      if (calm() || job || (mode !== 'idle' && mode !== 'walk')) return;
      if (Math.abs(gap) > 110) walkTo(withinPerch(event.clientX - width() / 2 - Math.sign(gap) * 56));
    },
    { passive: true },
  );

  // Rest the mouse on a card and the pet jumps up onto it.
  let hoverEl: Element | null = null;
  let hoverTimer = 0;
  document.addEventListener('pointerover', (event) => {
    if (event.pointerType !== 'mouse') return;
    const el = (event.target as Element).closest('[data-perch]');
    if (el === hoverEl) return;
    hoverEl = el;
    clearTimeout(hoverTimer);
    const s = el && surfaces.get(el);
    if (!s || s === perch) return;
    const px = event.clientX;
    hoverTimer = window.setTimeout(() => visit(s, px), 700);
  });

  function visit(s: Surface, px: number) {
    if (calm() || job || (mode !== 'idle' && mode !== 'walk') || !visible.has(s)) return;
    const r = s.el.getBoundingClientRect();
    const tx = clampX(Math.max(r.left + 8, Math.min(r.right - width() - 8, px - width() / 2)));
    const t = s.top(tx + width() / 2);
    if (t === null || !usable(t)) return;
    target = null;
    onArrive = null;
    perch = null;
    pop();
    hop(tx, floor - t, () => land(s, false));
  }

  // Pick it up and drop it, onto a card or the ground.
  let grab: { id: number; sx: number; sy: number; ox: number; oy: number; moved: boolean; held: boolean } | null = null;
  let holdTimer = 0;

  pet.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return; // a right-click opens the menu instead
    event.preventDefault();
    pet.setPointerCapture(event.pointerId);
    const box = pet.getBoundingClientRect();
    grab = {
      id: event.pointerId,
      sx: event.clientX,
      sy: event.clientY,
      ox: event.clientX - box.left,
      oy: box.bottom - event.clientY,
      moved: false,
      held: false,
    };
    lastActive = performance.now();
    // Held still for half a second: open the tricks menu (how phones get it, with no right-click).
    clearTimeout(holdTimer);
    holdTimer = window.setTimeout(() => {
      if (!grab || grab.moved) return;
      grab.held = true;
      openMenu(grab.sx, grab.sy);
    }, 520);
  });

  pet.addEventListener('pointermove', (event) => {
    if (!grab || event.pointerId !== grab.id || grab.held) return;
    if (!grab.moved) {
      if (Math.hypot(event.clientX - grab.sx, event.clientY - grab.sy) < 6) return;
      clearTimeout(holdTimer);
      grab.moved = true;
      stopDance();
      target = null;
      onArrive = null;
      jump = null;
      perch = null;
      set('drag');
    }
    x = clampX(event.clientX - grab.ox);
    y = Math.max(0, floor - event.clientY - grab.oy);
    draw();
  });

  const release = (event: PointerEvent) => {
    if (!grab || event.pointerId !== grab.id) return;
    clearTimeout(holdTimer);
    const { moved, held } = grab;
    grab = null;
    lastActive = performance.now();
    if (held) return;
    if (!moved) return poke();
    set('idle');
    fall(false);
  };
  pet.addEventListener('pointerup', release);
  pet.addEventListener('pointercancel', release);

  addEventListener('resize', () => {
    measure();
    x = clampX(x);
    draw();
    evaluate();
  });

  function deliver(spot: HTMLElement, done: () => void) {
    pet.classList.add('carry');
    job = () => {
      if (mode === 'sleep') set('idle');
      const box = spot.getBoundingClientRect();
      walkTo(box.left + box.width / 2 - width() / 2, () => {
        job = null;
        pet.classList.remove('carry');
        bump('land');
        done();
      });
    };
    job();
  }

  function dropParcel() {
    job = null;
    pet.classList.remove('carry');
  }

  draw();
  wander();
  requestAnimationFrame(evaluate);
  return {
    deliver,
    dropParcel,
    light: (on) => pet.classList.toggle('torch', on),
    wake,
    nap,
    pet: () => petIt(3),
    dance,
  };
}
