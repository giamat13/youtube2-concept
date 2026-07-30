/**
 * Friends.
 *
 * The core of the product: who is online, what they are watching, and a way to
 * join them in one click. Sharing is opt-in on both sides — when a friend has
 * not opted in, this screen says so rather than implying you can see them.
 */

import { api, on } from '../services/index.js';
import { h, raw, mount as fill, $, $$, timeAgo, duration } from '../core/dom.js';
import { icon } from '../core/icons.js';
import {
  avatar,
  videoRow,
  button,
  iconButton,
  tabs,
  toggle,
  emptyState,
  errorState,
  skeletonRows,
  statusLabel,
  statusDotColor,
} from '../core/ui.js';
import { navigate } from '../core/router.js';
import { toast, openMenu } from '../core/overlay.js';

const TABS = [
  { id: 'all', label: 'All friends' },
  { id: 'online', label: 'Online' },
  { id: 'requests', label: 'Requests' },
  { id: 'add', label: 'Add friends' },
];

let tab = 'all';
let friends = [];
let requests = [];
let contacts = [];
let searchResults = null;
let me = null;
let disposers = [];
let searchTimer = 0;

export function title() {
  return 'Friends';
}

/* ------------------------------------------------------------------ */

export async function render() {
  try {
    const [f, r, c, m] = await Promise.all([
      api.friends.list({ limit: 100 }),
      api.friends.requests(),
      api.friends.contacts(),
      api.users.me(),
    ]);
    friends = f.items;
    requests = r.items;
    contacts = c.items;
    me = m;
  } catch (err) {
    return errorState(err, { retryAct: 'reload-friends' });
  }

  const incoming = requests.filter((x) => x.direction === 'incoming').length;

  return h`<div class="page fr">
    <div class="page__head">
      <div class="page__heading">
        <span class="page__icon">${icon('friends')}</span>
        <div>
          <h1 class="page__title">Friends</h1>
          <p class="page__lede">
            See what your friends are watching and join them from anywhere.
          </p>
        </div>
      </div>
      ${button('Add friends', { variant: 'primary', act: 'go-add', iconName: 'plus' })}
    </div>

    <div class="setting fr-sharing">
      <div>
        <span class="setting__label">Share what I'm watching</span>
        <p class="setting__hint">
          When this is on, friends can see your current video and jump in. Off keeps you visible
          as online without showing what you are watching.
        </p>
      </div>
      ${toggle(!!me?.shareWatchActivity, { label: "Share what I'm watching", act: 'toggle-sharing' })}
    </div>

    ${tabs(
      TABS.map((t) =>
        t.id === 'requests' && incoming
          ? { ...t, label: raw(`Requests <span class="badge-count">${incoming}</span>`) }
          : t
      ),
      tab
    )}

    <p class="sr-only" aria-live="polite" id="fr-live"></p>
    <div id="fr-panel">${panel()}</div>
  </div>`;
}

/* ------------------------------------------------------------------ */

function panel() {
  if (tab === 'requests') return requestsPanel();
  if (tab === 'add') return addPanel();
  const list = tab === 'online' ? friends.filter((f) => f.presence.status !== 'offline') : friends;
  if (!list.length) {
    return emptyState({
      icon: 'friends',
      title: tab === 'online' ? 'No friends online right now' : 'No friends yet',
      body:
        tab === 'online'
          ? 'When a friend comes online you will see them here, along with what they are watching.'
          : 'Add people from your contacts or search for them, and their activity shows up here.',
      action: tab === 'all' ? { label: 'Add friends', act: 'go-add' } : undefined,
    });
  }
  return h`<ul class="fr-list">${list.map(friendRow)}</ul>`;
}

function friendRow(f) {
  const { user, presence } = f;
  const joinable = !!(presence.videoId || presence.partyId);
  const href = presence.partyId ? `#/party/${presence.partyId}` : `#/watch/${presence.videoId}`;
  return h`<li class="fr-row">
    <div class="fr-row__id">
      ${avatar(user, { size: 'lg', status: presence.status })}
      <div class="fr-row__name">
        <a class="fr-row__display" href="#/profile/${user.id}" data-act="nav"
           data-href="#/profile/${user.id}">${user.displayName}</a>
        <span class="fr-row__handle">${user.handle}</span>
        <span class="statusline" style="color:${statusDotColor(presence.status)}">
          <i class="statusline__dot" style="background:${statusDotColor(presence.status)}"></i>
          <span class="t-caption">${statusLabel(presence.status)}</span>
        </span>
      </div>
    </div>

    <div class="fr-row__now">
      ${
        joinable && presence.video
          ? h`<div class="fr-row__watching">
              ${videoRow(presence.video, {
                large: true,
                meta: presence.positionSec ? `At ${duration(presence.positionSec)}` : undefined,
              })}
              ${button(presence.partyId ? 'Join party' : 'Watch together', {
                variant: 'primary',
                act: 'join',
                id: href,
                iconName: presence.partyId ? 'watchParty' : 'play',
              })}
            </div>`
          : presence.status === 'offline'
            ? h`<p class="fr-row__quiet">Last seen ${timeAgo(presence.updatedAt)}</p>`
            : h`<p class="fr-row__quiet">Not sharing what they're watching</p>`
      }
    </div>

    <div class="fr-row__actions">
      ${iconButton('messages', { label: `Message ${user.displayName}`, act: 'message', id: user.id })}
      ${iconButton('more', { label: `More options for ${user.displayName}`, act: 'friend-menu', id: user.id })}
    </div>
  </li>`;
}

function requestsPanel() {
  if (!requests.length) {
    return emptyState({
      icon: 'inbox',
      title: 'No pending requests',
      body: 'Friend requests you send and receive show up here.',
    });
  }
  return h`<ul class="fr-list">
    ${requests.map(
      (r) => h`<li class="fr-row fr-row--compact">
        <div class="fr-row__id">
          ${avatar(r.user, { size: 'lg' })}
          <div class="fr-row__name">
            <span class="fr-row__display">${r.user?.displayName || 'Unknown'}</span>
            <span class="fr-row__handle">${r.user?.handle || ''}</span>
            <span class="t-caption c-3">
              ${r.direction === 'incoming' ? 'Sent you a request' : 'Request sent'}
              • ${timeAgo(r.createdAt)}
            </span>
          </div>
        </div>
        <div class="fr-row__actions">
          ${
            r.direction === 'incoming'
              ? h`${button('Accept', { variant: 'primary', act: 'accept', id: r.id })}
                 ${button('Decline', { variant: 'ghost', act: 'decline', id: r.id })}`
              : button('Requested', { variant: 'surface', disabled: true })
          }
        </div>
      </li>`
    )}
  </ul>`;
}

function addPanel() {
  return h`<div class="fr-add">
    <section class="fr-add__block">
      <h2 class="fr-add__title">Search YouTube 2</h2>
      <p class="fr-add__hint">Find someone by their display name or handle.</p>
      <div class="fr-search">
        ${icon('search')}
        <input class="field" id="fr-q" type="search" placeholder="Name or @handle"
               data-act="do-search" data-on="input" aria-label="Search for people">
      </div>
      <div id="fr-results">${searchPanel()}</div>
    </section>

    <section class="fr-add__block">
      <h2 class="fr-add__title">From your contacts</h2>
      <p class="fr-add__hint">
        People already linked to this account who are not your friends yet. This build has no
        access to your device address book — these are the contacts on the account itself.
      </p>
      ${
        contacts.length
          ? h`<ul class="fr-list">
              ${contacts.map(
                (c) => h`<li class="fr-row fr-row--compact">
                  <div class="fr-row__id">
                    ${avatar(c.user, { size: 'lg' })}
                    <div class="fr-row__name">
                      <span class="fr-row__display">${c.user?.displayName || c.contactName}</span>
                      <span class="fr-row__handle">${c.user?.handle || ''}</span>
                      <span class="t-caption c-3">
                        Saved as ${c.contactName}${c.phoneHint ? ` • ${c.phoneHint}` : ''}
                      </span>
                    </div>
                  </div>
                  <div class="fr-row__actions">
                    ${button('Add', {
                      variant: 'primary',
                      act: 'add-friend',
                      id: c.userId,
                      extra: 'data-source="contacts"',
                    })}
                  </div>
                </li>`
              )}
            </ul>`
          : emptyState({
              icon: 'inbox',
              title: 'No contacts left to add',
              body: 'Everyone linked to this account is already your friend.',
            })
      }
    </section>
  </div>`;
}

function searchPanel() {
  if (searchResults === null) return raw('');
  if (!searchResults.length) {
    return h`<p class="fr-add__hint fr-add__none">No one matched that.</p>`;
  }
  return h`<ul class="fr-list">
    ${searchResults.map(
      (u) => h`<li class="fr-row fr-row--compact">
        <div class="fr-row__id">
          ${avatar(u, { size: 'lg' })}
          <div class="fr-row__name">
            <span class="fr-row__display">${u.displayName}</span>
            <span class="fr-row__handle">${u.handle}</span>
          </div>
        </div>
        <div class="fr-row__actions">
          ${
            u.isFriend
              ? button('Friends', { variant: 'surface', iconName: 'check', disabled: true })
              : button('Add', { variant: 'primary', act: 'add-friend', id: u.id, extra: 'data-source="search"' })
          }
        </div>
      </li>`
    )}
  </ul>`;
}

/* ------------------------------------------------------------------ */

async function refresh({ announce } = {}) {
  const [f, r, c] = await Promise.all([
    api.friends.list({ limit: 100 }),
    api.friends.requests(),
    api.friends.contacts(),
  ]);
  friends = f.items;
  requests = r.items;
  contacts = c.items;
  const host = $('#fr-panel');
  if (host) fill(host, panel());
  if (announce) {
    const live = $('#fr-live');
    if (live) live.textContent = announce;
  }
}

function setTab(id) {
  tab = id;
  $$('.tabs__item').forEach((el) =>
    el.setAttribute('aria-selected', String(el.dataset.id === id))
  );
  fill($('#fr-panel'), panel());
  if (id === 'add') setTimeout(() => $('#fr-q')?.focus(), 0);
}

export const actions = {
  'reload-friends': () => navigate('#/friends'),
  'select-tab': ({ id }) => setTab(id),
  'go-add': () => setTab('add'),

  join: ({ id }) => navigate(id),
  message: () => navigate('#/messages'),

  'toggle-sharing': async (_p, _e, el) => {
    const next = el.getAttribute('aria-checked') !== 'true';
    el.setAttribute('aria-checked', String(next));
    try {
      me = await api.presence.setSharing(next);
      toast(
        next
          ? 'Friends can see and join what you are watching.'
          : 'Your current video is now private.',
        { kind: 'success' }
      );
    } catch (err) {
      el.setAttribute('aria-checked', String(!next));
      toast(err.message, { kind: 'error' });
    }
  },

  'do-search': (_p, e) => {
    const q = e.target.value.trim();
    clearTimeout(searchTimer);
    searchTimer = setTimeout(async () => {
      if (!q) {
        searchResults = null;
        fill($('#fr-results'), searchPanel());
        return;
      }
      try {
        const page = await api.users.search(q, { limit: 12 });
        searchResults = page.items;
        fill($('#fr-results'), searchPanel());
      } catch (err) {
        fill($('#fr-results'), errorState(err));
      }
    }, 250);
  },

  'add-friend': async ({ id, source }, _e, el) => {
    el.classList.add('is-loading');
    try {
      await api.friends.add(id, source || 'search');
      if (searchResults) {
        searchResults = searchResults.map((u) => (u.id === id ? { ...u, isFriend: true } : u));
        fill($('#fr-results'), searchPanel());
      }
      await refresh({ announce: 'Friend added.' });
      toast('Friend added.', { kind: 'success' });
    } catch (err) {
      el.classList.remove('is-loading');
      toast(err.message, { kind: 'error' });
    }
  },

  accept: async ({ id }) => {
    try {
      await api.friends.accept(id);
      await refresh({ announce: 'Request accepted.' });
      toast('Request accepted.', { kind: 'success' });
    } catch (err) {
      toast(err.message, { kind: 'error' });
    }
  },

  decline: async ({ id }) => {
    try {
      await api.friends.decline(id);
      await refresh({ announce: 'Request declined.' });
    } catch (err) {
      toast(err.message, { kind: 'error' });
    }
  },

  'friend-menu': ({ id }, _e, el) => {
    const f = friends.find((x) => x.user.id === id);
    openMenu(el, [
      { label: 'View profile', icon: 'channel', act: 'open-profile', id },
      { label: 'Send a message', icon: 'messages', act: 'message', id },
      { label: 'Invite to a watch party', icon: 'watchParty', act: 'invite-party', id },
      { label: `Remove ${f?.user.displayName || 'friend'}`, icon: 'trash', act: 'remove-friend', id, danger: true },
    ]);
  },

  'open-profile': ({ id }) => navigate(`#/profile/${id}`),

  'invite-party': async ({ id }) => {
    try {
      const page = await api.videos.list({ limit: 1 });
      const video = page.items[0];
      if (!video) {
        toast('Upload or add a video first, then start a party from its watch page.', {
          kind: 'error',
          duration: 5000,
        });
        return;
      }
      const party = await api.parties.create({ videoId: video.id, inviteeIds: [id] });
      navigate(`#/party/${party.id}`);
    } catch (err) {
      toast(err.message, { kind: 'error' });
    }
  },

  'remove-friend': async ({ id }) => {
    try {
      await api.friends.remove(id);
      await refresh({ announce: 'Friend removed.' });
      toast('Friend removed.');
    } catch (err) {
      toast(err.message, { kind: 'error' });
    }
  },
};

export async function mount() {
  disposers.push(
    on('presence', () => {
      if (tab === 'all' || tab === 'online') refresh();
    })
  );
}

export function unmount() {
  clearTimeout(searchTimer);
  disposers.forEach((d) => d());
  disposers = [];
  searchResults = null;
  tab = 'all';
}
