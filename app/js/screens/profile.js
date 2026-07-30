/**
 * Profile — you as a viewer.
 *
 * Deliberately not the channel. The channel is where you upload; this is a bio,
 * your public playlists, optionally your subscriptions, and every achievement
 * you have unlocked, visible to anyone.
 */

import { api } from '../services/index.js';
import { h, raw, mount as fill, $, compact, timeAgo, sx } from '../core/dom.js';
import { icon } from '../core/icons.js';
import {
  avatar,
  videoRow,
  thumbArt,
  button,
  toggle,
  sectionHead,
  emptyState,
  errorState,
} from '../core/ui.js';
import { navigate } from '../core/router.js';
import { state } from '../core/state.js';
import { toast } from '../core/overlay.js';

let user = null;
let isMe = false;
let playlists = [];
let subs = [];
let showcase = [];
let recent = [];
let editing = false;

export function title() {
  return user?.displayName || 'Profile';
}

export async function render(params) {
  try {
    user = params.id ? await api.users.get(params.id) : await api.users.me();
    isMe = user.id === state.me?.id;
    const [pl, sc] = await Promise.all([
      api.playlists.list(user.id, { publicOnly: !isMe }),
      api.achievements.showcase(user.id, 8),
    ]);
    playlists = pl.items;
    showcase = sc.items;
    subs = user.showSubscriptions ? (await api.channels.subscriptions({ limit: 12 })).items : [];
    recent = isMe ? (await api.videos.continueWatching({ limit: 4 })).items : [];
  } catch (err) {
    return errorState(err, { retryAct: 'reload-profile' });
  }

  return h`<div class="page pr">
    <header class="pr__head">
      ${avatar(user, { size: '2xl', vip: user.isVIP })}
      <div class="pr__id">
        <h1 class="pr__name">${user.displayName}</h1>
        <p class="pr__handle">
          ${user.handle} • joined ${timeAgo(user.joinedAt)}
          ${user.isVIP ? h`<span class="badge badge--vip">YouTube VIP</span>` : ''}
        </p>
        <div id="pr-bio">${bioBlock()}</div>
        <dl class="pr__stats">
          <div class="stat">
            <span class="stat__value">${compact(user.friendCount || 0)}</span>
            <span class="stat__label">Friends</span>
          </div>
          <div class="stat">
            <span class="stat__value">${playlists.filter((p) => p.isPublic).length}</span>
            <span class="stat__label">Public playlists</span>
          </div>
          <div class="stat">
            <span class="stat__value">${showcase.length}</span>
            <span class="stat__label">Achievements</span>
          </div>
          ${
            user.showSubscriptions
              ? h`<div class="stat">
                  <span class="stat__value">${subs.length}</span>
                  <span class="stat__label">Subscriptions</span>
                </div>`
              : ''
          }
        </dl>
      </div>
      <div class="pr__actions">
        ${
          isMe
            ? button('Edit profile', { variant: 'outline', act: 'toggle-edit', iconName: 'edit' })
            : h`${button('Add friend', { variant: 'primary', act: 'add-friend', iconName: 'plus' })}
               ${button('Message', { variant: 'surface', act: 'message', iconName: 'messages' })}`
        }
        ${
          user.channelId
            ? h`<a class="pr__channel" href="#/channel/${user.channelId}" data-act="nav"
                 data-href="#/channel/${user.channelId}">
                ${icon('video')}
                <span>
                  <strong>Creator channel</strong>
                  <em>Where they upload — separate from this profile</em>
                </span>
                ${icon('chevronRight')}
              </a>`
            : ''
        }
      </div>
    </header>

    <section class="section">
      ${sectionHead('Achievements', { href: '#/achievements' })}
      ${
        showcase.length
          ? h`<ul class="pr__achs">
              ${showcase.map(
                (a) => h`<li class="pr__ach" data-tier="${a.tier}">
                  <span class="pr__achemoji" aria-hidden="true">${a.emoji}</span>
                  <span class="pr__achname">${a.name}</span>
                  <span class="badge">${a.tier}</span>
                </li>`
              )}
            </ul>`
          : emptyState({
              icon: 'achievements',
              title: isMe ? 'No achievements yet' : 'Nothing unlocked yet',
              body: isMe
                ? 'Watch videos, explore categories, join a watch party — they unlock as you go.'
                : undefined,
              action: isMe ? { label: 'See what is available', act: 'go-achievements' } : undefined,
            })
      }
    </section>

    <section class="section">
      ${sectionHead(isMe ? 'Your playlists' : 'Public playlists')}
      ${
        playlists.length
          ? h`<ul class="pr__playlists">
              ${playlists.map(
                (p) => h`<li>
                  <a class="pr__playlist" href="#/playlist/${p.id}" data-act="nav"
                     data-href="#/playlist/${p.id}">
                    <span class="pr__plthumb">${thumbArt(p.thumb, { fontSize: 16 })}</span>
                    <span class="pr__plname ellipsis">${p.name}</span>
                    <span class="pr__plmeta">
                      ${p.videoCount} video${p.videoCount === 1 ? '' : 's'}
                      ${p.isPublic ? '' : ' • private'}
                    </span>
                  </a>
                </li>`
              )}
            </ul>`
          : emptyState({ icon: 'inbox', title: 'No public playlists' })
      }
    </section>

    ${
      user.showSubscriptions
        ? h`<section class="section">
            ${sectionHead('Subscriptions', { href: '#/subscriptions' })}
            <p class="pr__note">
              Shown on purpose — it is a way for people with similar taste to find each other.
            </p>
            ${
              subs.length
                ? h`<ul class="pr__subs">
                    ${subs.map(
                      (c) => h`<li>
                        <a class="pr__sub" href="#/channel/${c.id}" data-act="nav" data-href="#/channel/${c.id}">
                          ${avatar(c, { size: 'lg' })}
                          <span class="pr__subname ellipsis">${c.name}</span>
                          <span class="pr__submeta">${compact(c.subscriberCount)} subscribers</span>
                        </a>
                      </li>`
                    )}
                  </ul>`
                : emptyState({ icon: 'subscriptions', title: 'Not subscribed to anything yet' })
            }
          </section>`
        : ''
    }

    ${
      isMe && recent.length
        ? h`<section class="section">
            ${sectionHead('Pick up where you left off', { href: '#/history' })}
            ${recent.map((v) => videoRow(v, { large: true }))}
          </section>`
        : ''
    }
  </div>`;
}

function bioBlock() {
  if (editing) {
    return h`<div class="pr__edit">
      <label class="up-field">
        <span class="up-field__label">Bio</span>
        <textarea class="field" id="pr-biotext" rows="3" maxlength="300"
                  placeholder="A line or two about what you watch.">${user.bio || ''}</textarea>
      </label>
      <div class="setting">
        <div><span class="setting__label">Show my subscriptions on my profile</span></div>
        ${toggle(!!user.showSubscriptions, { label: 'Show my subscriptions', act: 'edit-subs' })}
      </div>
      <div class="pr__editactions">
        ${button('Save', { variant: 'primary', act: 'save-profile' })}
        ${button('Cancel', { variant: 'ghost', act: 'toggle-edit' })}
      </div>
    </div>`;
  }
  return user.bio
    ? h`<p class="pr__bio">${user.bio}</p>`
    : h`<p class="pr__bio pr__bio--empty">
        ${isMe ? 'You have not written a bio yet.' : 'No bio.'}
      </p>`;
}

export const actions = {
  'reload-profile': () => location.reload(),
  'go-achievements': () => navigate('#/achievements'),
  message: () => navigate('#/messages'),

  'toggle-edit': () => {
    editing = !editing;
    fill($('#pr-bio'), bioBlock());
  },

  'edit-subs': (_p, _e, el) => {
    const next = el.getAttribute('aria-checked') !== 'true';
    el.setAttribute('aria-checked', String(next));
    user.showSubscriptions = next;
  },

  'save-profile': async () => {
    try {
      user = await api.users.update({
        bio: $('#pr-biotext')?.value || '',
        showSubscriptions: user.showSubscriptions,
      });
      editing = false;
      navigate('#/profile');
      toast('Profile saved.', { kind: 'success' });
    } catch (err) {
      toast(err.message, { kind: 'error' });
    }
  },

  'add-friend': async (_p, _e, el) => {
    try {
      await api.friends.add(user.id, 'search');
      el.textContent = 'Friends';
      el.className = 'btn btn--surface';
      toast('Friend added.', { kind: 'success' });
    } catch (err) {
      toast(err.message, { kind: 'error' });
    }
  },
};

export function unmount() {
  editing = false;
}
