/**
 * Rendering primitives. Screens build HTML strings with the `h` tagged template
 * and wire behaviour through event delegation on `data-act`, so nothing has to
 * track listener lifetimes.
 */

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Escape a value for interpolation into HTML. */
export function esc(value) {
  if (value == null || value === false) return '';
  return String(value).replace(/[&<>"']/g, (c) => ESCAPES[c]);
}

/** Marker for already-safe HTML. Anything not wrapped in this gets escaped. */
class Raw {
  constructor(html) {
    this.html = html;
  }
  toString() {
    return this.html;
  }
}
export const raw = (html) => new Raw(html);

/**
 * Tagged template that escapes interpolations by default.
 * Arrays are joined; `raw()` values and nested `h` results pass through.
 */
export function h(strings, ...values) {
  let out = strings[0];
  for (let i = 0; i < values.length; i++) {
    out += render(values[i]) + strings[i + 1];
  }
  return new Raw(out);
}

function render(v) {
  if (v == null || v === false) return '';
  if (v instanceof Raw) return v.html;
  if (Array.isArray(v)) return v.map(render).join('');
  return esc(v);
}

/** Conditional class list: cx('a', cond && 'b', {c: cond}) */
export function cx(...parts) {
  const out = [];
  for (const p of parts) {
    if (!p) continue;
    if (typeof p === 'string') out.push(p);
    else if (typeof p === 'object') {
      for (const [k, v] of Object.entries(p)) if (v) out.push(k);
    }
  }
  return out.join(' ');
}

/** Inline style from an object, skipping empty values. */
export function sx(obj) {
  return Object.entries(obj)
    .filter(([, v]) => v !== '' && v != null && v !== false)
    .map(([k, v]) => `${k}:${v}`)
    .join(';');
}

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

/** Replace a container's content with rendered HTML. */
export function mount(node, content) {
  node.innerHTML = content instanceof Raw ? content.html : String(content ?? '');
  return node;
}

/* ------------------------------------------------------------------ */
/* Event delegation                                                     */
/* ------------------------------------------------------------------ */

/** action name -> handler(payload, event, element) */
const globalActions = new Map();
/** Swapped on every route change. */
let screenActions = new Map();

export function registerActions(map) {
  for (const [k, v] of Object.entries(map)) globalActions.set(k, v);
}
export function setScreenActions(map) {
  screenActions = new Map(Object.entries(map || {}));
}

/** Read `data-*` off the element carrying `data-act` as the action payload. */
function payloadOf(el) {
  const out = {};
  for (const { name, value } of el.attributes) {
    if (name.startsWith('data-') && name !== 'data-act') {
      out[name.slice(5).replace(/-([a-z])/g, (_, c) => c.toUpperCase())] = value;
    }
  }
  return out;
}

function dispatch(event) {
  const el = event.target.closest('[data-act]');
  if (!el) return;
  const name = el.dataset.act;
  const fn = screenActions.get(name) || globalActions.get(name);
  if (!fn) return;
  event.preventDefault();
  fn(payloadOf(el), event, el);
}

export function startDelegation(root) {
  root.addEventListener('click', dispatch);
  // Enter/Space on non-button elements carrying an action.
  root.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const el = e.target.closest('[data-act]');
    if (!el || el.tagName === 'BUTTON' || el.tagName === 'A' || el.tagName === 'INPUT') return;
    e.preventDefault();
    dispatch(e);
  });
  // Inputs opt in with data-act + data-on="input|change|submit"
  root.addEventListener('input', (e) => {
    if (e.target.closest('[data-act][data-on="input"]')) dispatch(e);
  });
  root.addEventListener('change', (e) => {
    if (e.target.closest('[data-act][data-on="change"]')) dispatch(e);
  });
  root.addEventListener('submit', (e) => {
    if (e.target.closest('[data-act]')) dispatch(e);
  });
}

/* ------------------------------------------------------------------ */
/* Formatting — used everywhere, so it lives with the render layer      */
/* ------------------------------------------------------------------ */

/** 1500 -> "1.5K", 1_600_000 -> "1.6M" */
export function compact(n) {
  if (n == null) return '0';
  const abs = Math.abs(n);
  if (abs >= 1e9) return trim(n / 1e9) + 'B';
  if (abs >= 1e6) return trim(n / 1e6) + 'M';
  if (abs >= 1e3) return trim(n / 1e3) + 'K';
  return String(n);
}
const trim = (v) => (v >= 100 ? Math.round(v) : Math.round(v * 10) / 10).toString();

/** Seconds -> "4:55" / "1:02:03" */
export function duration(sec) {
  sec = Math.max(0, Math.round(sec || 0));
  const h_ = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return h_
    ? `${h_}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
    : `${m}:${String(s).padStart(2, '0')}`;
}

const UNITS = [
  ['year', 31536000],
  ['month', 2592000],
  ['week', 604800],
  ['day', 86400],
  ['hour', 3600],
  ['minute', 60],
];
/** ISO string -> "3 months ago" */
export function timeAgo(iso) {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 45) return 'just now';
  for (const [unit, secs] of UNITS) {
    if (diff >= secs) {
      const n = Math.floor(diff / secs);
      return `${n} ${unit}${n > 1 ? 's' : ''} ago`;
    }
  }
  return 'just now';
}

/** ISO string -> "14:32" for chat timestamps. */
export function clockTime(iso) {
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

/** "6.2K views • 3 months ago" */
export const viewsAndAge = (video) =>
  `${compact(video.viewCount)} view${video.viewCount === 1 ? '' : 's'} • ${timeAgo(video.publishedAt)}`;
