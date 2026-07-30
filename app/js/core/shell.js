/**
 * The persistent chrome: header, sidebar, Active Friends rail.
 * Lives outside the router — it never re-mounts on navigation, it just
 * re-renders the parts that changed.
 */

import { h, raw, mount, $, esc, sx } from './dom.js';
import { icon } from './icons.js';
import { avatar, thumbArt, statusLabel, statusDotColor, videoRow } from './ui.js';
import { state, subscribe } from './state.js';
import { api, on } from '../services/index.js';
import { currentPath, navigate } from './router.js';

/* ------------------------------------------------------------------ */
/* Nav model                                                           */
/* ------------------------------------------------------------------ */

const NAV = [
  { id: 'home', label: 'Home', icon: 'home', href: '#/', primary: true },
  { id: 'subs', label: 'Subscriptions', icon: 'subscriptions', href: '#/subscriptions' },
  { id: 'liked', label: 'Liked Videos', icon: 'thumbUp', href: '#/liked' },
  { id: 'party', label: 'Watch Party', icon: 'watchParty', href: '#/parties', primary: true },
  { id: 'history', label: 'History', icon: 'history', href: '#/history' },
  { id: 'shorts', label: 'Shorts', icon: 'shorts', href: '#/shorts' },
  { id: 'downloads', label: 'Downloads', icon: 'download', href: '#/downloads' },
  { id: 'channel', label: 'Your Channel', icon: 'channel', href: '#/channel/me' },
  { id: 'friends', label: 'Friends', icon: 'friends', href: '#/friends', primary: true },
  { id: 'achievements', label: 'Achievements', icon: 'achievements', href: '#/achievements' },
  { id: 'clubs', label: 'Creator Clubs', icon: 'clubs', href: '#/clubs', primary: true },
  { id: 'messages', label: 'Messages', icon: 'messages', href: '#/messages', primary: true },
];

/** Which nav item owns the current path. */
function activeNavId(path) {
  if (path === '/' || path.startsWith('/?')) return 'home';
  const hit = NAV.filter((n) => n.href !== '#/')
    .map((n) => ({ n, p: n.href.slice(1) }))
    .filter(({ p }) => path.startsWith(p))
    .sort((a, b) => b.p.length - a.p.length)[0];
  if (hit) return hit.n.id;
  if (path.startsWith('/club')) return 'clubs';
  if (path.startsWith('/party')) return 'party';
  if (path.startsWith('/watch')) return null;
  return null;
}

/* ------------------------------------------------------------------ */
/* Header                                                              */
/* ------------------------------------------------------------------ */

export function renderHeader() {
  const me = state.me;
  return h`
  <div class="hdr__left">
    <button type="button" class="btn btn--icon" data-act="toggle-nav" aria-label="Toggle navigation">
      ${icon('menu')}
    </button>
    <a class="logo" href="#/" data-act="nav" data-href="#/" aria-label="YouTube 2 home">
      <span class="logo__mark">${icon('play')}</span>
      <span class="logo__word">YouTube<span class="logo__two">2</span></span>
    </a>
  </div>

  <div class="hdr__center">
    <form class="searchbar" role="search" data-act="submit-search">
      <input id="global-search" type="search" name="q" placeholder="Search"
             aria-label="Search YouTube 2" autocomplete="off">
      <button type="submit" class="searchbar__go" aria-label="Search">${icon('search')}</button>
    </form>
    <button type="button" class="mic-btn" data-act="voice-search" aria-label="Search with your voice">
      ${icon('mic')}
    </button>
  </div>

  <div class="hdr__right">
    <button type="button" class="hdr__icon hdr__search-toggle" data-act="toggle-search" aria-label="Search">
      ${icon('search')}
    </button>
    <button type="button" class="hdr__icon" data-act="nav" data-href="#/upload" aria-label="Upload a video">
      ${icon('upload')}
    </button>
    <button type="button" class="hdr__icon" data-act="open-notifications" aria-label="Notifications"
      ${state.unreadNotifications ? raw('data-unread="1"') : ''}>
      ${icon('bell')}
    </button>
    <button type="button" class="hdr__avatar" data-act="open-account" aria-label="Your account">
      ${avatar(me, { size: 'md', vip: state.entitlements?.isVIP })}
    </button>
  </div>`;
}

/* ------------------------------------------------------------------ */
/* Sidebar                                                             */
/* ------------------------------------------------------------------ */

let playlists = [];

export function renderSidebar() {
  const active = activeNavId(currentPath());
  return h`
  <nav aria-label="Primary">
    ${NAV.map(
      (n) => h`<a class="sidenav__item" href="${n.href}" data-act="nav" data-href="${n.href}"
        ${n.primary ? raw('data-primary="1"') : ''}
        ${active === n.id ? raw('aria-current="page"') : ''}>
        ${icon(n.icon)}<span>${n.label}</span>
        ${
          n.id === 'messages' && state.unreadChats
            ? h`<span class="badge-count">${state.unreadChats}</span>`
            : ''
        }
      </a>`
    )}
  </nav>
  <hr class="sidenav__divider">
  <div class="sidenav__section--playlists">
    <a class="sidenav__heading" href="#/playlists" data-act="nav" data-href="#/playlists">
      Playlists ${icon('chevronRight')}
    </a>
    ${playlists.map(
      (p) => h`<a class="playlist-row" href="#/playlist/${p.id}" data-act="nav" data-href="#/playlist/${p.id}">
        <span class="playlist-row__thumb">${thumbArt(p.thumb, { fontSize: 7 })}</span>
        <span class="playlist-row__label ellipsis">${p.name}</span>
      </a>`
    )}
  </div>`;
}

/* ------------------------------------------------------------------ */
/* Active Friends rail                                                 */
/* ------------------------------------------------------------------ */

let presence = [];

function friendBlock(p) {
  const user = p.user;
  const status = p.status;
  const href = p.partyId ? `#/party/${p.partyId}` : p.videoId ? `#/watch/${p.videoId}` : null;
  return h`<div class="railfriend">
    <div class="railfriend__head">
      ${avatar(user, { size: 'md', status })}
      <span class="railfriend__id">
        <span class="railfriend__name ellipsis">${user?.displayName || 'Unknown'}</span>
        <span class="statusline" style="${sx({ color: statusDotColor(status) })}">
          <i class="statusline__dot" style="${sx({ background: statusDotColor(status) })}"></i>
          <span class="t-caption">${statusLabel(status)}</span>
        </span>
      </span>
    </div>
    ${
      p.video
        ? h`<a class="railfriend__now" href="${href}" data-act="join-friend"
             data-user="${user?.id}" data-href="${href}">
            <span class="railfriend__thumb">${thumbArt(p.video.thumb, { fontSize: 7 })}</span>
            <span class="railfriend__meta">
              <span class="railfriend__title clamp-2">${p.video.title}</span>
              <span class="railfriend__sub ellipsis">${p.video.channel?.name || ''}</span>
              <span class="railfriend__sub ellipsis">${
                p.video.viewCount != null ? `${fmtViews(p.video.viewCount)} • ${ago(p.video.publishedAt)}` : ''
              }</span>
            </span>
            <span class="railfriend__join">${p.partyId ? 'Join party' : 'Watch together'}</span>
          </a>`
        : status === 'offline'
          ? ''
          : h`<p class="railfriend__quiet t-caption">Not sharing what they're watching</p>`
    }
  </div>`;
}

const fmtViews = (n) =>
  `${n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e3 ? (n / 1e3).toFixed(0) + 'K' : n} views`;
const ago = (iso) => {
  const d = (Date.now() - new Date(iso).getTime()) / 86400000;
  if (d > 365) return `${Math.floor(d / 365)} years ago`;
  if (d > 30) return `${Math.floor(d / 30)} months ago`;
  if (d > 1) return `${Math.floor(d)} days ago`;
  return `${Math.max(1, Math.floor(d * 24))} hours ago`;
};

export function renderRail() {
  return h`
  <div class="rail__head">
    <span class="rail__title">Active Friends</span>
    <button type="button" class="rail__more" data-act="nav" data-href="#/friends"
            aria-label="See all friends">${icon('chevronRight')}</button>
  </div>
  <div class="rail__list">
    ${
      presence.length
        ? presence.map(friendBlock)
        : h`<p class="railfriend__quiet t-caption">No friends online right now.</p>`
    }
  </div>
  <a class="rail__cta" href="#/friends" data-act="nav" data-href="#/friends">See all friends</a>`;
}

/* ------------------------------------------------------------------ */
/* Wiring                                                              */
/* ------------------------------------------------------------------ */

let els = {};

async function refreshRail() {
  try {
    const page = await api.presence.list();
    presence = page.items.filter((p) => p.status !== 'offline').slice(0, 6);
    mount(els.rail, renderRail());
  } catch (err) {
    console.error('[shell] rail refresh failed', err);
  }
}

async function refreshSidebar() {
  mount(els.sidenav, renderSidebar());
}

export async function initShell() {
  els = {
    hdr: $('.hdr'),
    sidenav: $('.sidenav'),
    rail: $('.rail'),
    app: $('.app'),
  };

  mount(els.hdr, renderHeader());

  const [pl, chats, notes] = await Promise.all([
    api.playlists.list(),
    api.chats.list(),
    api.notifications.list(),
  ]);
  playlists = pl.items.slice(0, 3);
  state.unreadChats = chats.items.reduce((n, c) => n + (c.unreadCount || 0), 0);
  state.unreadNotifications = notes.items.filter((n) => !n.read).length;

  await refreshSidebar();
  await refreshRail();

  // Live presence — the rail is the app's heartbeat.
  on('presence', refreshRail);
  on('chat', refreshSidebar);

  // Re-mark the active nav item on every navigation.
  window.addEventListener('hashchange', refreshSidebar);

  // Header/avatar/theme follow session state.
  subscribe(() => {
    mount(els.hdr, renderHeader());
  });

  applyBackground();
}

/** §10 — the customisable home background, applied to the content column only. */
export function applyBackground() {
  const app = $('.app');
  const bg = $('.main__bg');
  if (!app || !bg) return;
  const prefs = state.prefs;
  const css = prefs?.backgroundUrl
    ? `url("${prefs.backgroundUrl}")`
    : prefs?.backgroundCss && prefs.backgroundCss !== 'none'
      ? prefs.backgroundCss
      : null;
  if (css) {
    bg.style.background = css;
    bg.style.backgroundSize = 'cover';
    bg.style.backgroundPosition = 'center';
    app.dataset.bg = 'on';
  } else {
    bg.style.background = '';
    delete app.dataset.bg;
  }
  document.documentElement.style.setProperty(
    '--bg-scrim-strength',
    String(prefs?.backgroundScrim ?? 0.55)
  );
}

export { NAV, refreshRail, refreshSidebar };
