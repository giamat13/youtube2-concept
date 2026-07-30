/**
 * Library routes — Subscriptions, Liked, History, Shorts, Downloads, Playlists.
 *
 * One module because they are the same shape: a titled grid over a filtered
 * list. Each has an honest empty state rather than a stub page.
 */

import { api, on } from '../services/index.js';
import { h, mount as fill, $, compact, duration, timeAgo } from '../core/dom.js';
import { icon } from '../core/icons.js';
import {
  videoCard,
  videoRow,
  avatar,
  thumbArt,
  button,
  sectionHead,
  emptyState,
  errorState,
} from '../core/ui.js';
import { navigate } from '../core/router.js';
import { state } from '../core/state.js';
import { toast } from '../core/overlay.js';

const VIEWS = {
  '/subscriptions': {
    title: 'Subscriptions',
    icon: 'subscriptions',
    lede: 'The latest from every channel you follow.',
    empty: {
      title: 'You are not subscribed to anything',
      body: 'Subscribe to a channel and its new videos land here.',
    },
  },
  '/liked': {
    title: 'Liked Videos',
    icon: 'thumbUp',
    lede: 'Everything you gave a thumbs up.',
    empty: { title: 'No liked videos yet', body: 'Like a video and it shows up here.' },
  },
  '/history': {
    title: 'History',
    icon: 'history',
    lede: 'What you have watched, most recent first.',
    empty: { title: 'Nothing watched yet', body: 'Videos you start appear here so you can resume.' },
  },
  '/shorts': {
    title: 'Shorts',
    icon: 'shorts',
    lede: 'Short vertical videos.',
    empty: {
      title: 'No shorts yet',
      body: 'Anything under a minute is treated as a short. Upload one and it lands here.',
    },
  },
  '/downloads': {
    title: 'Downloads',
    icon: 'download',
    lede: 'Saved on this device for offline watching.',
    empty: {
      title: 'Nothing downloaded',
      body: 'In this build every uploaded video is already stored locally, so downloading is only meaningful for videos you did not upload.',
    },
  },
  '/playlists': {
    title: 'Playlists',
    icon: 'inbox',
    lede: 'Your collections.',
    empty: { title: 'No playlists yet', body: 'Save videos into a playlist to group them.' },
  },
};

let view = null;
let items = [];
let playlist = null;
let disposers = [];

export function title() {
  if (playlist) return playlist.name;
  return view?.title || 'Library';
}

export async function render(params) {
  const path = location.hash.replace(/^#/, '').split('?')[0];
  playlist = null;

  try {
    if (path.startsWith('/playlist/')) {
      playlist = await api.playlists.get(params.id);
      items = playlist.videos || [];
      view = { title: playlist.name, icon: 'inbox', lede: `${items.length} videos` };
    } else {
      const key = Object.keys(VIEWS).find((k) => path.startsWith(k)) || '/subscriptions';
      view = VIEWS[key];
      items = await loadFor(key);
    }
  } catch (err) {
    return errorState(err, { retryAct: 'reload-lib' });
  }

  return h`<div class="page lib">
    <div class="page__head">
      <div class="page__heading">
        <span class="page__icon">${icon(view.icon)}</span>
        <div>
          <h1 class="page__title">${view.title}</h1>
          <p class="page__lede">${view.lede}</p>
        </div>
      </div>
      ${
        playlist
          ? button('Play all', { variant: 'primary', act: 'play-all', iconName: 'play' })
          : ''
      }
    </div>
    <div id="lib-body">${body(path)}</div>
  </div>`;
}

async function loadFor(key) {
  if (key === '/subscriptions') {
    const subs = (await api.channels.subscriptions({ limit: 50 })).items;
    if (!subs.length) return [];
    const lists = await Promise.all(
      subs.map((c) => api.channels.videos(c.id, { limit: 6 }).then((p) => p.items))
    );
    return lists
      .flat()
      .sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt))
      .slice(0, 40);
  }
  if (key === '/liked') {
    return (await api.videos.list({ limit: 200 })).items.filter((v) => v.isLiked);
  }
  if (key === '/history') {
    return (await api.videos.continueWatching({ limit: 60 })).items;
  }
  if (key === '/shorts') {
    return (await api.videos.list({ limit: 200 })).items.filter((v) => v.durationSec <= 60);
  }
  if (key === '/downloads') {
    return (await api.videos.list({ limit: 200 })).items.filter((v) => v.mediaId);
  }
  if (key === '/playlists') {
    return (await api.playlists.list(state.me?.id)).items;
  }
  return [];
}

function body(path) {
  if (path.startsWith('/playlists')) return playlistGrid();
  if (!items.length) {
    return emptyState({
      icon: view.icon,
      title: view.empty?.title || 'Nothing here yet',
      body: view.empty?.body,
      action: { label: 'Go to Home', act: 'nav', id: '#/' },
    });
  }
  const showProgress = path.startsWith('/history') || !!playlist;
  return h`<div class="vgrid">
    ${items.map((v) => videoCard(v, { showProgress }))}
  </div>`;
}

function playlistGrid() {
  if (!items.length) {
    return emptyState({ icon: 'inbox', title: view.empty.title, body: view.empty.body });
  }
  return h`<ul class="pr__playlists">
    ${items.map(
      (p) => h`<li>
        <a class="pr__playlist" href="#/playlist/${p.id}" data-act="nav" data-href="#/playlist/${p.id}">
          <span class="pr__plthumb">${thumbArt(p.thumb, { fontSize: 16 })}</span>
          <span class="pr__plname ellipsis">${p.name}</span>
          <span class="pr__plmeta">
            ${p.videoCount} video${p.videoCount === 1 ? '' : 's'}${p.isPublic ? '' : ' • private'}
          </span>
        </a>
      </li>`
    )}
  </ul>`;
}

export const actions = {
  'reload-lib': () => location.reload(),
  'play-all': () => {
    const first = items[0];
    if (first) navigate(`#/watch/${first.id}`);
    else toast('This playlist is empty.');
  },
};

export async function mount() {
  disposers.push(
    on('videos', () => {
      navigate(location.hash);
    })
  );
}

export function unmount() {
  disposers.forEach((d) => d());
  disposers = [];
  playlist = null;
}
