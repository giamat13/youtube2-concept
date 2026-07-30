/**
 * Watch page.
 *
 * The player with reactions on the timeline, per-video filters, the category
 * badge, and the up-next column. Reactions are the friendship feature here:
 * you leave a note or emoji at a moment, and friends find it at that exact
 * point later.
 */

import { api, on } from '../services/index.js';
import { h, raw, mount as fill, $, $$, compact, duration, timeAgo, viewsAndAge } from '../core/dom.js';
import { icon } from '../core/icons.js';
import {
  avatar,
  videoRow,
  button,
  iconButton,
  categoryBadge,
  emptyState,
  errorState,
  skeletonRows,
} from '../core/ui.js';
import { getCategory } from '../core/catalog.js';
import { createPlayer } from '../core/player.js';
import { navigate } from '../core/router.js';
import { state } from '../core/state.js';
import { toast, openModal, closeModal } from '../core/overlay.js';

let player = null;
let detach = null;
let disposers = [];
let video = null;
let reactions = [];
let related = [];
let progressTimer = 0;
let pendingReactAt = 0;

export function title() {
  return video?.title || 'Watch';
}

/* ------------------------------------------------------------------ */

export async function render(params) {
  try {
    video = await api.videos.get(params.id);
  } catch (err) {
    return errorState(err, { retryAct: 'reload-watch' });
  }

  const [rx, rel] = await Promise.all([
    api.reactions.forVideo(video.id).catch(() => ({ items: [] })),
    api.videos.related(video.id, { limit: 12 }).catch(() => ({ items: [] })),
  ]);
  reactions = rx.items;
  related = rel.items;

  const prefs = state.prefs || {};
  player = createPlayer({
    video,
    reactions,
    settings: {
      captions: prefs.captionsOn,
      quality: prefs.quality,
      filter: prefs.defaultFilter,
    },
    onTime: (t) => {
      // Persist resume position, but not on every frame.
      if (!progressTimer) {
        progressTimer = setTimeout(() => {
          progressTimer = 0;
          api.videos.recordProgress(video.id, player.position);
          api.presence.setMyActivity({
            videoId: video.id,
            status: player.playing ? 'watching' : 'paused',
            positionSec: player.position,
          });
        }, 4000);
      }
      void t;
    },
  });

  const cat = getCategory(video.categoryId);

  return h`<div class="watch">
    <div class="watch__main">
      ${player.html()}
      <div id="watch-sheet"></div>

      <h1 class="watch__title">${video.title}</h1>

      <div class="watch__chanrow">
        <a class="watch__chan" href="#/channel/${video.channelId}" data-act="nav"
           data-href="#/channel/${video.channelId}">
          ${avatar(video.channel, { size: 'lg' })}
          <span class="watch__chanmeta">
            <span class="watch__channame">${video.channel?.name || ''}</span>
            <span class="watch__chansubs">${compact(video.channel?.subscriberCount || 0)} subscribers</span>
          </span>
        </a>
        ${button(video.channel?.isSubscribed ? 'Subscribed' : 'Subscribe', {
          variant: video.channel?.isSubscribed ? 'surface' : 'primary',
          act: 'toggle-sub',
          id: video.channelId,
          iconName: video.channel?.isSubscribed ? 'check' : undefined,
        })}

        <span class="watch__spacer"></span>

        <div class="watch__actions">
          <div class="watch__votes">
            <button type="button" class="watch__vote" data-act="like"
                    aria-pressed="${video.isLiked ? 'true' : 'false'}"
                    aria-label="Like this video">
              ${icon('thumbUp')}<span id="watch-likes">${compact(video.likeCount)}</span>
            </button>
            <span class="watch__votesep"></span>
            <button type="button" class="watch__vote" data-act="dislike" aria-label="Dislike this video">
              ${icon('thumbDown')}<span>${compact(video.dislikeCount)}</span>
            </button>
          </div>
          ${button('React', { variant: 'surface', act: 'open-react', iconName: 'emoji' })}
          ${button('Watch party', { variant: 'surface', act: 'start-party', iconName: 'watchParty' })}
          ${button(video.isSaved ? 'Saved' : 'Save', {
            variant: 'surface',
            act: 'save',
            iconName: 'save',
          })}
          ${button('Share', { variant: 'surface', act: 'share', iconName: 'share' })}
          ${iconButton('more', { label: 'More actions', act: 'more' })}
        </div>
      </div>

      <div class="watch__desc">
        <div class="watch__descmeta">
          <span class="watch__views">${compact(video.viewCount)} views</span>
          <span>${timeAgo(video.publishedAt)}</span>
          ${
            cat
              ? h`<a class="watch__cat" href="#/" data-act="nav" data-href="#/"
                   title="Category: ${cat.name}">
                  <span class="watch__catbadge" style="--cat: var(${cat.colorToken})">${cat.emoji}</span>
                  ${cat.name}
                </a>`
              : ''
          }
          ${video.isExclusive ? h`<span class="badge badge--brand">YouTube 2 Exclusive</span>` : ''}
        </div>
        <p class="watch__descbody">${video.description || 'No description.'}</p>
      </div>

      <section class="watch__reactions" id="watch-reactions">${reactionList()}</section>
    </div>

    <aside class="watch__side">
      <div class="watch__sidehead">
        <h2 class="section__title section__title--plain">Up next</h2>
      </div>
      <div id="watch-related">
        ${
          related.length
            ? related.map((v) => videoRow(v, { large: true }))
            : emptyState({ icon: 'video', title: 'Nothing up next yet' })
        }
      </div>
    </aside>
  </div>`;
}

/* ------------------------------------------------------------------ */

function reactionList() {
  return h`<div class="section__head">
      <h2 class="section__title section__title--plain">
        ${reactions.length} reaction${reactions.length === 1 ? '' : 's'} on this timeline
      </h2>
    </div>
    ${
      reactions.length
        ? h`<ul class="rx-list">
            ${[...reactions]
              .sort((a, b) => a.atSec - b.atSec)
              .map(
                (r) => h`<li class="rx">
                  ${avatar(r.author, { size: 'md' })}
                  <div class="rx__body">
                    <p class="rx__head">
                      <span class="rx__who">${r.author?.displayName || 'A friend'}</span>
                      <button type="button" class="rx__at" data-act="seek-reaction" data-at="${r.atSec}"
                              aria-label="Jump to ${duration(r.atSec)}">${duration(r.atSec)}</button>
                      <span class="rx__when">${timeAgo(r.createdAt)}</span>
                    </p>
                    <p class="rx__note">
                      <span class="rx__emoji" aria-hidden="true">${r.emoji}</span>
                      ${r.note || ''}
                    </p>
                  </div>
                  ${
                    r.authorId === state.me?.id
                      ? iconButton('trash', {
                          label: 'Delete your reaction',
                          act: 'delete-reaction',
                          id: r.id,
                        })
                      : ''
                  }
                </li>`
              )}
          </ul>`
        : emptyState({
            icon: 'emoji',
            title: 'No reactions here yet',
            body: 'Hit React to leave a note or an emoji at the exact moment you are watching. Friends find it at that point in the timeline.',
            action: { label: 'Leave the first one', act: 'open-react' },
          })
    }`;
}

const EMOJI = ['😂', '😮', '🔥', '💀', '👍', '😭', '🤣', '👀', '❤️', '🤔', '🙌', '😱'];
let chosenEmoji = EMOJI[0];

function reactModal() {
  return h`<div class="rx-form">
    <p class="rx-form__at">
      Pinned at <strong>${duration(pendingReactAt)}</strong>
      <button type="button" class="rx-form__nudge" data-act="nudge-react" data-by="-1"
              aria-label="One second earlier">−1s</button>
      <button type="button" class="rx-form__nudge" data-act="nudge-react" data-by="1"
              aria-label="One second later">+1s</button>
    </p>
    <div class="rx-form__emoji" role="radiogroup" aria-label="Reaction emoji">
      ${EMOJI.map(
        (e) => h`<button type="button" class="rx-form__pick" role="radio"
          aria-checked="${e === chosenEmoji ? 'true' : 'false'}"
          data-act="pick-emoji" data-emoji="${e}">${e}</button>`
      )}
    </div>
    <label class="up-field">
      <span class="up-field__label">Note (optional)</span>
      <input class="field" id="rx-note" maxlength="140" placeholder="What happens here?">
    </label>
  </div>`;
}

/* ------------------------------------------------------------------ */

export const actions = {
  'reload-watch': () => location.reload(),

  'player-toggle': () => player?.toggle(),
  'player-mute': () => player?.toggleMute(),
  'player-back10': () => player?.back10(),
  'player-cc': () => player?.toggleCaptions(),
  'player-theater': () => player?.toggleTheater(),
  'player-full': () => player?.fullscreen(),

  'open-filters': () => {
    const host = $('#watch-sheet');
    if (!host) return;
    fill(host, host.innerHTML.includes('Video filters') ? '' : player.filterMenu());
  },
  'open-quality': () => {
    const host = $('#watch-sheet');
    if (!host) return;
    fill(host, host.innerHTML.includes('Quality') ? '' : player.qualityMenu());
  },
  'set-player-filter': ({ id }) => {
    player.setFilter(id);
    $$('#player-sheet .chip').forEach((el) =>
      el.setAttribute('aria-checked', String(el.dataset.id === id))
    );
  },
  'set-player-quality': ({ id }) => {
    player.setQuality(id);
    $$('#player-sheet .chip').forEach((el) =>
      el.setAttribute('aria-checked', String(el.dataset.id === id))
    );
  },

  'seek-reaction': ({ at }) => {
    player?.seek(Number(at));
    $('#player')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  },

  'open-react': () => {
    pendingReactAt = Math.round(player?.position || 0);
    chosenEmoji = EMOJI[0];
    openModal({
      title: 'Leave a reaction',
      body: reactModal(),
      actions: h`${button('Cancel', { variant: 'ghost', act: 'close-modal' })}
        ${button('Pin it', { variant: 'primary', act: 'save-reaction' })}`,
    });
  },

  'pick-emoji': ({ emoji }) => {
    chosenEmoji = emoji;
    $$('.rx-form__pick').forEach((el) =>
      el.setAttribute('aria-checked', String(el.dataset.emoji === emoji))
    );
  },

  'nudge-react': ({ by }) => {
    pendingReactAt = Math.max(0, pendingReactAt + Number(by));
    const strong = $('.rx-form__at strong');
    if (strong) strong.textContent = duration(pendingReactAt);
  },

  'save-reaction': async () => {
    try {
      const reaction = await api.reactions.create({
        videoId: video.id,
        atSec: pendingReactAt,
        emoji: chosenEmoji,
        note: $('#rx-note')?.value || '',
      });
      reactions.push(reaction);
      player.addReaction(reaction);
      fill($('#watch-reactions'), reactionList());
      closeModal();
      toast(`Pinned at ${duration(reaction.atSec)}.`, { kind: 'success' });
    } catch (err) {
      toast(err.message, { kind: 'error' });
    }
  },

  'delete-reaction': async ({ id }) => {
    try {
      await api.reactions.remove(id);
      reactions = reactions.filter((r) => r.id !== id);
      player.setReactions(reactions);
      fill($('#watch-reactions'), reactionList());
    } catch (err) {
      toast(err.message, { kind: 'error' });
    }
  },

  'toggle-sub': async ({ id }, _e, el) => {
    try {
      const next = !video.channel?.isSubscribed;
      const ch = await api.channels.setSubscribed(id, next);
      video.channel = ch;
      el.textContent = ch.isSubscribed ? 'Subscribed' : 'Subscribe';
      el.className = `btn btn--${ch.isSubscribed ? 'surface' : 'primary'}`;
    } catch (err) {
      toast(err.message, { kind: 'error' });
    }
  },

  like: async (_p, _e, el) => {
    const next = !video.isLiked;
    video = await api.videos.setLiked(video.id, next);
    el.setAttribute('aria-pressed', String(video.isLiked));
    const n = $('#watch-likes');
    if (n) n.textContent = compact(video.likeCount);
  },

  dislike: () => toast('Noted.'),

  save: async (_p, _e, el) => {
    video = await api.videos.setSaved(video.id, !video.isSaved);
    el.textContent = video.isSaved ? 'Saved' : 'Save';
    toast(video.isSaved ? 'Saved to your library.' : 'Removed from your library.');
  },

  share: async () => {
    const url = `${location.origin}${location.pathname}#/watch/${video.id}`;
    try {
      await navigator.clipboard.writeText(url);
      toast('Link copied.', { kind: 'success' });
    } catch {
      openModal({ title: 'Share', body: h`<p class="rx-form__at">${url}</p>` });
    }
  },

  more: () =>
    openModal({
      title: video.title,
      body: h`<dl class="up-facts">
        <div><dt>Category</dt><dd>${getCategory(video.categoryId)?.name || '—'}</dd></div>
        <div><dt>Length</dt><dd>${duration(video.durationSec)}</dd></div>
        <div><dt>Published</dt><dd>${timeAgo(video.publishedAt)}</dd></div>
        <div><dt>Exclusive</dt><dd>${video.isExclusive ? 'YouTube 2 exclusive' : 'Ported from YouTube 1'}</dd></div>
        ${video.fileName ? h`<div><dt>File</dt><dd>${video.fileName}</dd></div>` : ''}
      </dl>`,
    }),

  'start-party': async () => {
    try {
      const party = await api.parties.create({ videoId: video.id, name: video.title });
      navigate(`#/party/${party.id}`);
    } catch (err) {
      toast(err.message, { kind: 'error' });
    }
  },
};

/* ------------------------------------------------------------------ */

export async function mount(root) {
  detach = player.attach(root);
  if (video.progressSec) player.seek(video.progressSec, { silent: true });
  await api.videos.recordView(video.id);
  await api.presence.setMyActivity({ videoId: video.id, status: 'watching' });

  // Reactions can land while you are watching.
  disposers.push(
    on(`reactions:${video.id}`, (evt) => {
      if (evt.type === 'created' && evt.reaction.authorId !== state.me?.id) {
        reactions.push(evt.reaction);
        player.addReaction(evt.reaction);
        fill($('#watch-reactions'), reactionList());
      }
    })
  );
}

export function unmount() {
  detach?.();
  detach = null;
  clearTimeout(progressTimer);
  progressTimer = 0;
  if (player && video) api.videos.recordProgress(video.id, player.position);
  api.presence.setMyActivity({ videoId: null, status: 'online' });
  disposers.forEach((d) => d());
  disposers = [];
  player = null;
}
