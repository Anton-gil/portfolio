// Anonymous visit counting for the editor's Visitors tab: which page, where the visitor came from,
// how long they stayed, which sections they reached and what they opened (anything with data-track).
// No cookies. A random id in localStorage tells a returning visitor from a new one.

export interface Tracker {
  /** A section of the home page came into view. */
  section(id: string): void;
  /** Something happened worth knowing, like "setting:bg-world". */
  event(name: string): void;
}

const quiet: Tracker = { section() {}, event() {} };

function send(body: Record<string, unknown>) {
  const blob = new Blob([JSON.stringify(body)], { type: 'application/json' });
  // sendBeacon survives the page closing; fall back to a keepalive fetch where it's refused.
  if (!navigator.sendBeacon?.('/api/visit', blob)) fetch('/api/visit', { method: 'POST', body: blob, keepalive: true }).catch(() => {});
}

export function startTracking(): Tracker {
  let visitor = '';
  try {
    // Set by the editor, so the site owner's own browsing never shows up.
    if (localStorage.getItem('ag-owner') === '1') return quiet;
    visitor = localStorage.getItem('vid') ?? '';
    if (!visitor) localStorage.setItem('vid', (visitor = crypto.randomUUID()));
  } catch {
    visitor = crypto.randomUUID();
  }
  if (navigator.webdriver) return quiet;

  const id = crypto.randomUUID();
  const sections = new Set<string>();
  const events = new Set<string>();
  let seconds = 0;
  let since = document.visibilityState === 'visible' ? performance.now() : 0;
  let dirty = false;

  send({
    type: 'start',
    id,
    visitor,
    path: location.pathname,
    referrer: document.referrer,
    campaign: new URLSearchParams(location.search).get('utm_source'),
    screen: `${Math.round(screen.width)}x${Math.round(screen.height)}`,
    lang: navigator.language,
  });

  // Only time with the page actually in front of them counts.
  function tally() {
    if (since) seconds += (performance.now() - since) / 1000;
    since = document.visibilityState === 'visible' ? performance.now() : 0;
  }

  function flush(force = false) {
    tally();
    if (!dirty && !force) return;
    dirty = false;
    send({ type: 'update', id, seconds: Math.round(seconds), sections: [...sections], events: [...events] });
  }

  document.addEventListener('visibilitychange', () => (document.visibilityState === 'hidden' ? flush(true) : tally()));
  addEventListener('pagehide', () => flush(true));
  // Phones often close a tab without any of the events above, so report now and then while it's open.
  setInterval(() => {
    if (document.visibilityState === 'visible') flush(true);
  }, 30_000);

  document.addEventListener(
    'click',
    (event) => {
      const el = (event.target as Element).closest<HTMLElement>('[data-track]');
      if (el?.dataset.track && !events.has(el.dataset.track)) {
        events.add(el.dataset.track);
        flush(true);
      }
    },
    { capture: true },
  );

  return {
    section(name) {
      if (sections.has(name)) return;
      sections.add(name);
      dirty = true;
    },
    event(name) {
      if (events.has(name)) return;
      events.add(name);
      dirty = true;
    },
  };
}
