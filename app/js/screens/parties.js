/**
 * Watch parties — the list. Which parties are running, and a way to start one.
 */

import { api, on } from '../services/index.js';
import { h, mount as fill, $, compact, duration, timeAgo } from '../core/dom.js';
import { icon } from '../core/icons.js';
import {
  avatar,
  avatarGroup,
  thumbArt,
  button,
  emptyState,
  errorState,
  skeletonRows,
} from '../core/ui.js';
import { navigate } from '../core/router.js';
import { toast, openModal, closeModal } from '../core/overlay.js';

let parties = [];
let disposers = [];

export function title() {
  return 'Watch Party';
}

export async function render() {
  try {
    parties = (await api.parties.list({ limit: 30 })).items;
  } catch (err) {
    return errorState(err, { retryAct: 'reload-parties' });
  }

  return h`<div class="page">
    <div class="page__head">
      <div class="page__heading">
        <span class="page__icon">${icon('watchParty')}</span>
        <div>
          <h1 class="page__title">Watch Party</h1>
          <p class="page__lede">
            Up to 30 people on one video, in sync. Everyone keeps their own captions, quality and
            filters.
          </p>
        </div>
      </div>
      ${button('Start a party', { variant: 'primary', act: 'start', iconName: 'plus' })}
    </div>
    <div id="pl-list">${list()}</div>
  </div>`;
}

function list() {
  if (!parties.length) {
    return emptyState({
      icon: 'watchParty',
      title: 'No parties running',
      body: 'Start one from any video, or pick a video here and invite your friends.',
      action: { label: 'Start a party', act: 'start' },
    });
  }
  return h`<ul class="pl-list">
    ${parties.map((p) => {
      const host = p.participants.find((x) => x.isHost);
      const full = p.participants.length >= p.participantLimit;
      return h`<li class="pl-card">
        <a class="pl-card__thumb" href="#/party/${p.id}" data-act="nav" data-href="#/party/${p.id}">
          ${thumbArt(p.video?.thumb, { fontSize: 20 })}
          <span class="badge badge--party pl-card__live">Live</span>
          <span class="vcard__dur">${duration(p.video?.durationSec || 0)}</span>
        </a>
        <div class="pl-card__body">
          <h2 class="pl-card__name">${p.name}</h2>
          <p class="pl-card__video">${p.video?.title || ''}</p>
          <p class="pl-card__meta">
            Hosted by ${host?.user?.displayName || 'a friend'} • started ${timeAgo(p.startedAt)}
          </p>
          <div class="pl-card__who">
            ${avatarGroup(p.participants.map((x) => x.user).filter(Boolean), { max: 5, size: 'sm' })}
            <span class="pl-card__count">
              ${p.participants.length} of ${p.participantLimit} people
            </span>
          </div>
        </div>
        <div class="pl-card__actions">
          ${
            full
              ? button('Party full', { variant: 'surface', disabled: true })
              : button('Join', { variant: 'primary', act: 'join', id: p.id, iconName: 'play' })
          }
        </div>
      </li>`;
    })}
  </ul>`;
}

async function refresh() {
  try {
    parties = (await api.parties.list({ limit: 30 })).items;
    const host = $('#pl-list');
    if (host) fill(host, list());
  } catch {
    /* keep what is on screen */
  }
}

export const actions = {
  'reload-parties': () => navigate('#/parties'),
  join: ({ id }) => navigate(`#/party/${id}`),

  start: async () => {
    try {
      const page = await api.videos.list({ limit: 40 });
      if (!page.items.length) {
        toast('Upload a video first, or turn on demo content in Settings.', {
          kind: 'error',
          duration: 5000,
        });
        return;
      }
      openModal({
        title: 'Start a watch party',
        wide: true,
        body: h`<p class="fr-add__hint">Pick what everyone watches. You can invite friends once it starts.</p>
          <ul class="mp__picker">
            ${page.items.map(
              (v) => h`<li>
                <button type="button" class="vrow vrow--lg" data-act="do-start" data-id="${v.id}">
                  <span class="vrow__thumb">${thumbArt(v.thumb, { fontSize: 16 })}</span>
                  <span class="vrow__body">
                    <span class="vrow__title clamp-2">${v.title}</span>
                    <span class="vrow__meta">${v.channel?.name || ''} • ${compact(v.viewCount)} views</span>
                  </span>
                </button>
              </li>`
            )}
          </ul>`,
      });
    } catch (err) {
      toast(err.message, { kind: 'error' });
    }
  },

  'do-start': async ({ id }) => {
    closeModal();
    try {
      const party = await api.parties.create({ videoId: id });
      navigate(`#/party/${party.id}`);
    } catch (err) {
      toast(err.message, { kind: 'error' });
    }
  },
};

export async function mount() {
  disposers.push(on('presence', refresh));
}

export function unmount() {
  disposers.forEach((d) => d());
  disposers = [];
}
