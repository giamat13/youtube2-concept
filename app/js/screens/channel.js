/**
 * Channel — the creator surface.
 *
 * Separate from the Profile on purpose: this is where uploads live. Every video
 * from YouTube 1 is ported here; the ones made for YouTube 2 carry an exclusive
 * marker and get their own tab.
 */

import { api, on } from '../services/index.js';
import { h, mount as fill, $, $$, compact, timeAgo } from '../core/dom.js';
import { icon } from '../core/icons.js';
import {
  avatar,
  videoCard,
  thumbArt,
  button,
  tabs,
  sectionHead,
  emptyState,
  errorState,
  skeletonCards,
} from '../core/ui.js';
import { navigate } from '../core/router.js';
import { state } from '../core/state.js';
import { toast } from '../core/overlay.js';

const TABS = [
  { id: 'videos', label: 'Videos' },
  { id: 'exclusives', label: 'Exclusives' },
  { id: 'playlists', label: 'Playlists' },
  { id: 'about', label: 'About' },
];

let channel = null;
let tab = 'videos';
let videos = [];
let exclusives = [];
let playlists = [];
let sort = 'newest';
let isMine = false;
let disposers = [];

export function title() {
  return channel?.name || 'Channel';
}

export async function render(params) {
  try {
    if (params.id === 'me') {
      const me = await api.users.me();
      if (!me.channelId) return noChannel();
      channel = await api.channels.get(me.channelId);
    } else {
      channel = await api.channels.get(params.id);
    }
    isMine = channel.id === state.me?.channelId;
    const [all, exc, pl] = await Promise.all([
      api.channels.videos(channel.id, { limit: 60 }),
      api.videos.list({ channelId: channel.id, exclusiveOnly: true, limit: 60 }),
      api.playlists.list(state.me?.id, { publicOnly: !isMine }),
    ]);
    videos = all.items;
    exclusives = exc.items;
    playlists = isMine ? pl.items : [];
  } catch (err) {
    return errorState(err, { retryAct: 'reload-channel' });
  }

  return h`<div class="page ch">
    <div class="ch__banner">
      ${channel.banner ? thumbArt(channel.banner, { fontSize: 34 }) : h`<div class="ch__bannerflat"></div>`}
    </div>

    <header class="ch__head">
      ${avatar(channel, { size: '2xl' })}
      <div class="ch__id">
        <h1 class="ch__name">${channel.name}</h1>
        <p class="ch__meta">
          ${channel.handle} • ${compact(channel.subscriberCount)} subscribers •
          ${compact(channel.videoCount)} videos
        </p>
        <p class="ch__desc clamp-2" id="ch-desc">${channel.description || 'No description.'}</p>
        ${
          (channel.description || '').length > 110
            ? h`<button type="button" class="ch__more" data-act="expand-desc">more</button>`
            : ''
        }
      </div>
      <div class="ch__actions">
        ${
          isMine
            ? button('Upload a video', { variant: 'primary', act: 'nav', iconName: 'upload', extra: 'data-href="#/upload"' })
            : button(channel.isSubscribed ? 'Subscribed' : 'Subscribe', {
                variant: channel.isSubscribed ? 'surface' : 'primary',
                act: 'toggle-sub',
                iconName: channel.isSubscribed ? 'check' : undefined,
              })
        }
        ${
          channel.clubId
            ? h`<div class="ch__club">
                ${button('Channel Club', {
                  variant: 'outline',
                  act: 'nav',
                  iconName: 'clubs',
                  extra: `data-href="#/club/${channel.clubId}"`,
                })}
                ${button('Bounty Board', {
                  variant: 'ghost',
                  act: 'nav',
                  iconName: 'target',
                  extra: `data-href="#/club/${channel.clubId}/bounties"`,
                })}
                <p class="ch__clubnote">
                  The club is the public group chat for this channel's viewers. Free to join.
                </p>
              </div>`
            : ''
        }
      </div>
    </header>

    ${tabs(TABS, tab)}
    <div id="ch-panel">${panel()}</div>
  </div>`;
}

function noChannel() {
  return h`<div class="page">
    ${emptyState({
      icon: 'video',
      title: 'You do not have a channel yet',
      body: 'A channel is where your uploads live. This build creates one with your account, so if you are seeing this, something went wrong loading it.',
      action: { label: 'Reload', act: 'reload-channel' },
    })}
  </div>`;
}

function panel() {
  if (tab === 'about') return about();
  if (tab === 'playlists') return playlistPanel();
  const list = tab === 'exclusives' ? exclusives : sorted(videos);
  if (!list.length) {
    return emptyState({
      icon: 'video',
      title: tab === 'exclusives' ? 'No YouTube 2 exclusives yet' : 'No videos yet',
      body:
        tab === 'exclusives'
          ? 'Videos made for YouTube 2 rather than ported from YouTube 1 show up here.'
          : isMine
            ? 'Upload something and it appears here immediately.'
            : 'This channel has not published anything.',
      action: isMine ? { label: 'Upload a video', act: 'nav', id: '#/upload' } : undefined,
    });
  }
  return h`${
    tab === 'videos'
      ? h`<div class="ch__sort">
          <span class="ch__sortlabel">Sort by</span>
          <div class="segmented" role="group" aria-label="Sort videos">
            ${[
              { id: 'newest', label: 'Newest' },
              { id: 'popular', label: 'Popular' },
            ].map(
              (s) => h`<button type="button" class="segmented__item"
                aria-pressed="${sort === s.id ? 'true' : 'false'}"
                data-act="set-sort" data-id="${s.id}">${s.label}</button>`
            )}
          </div>
        </div>`
      : ''
  }
  <div class="vgrid">${list.map((v) => videoCard(v))}</div>`;
}

const sorted = (list) =>
  sort === 'popular'
    ? [...list].sort((a, b) => b.viewCount - a.viewCount)
    : [...list].sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));

function playlistPanel() {
  if (!playlists.length) {
    return emptyState({
      icon: 'inbox',
      title: 'No playlists',
      body: 'Playlists you make and mark public appear here.',
    });
  }
  return h`<ul class="pr__playlists">
    ${playlists.map(
      (p) => h`<li>
        <a class="pr__playlist" href="#/playlist/${p.id}" data-act="nav" data-href="#/playlist/${p.id}">
          <span class="pr__plthumb">${thumbArt(p.thumb, { fontSize: 16 })}</span>
          <span class="pr__plname ellipsis">${p.name}</span>
          <span class="pr__plmeta">${p.videoCount} videos${p.isPublic ? '' : ' • private'}</span>
        </a>
      </li>`
    )}
  </ul>`;
}

function about() {
  const totalViews = videos.reduce((n, v) => n + (v.viewCount || 0), 0);
  return h`<div class="ch__about">
    <p class="ch__aboutdesc">${channel.description || 'No description.'}</p>
    <dl class="ch__stats">
      <div class="stat">
        <span class="stat__value">${compact(channel.subscriberCount)}</span>
        <span class="stat__label">Subscribers</span>
      </div>
      <div class="stat">
        <span class="stat__value">${compact(totalViews)}</span>
        <span class="stat__label">Total views</span>
      </div>
      <div class="stat">
        <span class="stat__value">${compact(channel.videoCount)}</span>
        <span class="stat__label">Videos</span>
      </div>
      <div class="stat">
        <span class="stat__value">${exclusives.length}</span>
        <span class="stat__label">YouTube 2 exclusives</span>
      </div>
      <div class="stat">
        <span class="stat__value">${timeAgo(channel.joinedAt)}</span>
        <span class="stat__label">Joined</span>
      </div>
    </dl>
  </div>`;
}

export const actions = {
  'reload-channel': () => location.reload(),

  'select-tab': ({ id }) => {
    tab = id;
    $$('.tabs__item').forEach((el) =>
      el.setAttribute('aria-selected', String(el.dataset.id === id))
    );
    fill($('#ch-panel'), panel());
  },

  'set-sort': ({ id }) => {
    sort = id;
    fill($('#ch-panel'), panel());
  },

  'expand-desc': (_p, _e, el) => {
    $('#ch-desc')?.classList.toggle('clamp-2');
    el.textContent = $('#ch-desc')?.classList.contains('clamp-2') ? 'more' : 'less';
  },

  'toggle-sub': async (_p, _e, el) => {
    try {
      channel = await api.channels.setSubscribed(channel.id, !channel.isSubscribed);
      el.innerHTML = channel.isSubscribed
        ? `${icon('check').html}Subscribed`
        : 'Subscribe';
      el.className = `btn btn--${channel.isSubscribed ? 'surface' : 'primary'}`;
      const meta = $('.ch__meta');
      if (meta) {
        meta.textContent = `${channel.handle} • ${compact(channel.subscriberCount)} subscribers • ${compact(channel.videoCount)} videos`;
      }
    } catch (err) {
      toast(err.message, { kind: 'error' });
    }
  },
};

export async function mount() {
  disposers.push(
    on('videos', async () => {
      if (!channel) return;
      videos = (await api.channels.videos(channel.id, { limit: 60 })).items;
      fill($('#ch-panel'), panel());
    })
  );
}

export function unmount() {
  disposers.forEach((d) => d());
  disposers = [];
  tab = 'videos';
  sort = 'newest';
}
