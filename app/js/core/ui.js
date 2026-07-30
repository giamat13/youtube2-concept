/**
 * Shared UI partials.
 *
 * Screens MUST use these for anything in the component inventory rather than
 * hand-writing markup — that is what keeps every screen visually identical.
 * If you need a variant these do not cover, add it here, not in a screen.
 */

import { h, raw, cx, sx, esc, compact, duration, timeAgo, viewsAndAge, clockTime } from './dom.js';
import { icon } from './icons.js';
import { getCategory } from './catalog.js';

/* ------------------------------------------------------------------ */
/* Procedural artwork — this build ships no image files.               */
/* ------------------------------------------------------------------ */

/** @param {import('../services/types.js').ThumbArt} art */
export function thumbArt(art, { fontSize } = {}) {
  if (!art) return h`<div class="thumb-art"><span></span></div>`;
  if (art.url) return h`<img src="${art.url}" alt="" loading="lazy">`;
  const style = sx({
    '--art-bg': art.bg,
    '--art-accent': art.accent,
    '--art-ink': art.ink,
    '--art-fs': `${fontSize || art.fontSize || 15}px`,
  });
  return h`<div class="thumb-art" style="${style}"><span>${art.caption || ''}</span></div>`;
}

/**
 * @param {{avatar?: object, displayName?: string, name?: string, isVIP?: boolean}} subject
 * @param {{size?: 'xs'|'sm'|'md'|'lg'|'xl'|'2xl', status?: string, ring?: string, vip?: boolean}} opts
 */
export function avatar(subject, opts = {}) {
  const size = opts.size || 'md';
  const art = subject?.avatar;
  const name = subject?.displayName || subject?.name || '';
  const vip = opts.vip ?? subject?.isVIP ?? false;
  const inner = art?.url
    ? h`<img src="${art.url}" alt="">`
    : h`<span class="avatar__art" style="${sx({ '--art-bg': art?.bg || 'var(--surface-2)' })}">${
        art?.caption || name.slice(0, 1).toUpperCase()
      }</span>`;
  return h`<span class="avatar avatar--${size}" ${vip ? raw('data-vip="true"') : ''} ${
    opts.ring ? raw(`style="${esc(sx({ '--dot-ring': opts.ring }))}"`) : ''
  } title="${name}">
    ${inner}
    ${opts.status ? h`<i class="avatar__dot" data-status="${opts.status}"></i>` : ''}
  </span>`;
}

export function avatarGroup(subjects, { max = 4, size = 'md' } = {}) {
  const shown = subjects.slice(0, max);
  const rest = subjects.length - shown.length;
  return h`<span class="avatar-group">
    ${shown.map((s) => avatar(s, { size }))}
    ${rest > 0 ? h`<span class="avatar-group__more">+${rest}</span>` : ''}
  </span>`;
}

/* ------------------------------------------------------------------ */
/* Category                                                            */
/* ------------------------------------------------------------------ */

/** §9 — every video wears its category. */
export function categoryBadge(categoryId, { title = true } = {}) {
  const cat = getCategory(categoryId);
  if (!cat) return raw('');
  return h`<span class="vcard__badge" style="${sx({ '--cat': `var(${cat.colorToken})` })}"
    ${title ? raw(`title="${esc(cat.name)}"`) : ''} aria-label="Category: ${cat.name}">${cat.emoji}</span>`;
}

export function categoryChip(cat, selected, { act = 'select-category' } = {}) {
  return h`<button type="button" class="chip" role="tab" aria-selected="${selected ? 'true' : 'false'}"
    data-act="${act}" data-id="${cat.id}">
    ${cat.emoji ? h`<span class="chip__emoji" aria-hidden="true">${cat.emoji}</span>` : ''}${cat.name}
  </button>`;
}

/* ------------------------------------------------------------------ */
/* Video cards                                                         */
/* ------------------------------------------------------------------ */

/**
 * The grid card. Used on Home, Channel, Club, search — everywhere a video
 * appears in a grid.
 * @param {import('../services/types.js').Video} video
 * @param {{reason?: string, showProgress?: boolean, href?: string}} opts
 */
export function videoCard(video, opts = {}) {
  if (!video) return raw('');
  const pct =
    video.progressSec != null && video.durationSec
      ? Math.min(100, Math.round((video.progressSec / video.durationSec) * 100))
      : null;
  const href = opts.href || `#/watch/${video.id}`;
  return h`<a class="vcard" href="${href}" data-act="nav" data-href="${href}">
    <div class="vcard__thumb">
      ${thumbArt(video.thumb, { fontSize: 22 })}
      ${video.isExclusive ? h`<span class="tag-exclusive">Exclusive</span>` : ''}
      <span class="vcard__dur">${duration(video.durationSec)}</span>
      ${
        opts.showProgress && pct != null
          ? h`<span class="vcard__progress"><i style="${sx({ width: pct + '%' })}"></i></span>`
          : ''
      }
    </div>
    <div class="vcard__body">
      ${opts.reason ? h`<span class="vcard__reason">${icon('people')}${opts.reason}</span>` : ''}
      <span class="vcard__title clamp-2">${video.title}</span>
      <span class="vcard__chan">
        ${avatar(video.channel, { size: 'xs' })}
        <span class="ellipsis">${video.channel?.name || ''}</span>
      </span>
      <!-- Meta, watched-% and category badge share one row, as in the reference:
           the % sits between the metadata and the badge, never over it. -->
      <span class="vcard__foot">
        <span class="vcard__meta ellipsis">${viewsAndAge(video)}</span>
        ${opts.showProgress && pct != null ? h`<span class="vcard__pct">${pct}%</span>` : ''}
        ${categoryBadge(video.categoryId)}
      </span>
    </div>
  </a>`;
}

/** Compact horizontal row — rail mini-cards, up-next lists, search results. */
export function videoRow(video, { large = false, meta } = {}) {
  if (!video) return raw('');
  const href = `#/watch/${video.id}`;
  return h`<a class="vrow ${large ? 'vrow--lg' : ''}" href="${href}" data-act="nav" data-href="${href}">
    <span class="vrow__thumb">
      ${thumbArt(video.thumb, { fontSize: large ? 18 : 8 })}
      ${large ? h`<span class="vcard__dur">${duration(video.durationSec)}</span>` : ''}
    </span>
    <span class="vrow__body">
      <span class="vrow__title clamp-2">${video.title}</span>
      <span class="vrow__meta ellipsis">${video.channel?.name || ''}</span>
      <span class="vrow__meta ellipsis">${meta ?? viewsAndAge(video)}</span>
    </span>
  </a>`;
}

/** §3 — a video shared inline in a chat. */
export function shareCard(video) {
  if (!video) return raw('');
  const href = `#/watch/${video.id}`;
  return h`<a class="share-card" href="${href}" data-act="nav" data-href="${href}">
    <span class="share-card__thumb">
      ${thumbArt(video.thumb, { fontSize: 18 })}
      <span class="vcard__dur">${duration(video.durationSec)}</span>
    </span>
    <span class="share-card__body">
      <span class="share-card__title clamp-2">${video.title}</span>
      <span class="vcard__chan">
        ${avatar(video.channel, { size: 'xs' })}
        <span class="ellipsis">${video.channel?.name || ''}</span>
      </span>
      <span class="vcard__meta">${viewsAndAge(video)}</span>
      ${categoryBadge(video.categoryId)}
    </span>
  </a>`;
}

/* ------------------------------------------------------------------ */
/* Structure                                                           */
/* ------------------------------------------------------------------ */

/**
 * Section heading.
 *
 * Two variants, and the difference is deliberate — it is how the reference
 * distinguishes a row you can drill into from one you cannot:
 *   linked  → teal, with a chevron that is part of the link
 *   plain   → white, no chevron (e.g. "Recommended for you")
 */
export function sectionHead(title, { href, act, id, aside } = {}) {
  const linked = !!(href || act);
  const inner = linked ? h`${title}${icon('chevronRight')}` : h`${title}`;
  return h`<div class="section__head">
    ${
      linked
        ? h`<a class="section__title" href="${href || '#'}" ${
            act ? raw(`data-act="${esc(act)}"`) : raw('data-act="nav"')
          } ${href ? raw(`data-href="${esc(href)}"`) : ''} ${id ? raw(`data-id="${esc(id)}"`) : ''}>${inner}</a>`
        : h`<h2 class="section__title section__title--plain">${inner}</h2>`
    }
    ${aside ? h`<span class="section__aside">${aside}</span>` : ''}
  </div>`;
}

export function tabs(items, activeId, { act = 'select-tab', small = false } = {}) {
  return h`<div class="tabs ${small ? 'tabs--sm' : ''}" role="tablist">
    ${items.map(
      (t) => h`<button type="button" class="tabs__item" role="tab"
        aria-selected="${t.id === activeId ? 'true' : 'false'}"
        data-act="${act}" data-id="${t.id}">${t.label}</button>`
    )}
  </div>`;
}

export function toggle(checked, { label, act, name } = {}) {
  return h`<button type="button" class="toggle" role="switch"
    aria-checked="${checked ? 'true' : 'false'}"
    ${label ? raw(`aria-label="${esc(label)}"`) : ''}
    data-act="${act || ''}" ${name ? raw(`data-name="${esc(name)}"`) : ''}></button>`;
}

export function statusLabel(status) {
  return (
    {
      watching: 'Watching',
      paused: 'Paused',
      party: 'In a Watch Party',
      online: 'Online',
      offline: 'Offline',
    }[status] || 'Offline'
  );
}

export function statusDotColor(status) {
  return (
    {
      watching: 'var(--status-online)',
      online: 'var(--status-online)',
      paused: 'var(--status-idle)',
      party: 'var(--status-party)',
      offline: 'var(--status-offline)',
    }[status] || 'var(--status-offline)'
  );
}

/** The status line under a friend's name: dot + label, colour-coded. */
export function statusLine(status) {
  return h`<span class="statusline" style="${sx({ color: statusDotColor(status) })}">
    <i class="statusline__dot" style="${sx({ background: statusDotColor(status) })}"></i>
    <span class="t-caption">${statusLabel(status)}</span>
  </span>`;
}

/* ------------------------------------------------------------------ */
/* States — required on every screen that loads anything               */
/* ------------------------------------------------------------------ */

export function emptyState({ icon: iconName = 'inbox', title, body, action }) {
  return h`<div class="state">
    <span class="state__icon">${icon(iconName)}</span>
    <p class="state__title">${title}</p>
    ${body ? h`<p class="state__body">${body}</p>` : ''}
    ${
      action
        ? h`<button type="button" class="btn btn--outline" data-act="${action.act}" ${
            action.id ? raw(`data-id="${esc(action.id)}"`) : ''
          }>${action.label}</button>`
        : ''
    }
  </div>`;
}

export function errorState(err, { retryAct } = {}) {
  return h`<div class="state state--error" role="alert">
    <span class="state__icon">${icon('alert')}</span>
    <p class="state__title">Something went wrong</p>
    <p class="state__body">${err?.message || 'That request could not be completed.'}</p>
    ${
      retryAct
        ? h`<button type="button" class="btn btn--outline" data-act="${retryAct}">${raw(
            icon('refresh').html
          )}Try again</button>`
        : ''
    }
  </div>`;
}

export function skeletonCards(n = 8) {
  return h`<div class="vgrid" aria-busy="true" aria-label="Loading videos">
    ${Array.from({ length: n }, () =>
      h`<div class="vcard">
        <div class="skeleton skeleton--thumb"></div>
        <div class="vcard__body">
          <div class="skeleton skeleton--text" style="width:92%"></div>
          <div class="skeleton skeleton--text" style="width:64%;margin-top:8px"></div>
          <div class="skeleton skeleton--text" style="width:48%;margin-top:8px"></div>
        </div>
      </div>`
    )}
  </div>`;
}

export function skeletonRows(n = 6) {
  return h`<div aria-busy="true">
    ${Array.from({ length: n }, () =>
      h`<div class="vrow"><div class="skeleton vrow__thumb"></div>
        <div class="vrow__body">
          <div class="skeleton skeleton--text" style="width:88%"></div>
          <div class="skeleton skeleton--text" style="width:52%;margin-top:6px"></div>
        </div></div>`
    )}
  </div>`;
}

/* ------------------------------------------------------------------ */
/* Buttons — helpers so every screen spells them the same way          */
/* ------------------------------------------------------------------ */

export function button(label, { variant = 'ghost', act, id, iconName, size, block, pressed, disabled, extra } = {}) {
  return h`<button type="button" class="${cx('btn', `btn--${variant}`, size && `btn--${size}`, block && 'btn--block')}"
    ${act ? raw(`data-act="${esc(act)}"`) : ''}
    ${id ? raw(`data-id="${esc(id)}"`) : ''}
    ${pressed !== undefined ? raw(`aria-pressed="${pressed ? 'true' : 'false'}"`) : ''}
    ${disabled ? raw('disabled') : ''}
    ${extra ? raw(extra) : ''}>${iconName ? icon(iconName) : ''}${label}</button>`;
}

export function iconButton(iconName, { label, act, id, pressed, cls, extra } = {}) {
  return h`<button type="button" class="${cx('btn', 'btn--icon', cls)}"
    aria-label="${label || iconName}"
    ${act ? raw(`data-act="${esc(act)}"`) : ''}
    ${id ? raw(`data-id="${esc(id)}"`) : ''}
    ${pressed !== undefined ? raw(`aria-pressed="${pressed ? 'true' : 'false'}"`) : ''}
    ${extra ? raw(extra) : ''}>${icon(iconName)}</button>`;
}

export { h, raw, cx, sx, esc, compact, duration, timeAgo, viewsAndAge, clockTime, icon };
