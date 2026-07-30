/**
 * Bootstrap: routes, global actions, shell.
 */

import { $, startDelegation, registerActions, h } from './core/dom.js';
import { route, startRouter, navigate } from './core/router.js';
import { initState, state, setUI } from './core/state.js';
import { loadCatalog } from './core/catalog.js';
import { initShell, refreshSidebar } from './core/shell.js';
import { initOverlay, openModal, closeModal, closeMenu, toast } from './core/overlay.js';
import { api, initServices } from './services/index.js';
import { avatar, icon, timeAgo } from './core/ui.js';

/* ------------------------------------------------------------------ */
/* Routes — every screen is lazily imported                            */
/* ------------------------------------------------------------------ */

route('/', () => import('./screens/home.js'));
route('/watch/:id', () => import('./screens/watch.js'));
route('/friends', () => import('./screens/friends.js'));
route('/messages', () => import('./screens/messages.js'));
route('/messages/:id', () => import('./screens/messages.js'));
route('/parties', () => import('./screens/parties.js'));
route('/party/:id', () => import('./screens/party.js'));
route('/clubs', () => import('./screens/clubs.js'));
route('/club/:id', () => import('./screens/club.js'));
route('/club/:id/bounties', () => import('./screens/club.js'));
route('/profile', () => import('./screens/profile.js'));
route('/profile/:id', () => import('./screens/profile.js'));
route('/channel/:id', () => import('./screens/channel.js'));
route('/achievements', () => import('./screens/achievements.js'));
route('/vip', () => import('./screens/vip.js'));
route('/settings', () => import('./screens/settings.js'));
route('/search', () => import('./screens/search.js'));
route('/subscriptions', () => import('./screens/library.js'));
route('/liked', () => import('./screens/library.js'));
route('/history', () => import('./screens/library.js'));
route('/shorts', () => import('./screens/library.js'));
route('/downloads', () => import('./screens/library.js'));
route('/playlists', () => import('./screens/library.js'));
route('/playlist/:id', () => import('./screens/library.js'));
route('/upload', () => import('./screens/upload.js'));
route('/studio', () => import('./screens/upload.js'));

/* ------------------------------------------------------------------ */
/* Global actions — available on every screen                          */
/* ------------------------------------------------------------------ */

registerActions({
  nav: ({ href }) => href && navigate(href),

  'route-retry': () => location.reload(),

  'toggle-nav': () => {
    const app = $('.app');
    // The party route hides the nav by default, so there the hamburger's job is
    // to bring it back rather than to shrink it.
    if (app.dataset.route === 'party') {
      if (app.dataset.nav === 'open') delete app.dataset.nav;
      else app.dataset.nav = 'open';
      return;
    }
    app.dataset.nav = app.dataset.nav === 'mini' ? '' : 'mini';
    if (!app.dataset.nav) delete app.dataset.nav;
    setUI({ navCollapsed: app.dataset.nav === 'mini' });
  },

  'toggle-rail': () => {
    const app = $('.app');
    if (app.dataset.rail === 'open') delete app.dataset.rail;
    else app.dataset.rail = 'open';
  },

  'toggle-search': () => {
    const app = $('.app');
    if (app.dataset.search === 'open') {
      delete app.dataset.search;
    } else {
      app.dataset.search = 'open';
      setTimeout(() => $('#global-search')?.focus(), 0);
    }
  },

  'submit-search': (_p, e) => {
    e.preventDefault();
    const q = $('#global-search')?.value.trim();
    if (q) navigate(`#/search?q=${encodeURIComponent(q)}`);
  },

  'voice-search': (_p, _e, el) => {
    // No microphone access in an offline demo — say so rather than fake it.
    el.setAttribute('aria-pressed', 'true');
    toast('Voice search needs a microphone connection, which this demo build does not have.');
    setTimeout(() => el.setAttribute('aria-pressed', 'false'), 900);
  },

  'join-friend': async ({ href, user }) => {
    if (href) navigate(href);
    else toast('That friend is not sharing what they are watching.');
    void user;
  },

  'open-notifications': async () => {
    const page = await api.notifications.list();
    await api.notifications.markAllRead();
    state.unreadNotifications = 0;
    openModal({
      title: 'Notifications',
      body: page.items.length
        ? h`<ul class="notelist">${page.items.map(
            (n) => h`<li class="note ${n.read ? '' : 'note--unread'}">
              <a href="${n.href}" data-act="note-nav" data-href="${n.href}">
                <span class="note__text">${n.text}</span>
                <span class="note__time">${timeAgo(n.createdAt)}</span>
              </a>
            </li>`
          )}</ul>`
        : h`<p>Nothing new right now.</p>`,
    });
  },

  'note-nav': ({ href }) => {
    closeModal();
    if (href) navigate(href);
  },

  'open-account': () => {
    const me = state.me;
    const vip = state.entitlements?.isVIP;
    openModal({
      title: 'Your account',
      body: h`<div class="accountcard">
        ${avatar(me, { size: 'xl', vip })}
        <div>
          <p class="t-h3">${me?.displayName || ''}</p>
          <p class="t-body c-2">${me?.handle || ''}</p>
          ${vip ? h`<span class="badge badge--vip">YouTube VIP</span>` : ''}
        </div>
      </div>
      <ul class="accountlinks">
        <li><button class="menu__item" data-act="acct-go" data-href="#/profile">${icon('channel')}Your profile</button></li>
        <li><button class="menu__item" data-act="acct-go" data-href="#/channel/me">${icon('video')}Your channel</button></li>
        <li><button class="menu__item" data-act="acct-go" data-href="#/achievements">${icon('achievements')}Achievements</button></li>
        <li><button class="menu__item" data-act="acct-go" data-href="#/vip">${icon('crown')}${vip ? 'Manage YouTube VIP' : 'Get YouTube VIP'}</button></li>
        <li><button class="menu__item" data-act="acct-go" data-href="#/settings">${icon('settings')}Settings</button></li>
      </ul>`,
    });
  },

  'acct-go': ({ href }) => {
    closeModal();
    navigate(href);
  },

  'close-modal': () => closeModal(),
  'scrim-close': (_p, e) => {
    if (e.target.closest('[data-stop]')) return;
    closeModal();
  },
  'close-menu': () => closeMenu(),
});

/* ------------------------------------------------------------------ */
/* Boot                                                                */
/* ------------------------------------------------------------------ */

async function boot() {
  startDelegation(document.body);
  initOverlay();

  try {
    // Open the local store and restore the persisted document before anything
    // reads data. Demo activity starts here only if demo content is enabled.
    await initServices();
    await initState();
    await loadCatalog();
    await initShell();
  } catch (err) {
    console.error('[boot] failed', err);
    $('#screen').innerHTML = `<div class="state state--error"><p class="state__title">
      YouTube 2 could not start</p><p class="state__body">${err.message}</p></div>`;
    return;
  }

  await startRouter($('#screen'));
  document.body.dataset.ready = '1';
  window.addEventListener('hashchange', refreshSidebar);
}

boot();
