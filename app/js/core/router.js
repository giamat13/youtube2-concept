/**
 * Hash router.
 *
 * A screen module exports:
 *   title(params)            -> string, for document.title
 *   render(params)           -> Promise<Raw|string>   markup for the screen slot
 *   mount?(root, params)     -> void|Promise<void>    after markup is in the DOM
 *   actions?                 -> Record<string, fn>    data-act handlers, scoped
 *   unmount?()               -> void                  tear down timers/subscriptions
 *
 * Screens never manage their own subscriptions past unmount: whatever `mount`
 * registers, `unmount` must dispose.
 */

import { mount as mountHtml, setScreenActions } from './dom.js';
import { errorState, skeletonCards } from './ui.js';

/** @type {{pattern: RegExp, keys: string[], load: () => Promise<any>}[]} */
const routes = [];
let current = null;
let slot = null;
let token = 0;

/** `/watch/:id` -> regex + key list */
function compile(path) {
  const keys = [];
  const pattern = new RegExp(
    '^' +
      path
        .replace(/\/:([A-Za-z0-9_]+)\?/g, (_, k) => {
          keys.push(k);
          return '(?:/([^/]+))?';
        })
        .replace(/\/:([A-Za-z0-9_]+)/g, (_, k) => {
          keys.push(k);
          return '/([^/]+)';
        }) +
      '/?$'
  );
  return { pattern, keys };
}

export function route(path, load) {
  routes.push({ ...compile(path), load, path });
}

export function navigate(href) {
  const to = href.startsWith('#') ? href : `#${href}`;
  if (location.hash === to) return resolve();
  location.hash = to;
}

export function currentPath() {
  return location.hash.replace(/^#/, '') || '/';
}

function match(path) {
  for (const r of routes) {
    const m = path.match(r.pattern);
    if (m) {
      const params = {};
      r.keys.forEach((k, i) => {
        params[k] = m[i + 1] ? decodeURIComponent(m[i + 1]) : undefined;
      });
      return { r, params };
    }
  }
  return null;
}

async function resolve() {
  const path = currentPath();
  const [pathname, queryString] = path.split('?');
  const hit = match(pathname);
  const my = ++token;

  // Tear the old screen down before the new one renders.
  if (current?.unmount) {
    try {
      current.unmount();
    } catch (err) {
      console.error('[router] unmount failed', err);
    }
  }
  current = null;
  setScreenActions({});

  if (!hit) {
    mountHtml(slot, notFound(pathname));
    document.title = 'Not found — YouTube 2';
    return;
  }

  const query = Object.fromEntries(new URLSearchParams(queryString || ''));
  const params = { ...hit.params, query };

  // The shell reads this to decide layout per destination — the watch and party
  // screens give the player the rail's width, exactly as the reference does.
  const app = slot.closest('.app');
  if (app) app.dataset.route = pathname.split('/').filter(Boolean)[0] || 'home';

  // Loading state is real even though the mock answers fast.
  mountHtml(slot, skeletonCards(8));

  let screen;
  try {
    screen = await hit.r.load();
  } catch (err) {
    console.error('[router] failed to load screen', err);
    if (my === token) mountHtml(slot, errorState(err));
    return;
  }
  if (my !== token) return; // a newer navigation won

  try {
    const html = await screen.render(params);
    if (my !== token) return;
    mountHtml(slot, html);
    setScreenActions(screen.actions || {});
    current = screen;
    document.title = `${screen.title ? screen.title(params) : 'YouTube 2'} — YouTube 2`;
    if (screen.mount) await screen.mount(slot, params);
    slot.scrollTop = 0;
    slot.parentElement?.scrollTo?.({ top: 0 });
    announce(document.title);
  } catch (err) {
    console.error('[router] render failed', err);
    if (my === token) mountHtml(slot, errorState(err, { retryAct: 'route-retry' }));
  }
}

function notFound(path) {
  return `<div class="state"><p class="state__title">Nothing here</p>
    <p class="state__body">No screen matches <code>${path}</code>.</p>
    <a class="btn btn--outline" href="#/">Back to Home</a></div>`;
}

/** Route changes are announced for screen readers. */
function announce(text) {
  const live = document.getElementById('route-live');
  if (live) live.textContent = text;
}

export function startRouter(slotEl) {
  slot = slotEl;
  window.addEventListener('hashchange', resolve);
  return resolve();
}

export const reload = resolve;
