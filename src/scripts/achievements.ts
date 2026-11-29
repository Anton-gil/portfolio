// Milestones: the first time a visitor reaches each depth, a small toast slides in with a chime.
// What they've found is remembered in this browser, so each one only shows once.
import { chime } from './sound';

const MILESTONES: Record<string, { title: string; text: string }> = {
  about: { title: 'First steps', text: 'Came down off the peak' },
  projects: { title: 'Workshop found', text: 'Things Anton has built' },
  journey: { title: 'Into the stone', text: 'Where he has worked' },
  research: { title: 'Cave explorer', text: 'Papers hidden under the rock' },
  posts: { title: 'The deep', text: 'Fresh from LinkedIn' },
  contact: { title: 'All the way down', text: 'You reached the bottom. Say hi!' },
};
const TOTAL = Object.keys(MILESTONES).length;
const KEY = 'milestones';
const SHOW_MS = 3800;

function load(): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(KEY) || '[]'));
  } catch {
    return new Set();
  }
}

function save(found: Set<string>) {
  try {
    localStorage.setItem(KEY, JSON.stringify([...found]));
  } catch {
    // they'll just see it again next time
  }
}

export function initAchievements() {
  const found = load();
  const queue: HTMLElement[] = [];
  let showing = false;

  const shelf = document.createElement('div');
  shelf.className = 'toasts';
  shelf.setAttribute('role', 'status');
  shelf.setAttribute('aria-live', 'polite');
  document.body.append(shelf);

  function next() {
    const toast = queue.shift();
    if (!toast) {
      showing = false;
      return;
    }
    showing = true;
    shelf.append(toast);
    chime();
    // Double rAF so the starting position is painted before it slides in.
    requestAnimationFrame(() => requestAnimationFrame(() => toast.classList.add('in')));
    setTimeout(() => {
      toast.classList.remove('in');
      toast.classList.add('out');
      setTimeout(() => {
        toast.remove();
        next();
      }, 380);
    }, SHOW_MS);
  }

  /** Call when a depth comes into view. Does nothing for depths without a milestone or already found. */
  function reach(section: HTMLElement) {
    const milestone = MILESTONES[section.id];
    if (!milestone || found.has(section.id)) return;
    found.add(section.id);
    save(found);

    const toast = document.createElement('div');
    toast.className = 'toast';
    const colour = getComputedStyle(section).getPropertyValue('--acc').trim();
    if (colour) toast.style.setProperty('--acc', colour);
    const icon = document.createElement('i');
    icon.className = 'toast-ico';
    icon.setAttribute('aria-hidden', 'true');
    const body = document.createElement('div');
    const kicker = document.createElement('p');
    kicker.className = 'toast-k';
    kicker.textContent = found.size === TOTAL ? `Every depth found · ${TOTAL} of ${TOTAL}` : `Milestone · ${found.size} of ${TOTAL}`;
    const title = document.createElement('p');
    title.className = 'toast-t';
    title.textContent = milestone.title;
    const text = document.createElement('p');
    text.className = 'toast-s';
    text.textContent = milestone.text;
    body.append(kicker, title, text);
    toast.append(icon, body);

    queue.push(toast);
    if (!showing) next();
  }

  return { reach };
}
