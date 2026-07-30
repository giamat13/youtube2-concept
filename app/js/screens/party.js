/**
 * Watch Party.
 *
 * Up to 30 people on one video. Playback position is shared; everything about
 * how you personally watch it — captions, quality, filter, volume — is yours
 * alone and is never broadcast. That split is the whole point of the feature, so
 * the settings panel says so out loud.
 */

import { api, on } from '../services/index.js';
import { h, raw, mount as fill, $, $$, compact, duration, clockTime, timeAgo } from '../core/dom.js';
import { icon } from '../core/icons.js';
import {
  avatar,
  avatarGroup,
  videoRow,
  button,
  iconButton,
  toggle,
  emptyState,
  errorState,
} from '../core/ui.js';
import { createPlayer } from '../core/player.js';
import { navigate } from '../core/router.js';
import { state } from '../core/state.js';
import { toast, openModal, closeModal } from '../core/overlay.js';

let party = null;
let player = null;
let detach = null;
let chat = [];
let local = null;
let disposers = [];
let syncing = false;

const REACTIONS = ['😂', '😮', '😢', '🔥', '👍'];

export function title() {
  return party?.name || 'Watch Party';
}

/* ------------------------------------------------------------------ */

export async function render(params) {
  try {
    party = await api.parties.get(params.id);
    [chat, local] = await Promise.all([
      api.parties.chat(party.id).then((p) => p.items),
      api.parties.getLocalSettings(party.id),
    ]);
  } catch (err) {
    return errorState(err, { retryAct: 'reload-party' });
  }

  const iAmIn = party.participants.some((p) => p.userId === state.me?.id);
  if (!iAmIn) {
    try {
      party = await api.parties.join(party.id);
    } catch (err) {
      return errorState(err, { retryAct: 'reload-party' });
    }
  }

  player = createPlayer({
    video: party.video,
    party: true,
    settings: local,
    onSeek: (seconds) => {
      if (syncing) return;
      api.parties.setPlayback(party.id, { positionSec: seconds });
    },
    onPlayState: (playing) => {
      if (syncing) return;
      api.parties.setPlayback(party.id, { playing });
    },
  });

  const host = party.participants.find((p) => p.isHost);

  return h`<div class="pty">
    <header class="pty__head">
      <div class="pty__headtop">
        <h1 class="pty__name">${party.name}</h1>
        ${avatarGroup(
          party.participants.map((p) => p.user).filter(Boolean),
          { max: 4 }
        )}
        <span class="pty__count" id="pty-count">
          ${party.participants.length} people watching
        </span>
      </div>
      <div class="pty__headbottom">
        <span class="badge badge--party pty__badge">Watch Party</span>
        <span class="pty__host">Hosted by <strong>${host?.user?.displayName || 'a friend'}</strong></span>
        ${button('Invite Friends', { variant: 'outline', act: 'invite' })}
        ${iconButton('more', { label: 'Party options', act: 'party-menu' })}
      </div>
    </header>

    <div class="pty__stage">
      ${player.html()}
      <div id="pty-sheet"></div>

      <h2 class="watch__title">${party.video?.title || ''}</h2>

      <div class="watch__chanrow">
        <a class="watch__chan" href="#/channel/${party.video?.channelId}" data-act="nav"
           data-href="#/channel/${party.video?.channelId}">
          ${avatar(party.video?.channel, { size: 'lg' })}
          <span class="watch__chanmeta">
            <span class="watch__channame">${party.video?.channel?.name || ''}</span>
            <span class="watch__chansubs">
              ${compact(party.video?.channel?.subscriberCount || 0)} subscribers
            </span>
          </span>
        </a>
        ${button(party.video?.channel?.isSubscribed ? 'Subscribed' : 'Subscribe', {
          variant: party.video?.channel?.isSubscribed ? 'surface' : 'primary',
          act: 'toggle-sub',
          id: party.video?.channelId,
        })}
        <span class="watch__spacer"></span>
        <div class="watch__actions">
          <div class="watch__votes">
            <button type="button" class="watch__vote" data-act="like" aria-label="Like">
              ${icon('thumbUp')}<span>${compact(party.video?.likeCount || 0)}</span>
            </button>
            <span class="watch__votesep"></span>
            <button type="button" class="watch__vote" data-act="dislike" aria-label="Dislike">
              ${icon('thumbDown')}<span>${compact(party.video?.dislikeCount || 0)}</span>
            </button>
          </div>
          ${button('Save', { variant: 'surface', act: 'noop', iconName: 'save' })}
          ${button('Share', { variant: 'surface', act: 'share', iconName: 'share' })}
        </div>
      </div>

      <div class="watch__desc">
        <div class="watch__descmeta">
          <span class="watch__views">${compact(party.video?.viewCount || 0)} views</span>
          <span>${party.video ? timeAgo(party.video.publishedAt) : ''}</span>
        </div>
        <p class="watch__descbody">${party.video?.description || 'No description.'}</p>
      </div>
    </div>

    <aside class="pty__people">
      <section class="panel" id="pty-panel">
        <div class="panel__head">
          <h2 class="panel__title">Watch Party</h2>
          <button type="button" class="btn btn--icon panel__collapse" data-act="collapse-people"
                  aria-label="Collapse participants">${icon('chevronDown')}</button>
        </div>
        <div class="panel__body panel__body--flush">
          <div class="pty__tiles" id="pty-tiles">${tiles()}</div>
        </div>
        <div class="panel__foot">
          <div class="pty__emotes">
            ${REACTIONS.map(
              (e) => h`<button type="button" class="pty__emote" data-act="emote" data-emoji="${e}"
                aria-label="React with ${e}">${e}</button>`
            )}
            <button type="button" class="pty__emote pty__emote--more" data-act="more-emotes"
                    aria-label="More reactions">${icon('plus')}</button>
          </div>
        </div>
      </section>
    </aside>

    <aside class="pty__side">
      <section class="panel">
        <div class="panel__head">
          <h2 class="panel__title">Party Settings</h2>
        </div>
        <div class="panel__body">
          <p class="pty__yours">
            ${icon('info')} These are yours only. Nobody else's picture or sound changes.
          </p>
          ${deviceRow('camera', 'Camera')}
          ${deviceRow('microphone', 'Microphone')}
          <button type="button" class="pty__setting pty__setting--link" data-act="more-settings">
            <span class="pty__settinglabel">More Settings</span>
            ${icon('chevronRight')}
          </button>
        </div>
      </section>

      <section class="panel pty__chat">
        <div class="panel__head">
          <h2 class="panel__title">Chat</h2>
        </div>
        <div class="panel__body panel__body--flush">
          <div class="pty__chatlog" id="pty-chatlog" role="log" aria-live="polite">
            ${chatLog()}
          </div>
        </div>
        <div class="panel__foot">
          <form class="pty__composer" data-act="send-chat">
            <input id="pty-input" placeholder="Say Something" autocomplete="off"
                   aria-label="Message the party">
            <button type="button" class="pty__chattool" data-act="chat-emoji" aria-label="Emoji">
              ${icon('emoji')}
            </button>
            <button type="submit" class="pty__chattool" aria-label="Send">${icon('send')}</button>
          </form>
        </div>
      </section>
    </aside>

    <div class="pty__floats" id="pty-floats" aria-hidden="true"></div>
  </div>`;
}

/* ------------------------------------------------------------------ */

function tiles() {
  return h`${party.participants.map((p) => {
    const isMe = p.userId === state.me?.id;
    return h`<div class="pty__tile ${p.isHost ? 'is-host' : ''}">
      <div class="pty__tileart">
        ${
          p.cameraOn
            ? h`<span class="pty__cam">${avatar(p.user, { size: 'xl' })}</span>`
            : h`<span class="pty__camoff">${avatar(p.user, { size: 'lg' })}</span>`
        }
      </div>
      ${p.isHost ? h`<span class="pty__hosttag">Host</span>` : ''}
      <span class="pty__tilename ellipsis">
        ${p.user?.displayName || 'Guest'}${isMe ? ' (you)' : ''}
      </span>
      ${
        !p.micOn
          ? h`<span class="pty__muted" title="Muted" aria-label="Muted">${icon('volumeOff')}</span>`
          : ''
      }
    </div>`;
  })}`;
}

function deviceRow(kind, label) {
  const self = party.participants.find((p) => p.userId === state.me?.id);
  const isOn = kind === 'camera' ? !!self?.cameraOn : !!self?.micOn;
  return h`<div class="pty__setting">
    <span class="pty__settingicon ${isOn ? 'is-on' : ''}">
      ${icon(kind === 'camera' ? 'camera' : 'mic')}
    </span>
    <span class="pty__settinglabel">${label}</span>
    <button type="button" class="pty__settingvalue" data-act="toggle-device" data-kind="${kind}"
            aria-pressed="${isOn ? 'true' : 'false'}">
      ${isOn ? 'On' : 'Off'} ${icon('chevronRight')}
    </button>
  </div>`;
}

function chatLog() {
  if (!chat.length) {
    return h`<p class="pty__chatempty">Nothing said yet.</p>`;
  }
  return h`${chat.map(
    (m) => h`<div class="pty__msg">
      ${avatar(m.author, { size: 'sm' })}
      <span class="pty__msgwho">${m.author?.displayName || 'Guest'}</span>
      <span class="pty__msgtext">${m.text}</span>
    </div>`
  )}`;
}

/* ------------------------------------------------------------------ */

function floatEmote(emoji) {
  const host = $('#pty-floats');
  if (!host) return;
  const el = document.createElement('span');
  el.className = 'pty__float';
  el.textContent = emoji;
  el.style.left = `${10 + Math.random() * 70}%`;
  host.appendChild(el);
  setTimeout(() => el.remove(), 2200);
}

export const actions = {
  'reload-party': () => location.reload(),

  'player-toggle': () => player?.toggle(),
  'player-mute': () => player?.toggleMute(),
  'player-back10': () => player?.back10(),
  'player-cc': () => {
    const on_ = player.toggleCaptions();
    api.parties.setLocalSettings(party.id, { captions: on_ });
    toast(on_ ? 'Captions on, for you only.' : 'Captions off, for you only.');
  },
  'player-theater': () => player?.toggleTheater(),
  'player-full': () => player?.fullscreen(),

  'open-filters': () => {
    const hostEl = $('#pty-sheet');
    if (!hostEl) return;
    fill(hostEl, hostEl.innerHTML.includes('Video filters') ? '' : player.filterMenu());
  },
  'open-quality': () => {
    const hostEl = $('#pty-sheet');
    if (!hostEl) return;
    fill(hostEl, hostEl.innerHTML.includes('Quality') ? '' : player.qualityMenu());
  },
  'set-player-filter': ({ id }) => {
    player.setFilter(id);
    api.parties.setLocalSettings(party.id, { filter: id });
    $$('#player-sheet .chip').forEach((el) =>
      el.setAttribute('aria-checked', String(el.dataset.id === id))
    );
  },
  'set-player-quality': ({ id }) => {
    player.setQuality(id);
    api.parties.setLocalSettings(party.id, { quality: id });
    $$('#player-sheet .chip').forEach((el) =>
      el.setAttribute('aria-checked', String(el.dataset.id === id))
    );
  },

  'open-react': () => toast('In a party, use the reaction strip under the participants.'),

  'collapse-people': () => {
    const panel = $('#pty-panel');
    if (!panel) return;
    const next = panel.dataset.collapsed !== 'true';
    panel.dataset.collapsed = String(next);
    panel
      .querySelector('.panel__collapse')
      ?.setAttribute('aria-label', next ? 'Expand participants' : 'Collapse participants');
  },

  emote: async ({ emoji }) => {
    floatEmote(emoji);
    await api.parties.sendEmote(party.id, emoji);
  },

  'more-emotes': () => {
    openModal({
      title: 'Reactions',
      body: h`<div class="rx-form__emoji">
        ${['🤣', '💀', '🙌', '👀', '❤️', '🤔', '😱', '🎉', '🤯', '😴', '🍿', '👏'].map(
          (e) => h`<button type="button" class="rx-form__pick" data-act="emote-pick" data-emoji="${e}">${e}</button>`
        )}
      </div>`,
    });
  },

  'emote-pick': async ({ emoji }) => {
    closeModal();
    floatEmote(emoji);
    await api.parties.sendEmote(party.id, emoji);
  },

  'toggle-device': async ({ kind }, _e, el) => {
    const next = el.getAttribute('aria-pressed') !== 'true';
    el.setAttribute('aria-pressed', String(next));
    await api.parties.setDevice(party.id, kind === 'camera' ? { cameraOn: next } : { micOn: next });
    party = await api.parties.get(party.id);
    fill($('#pty-tiles'), tiles());
    el.innerHTML = `${next ? 'On' : 'Off'} ${icon('chevronRight').html}`;
    el.closest('.pty__setting')?.querySelector('.pty__settingicon')?.classList.toggle('is-on', next);
    if (kind === 'camera' && next) {
      toast('This build has no camera access, so your tile shows your avatar.', { duration: 4500 });
    }
  },

  'more-settings': () => {
    openModal({
      title: 'Your viewing settings',
      body: h`<p class="fr-add__hint">
          Everything here applies to your screen only. The party stays in sync on position and
          play/pause; nothing else is shared.
        </p>
        <div class="setting">
          <div><span class="setting__label">Captions</span></div>
          ${toggle(!!player.local.captions, { label: 'Captions', act: 'ms-captions' })}
        </div>
        <div class="setting">
          <div>
            <span class="setting__label">Quality</span>
            <p class="setting__hint">Currently ${player.local.quality}.</p>
          </div>
          ${button('Change', { variant: 'ghost', act: 'ms-quality' })}
        </div>
        <div class="setting">
          <div>
            <span class="setting__label">Filter</span>
            <p class="setting__hint">Currently ${player.local.filter}.</p>
          </div>
          ${button('Change', { variant: 'ghost', act: 'ms-filter' })}
        </div>
        <div class="setting">
          <div><span class="setting__label">Leave this party</span></div>
          ${button('Leave', { variant: 'danger', act: 'leave-party' })}
        </div>`,
    });
  },

  'ms-captions': (_p, _e, el) => {
    const next = player.toggleCaptions();
    el.setAttribute('aria-checked', String(next));
    api.parties.setLocalSettings(party.id, { captions: next });
  },
  'ms-quality': () => {
    closeModal();
    fill($('#pty-sheet'), player.qualityMenu());
  },
  'ms-filter': () => {
    closeModal();
    fill($('#pty-sheet'), player.filterMenu());
  },

  'leave-party': async () => {
    closeModal();
    await api.parties.leave(party.id);
    toast('You left the party.');
    navigate('#/parties');
  },

  'send-chat': async (_p, e) => {
    e?.preventDefault?.();
    const input = $('#pty-input');
    const text = input?.value.trim();
    if (!text) return;
    input.value = '';
    const m = await api.parties.sendChat(party.id, text);
    chat.push(m);
    const log = $('#pty-chatlog');
    if (log) {
      fill(log, chatLog());
      log.scrollTop = log.scrollHeight;
    }
  },

  'chat-emoji': () => {
    const input = $('#pty-input');
    if (input) {
      input.value += '😂';
      input.focus();
    }
  },

  invite: async () => {
    try {
      const friendsPage = await api.friends.list({ limit: 100 });
      const inParty = new Set(party.participants.map((p) => p.userId));
      const options = friendsPage.items.filter((f) => !inParty.has(f.user.id));
      const room = party.participantLimit - party.participants.length;
      openModal({
        title: 'Invite friends',
        body: h`<p class="fr-add__hint">
            ${party.participants.length} of ${party.participantLimit} people in this party.
            ${room > 0 ? `Room for ${room} more.` : 'This party is full.'}
          </p>
          ${
            options.length
              ? h`<ul class="mp__members">
                  ${options.map(
                    (f) => h`<li class="mp__member">
                      ${avatar(f.user, { size: 'md', status: f.presence.status })}
                      <span class="mp__membername">${f.user.displayName}</span>
                      ${button('Invite', {
                        variant: 'primary',
                        act: 'do-invite',
                        id: f.user.id,
                        disabled: room <= 0,
                      })}
                    </li>`
                  )}
                </ul>`
              : h`<p class="fr-add__hint">All of your friends are already here.</p>`
          }`,
      });
    } catch (err) {
      toast(err.message, { kind: 'error' });
    }
  },

  'do-invite': async ({ id }, _e, el) => {
    // Inviting is joining on their behalf in a local build — there is no one to
    // send a notification to. Say what happened rather than fake a pending state.
    el.textContent = 'Added';
    el.setAttribute('disabled', '');
    try {
      await api.parties.join(party.id);
      party = await api.parties.get(party.id);
      fill($('#pty-tiles'), tiles());
      const count = $('#pty-count');
      if (count) count.textContent = `${party.participants.length} people watching`;
      void id;
    } catch (err) {
      toast(err.message, { kind: 'error' });
    }
  },

  'party-menu': () =>
    openModal({
      title: party.name,
      body: h`<dl class="up-facts">
        <div><dt>Host</dt><dd>${party.participants.find((p) => p.isHost)?.user?.displayName || '—'}</dd></div>
        <div><dt>People</dt><dd>${party.participants.length} of ${party.participantLimit}</dd></div>
        <div><dt>Started</dt><dd>${timeAgo(party.startedAt)}</dd></div>
      </dl>`,
      actions: h`${button('Leave party', { variant: 'danger', act: 'leave-party' })}
        ${button('Close', { variant: 'ghost', act: 'close-modal' })}`,
    }),

  'toggle-sub': async ({ id }, _e, el) => {
    const ch = await api.channels.setSubscribed(id, !party.video.channel.isSubscribed);
    party.video.channel = ch;
    el.textContent = ch.isSubscribed ? 'Subscribed' : 'Subscribe';
    el.className = `btn btn--${ch.isSubscribed ? 'surface' : 'primary'}`;
  },

  like: () => toast('Liked.'),
  dislike: () => toast('Noted.'),
  noop: () => {},
  share: async () => {
    try {
      await navigator.clipboard.writeText(`${location.origin}${location.pathname}#/party/${party.id}`);
      toast('Party link copied.', { kind: 'success' });
    } catch {
      toast('Could not copy the link.', { kind: 'error' });
    }
  },
};

/* ------------------------------------------------------------------ */

export async function mount(root) {
  detach = player.attach(root);
  // Adopt the shared playhead on arrival.
  syncing = true;
  player.syncTo(party.positionSec, party.playing);
  syncing = false;

  await api.presence.setMyActivity({
    videoId: party.videoId,
    partyId: party.id,
    status: 'party',
    positionSec: party.positionSec,
  });

  const log = $('#pty-chatlog');
  if (log) log.scrollTop = log.scrollHeight;

  disposers.push(
    on(`party:${party.id}`, async (evt) => {
      if (evt.type === 'tick' || evt.type === 'playback') {
        if (evt.byUserId === state.me?.id) return;
        syncing = true;
        player.syncTo(evt.positionSec, evt.playing);
        syncing = false;
      } else if (evt.type === 'chat') {
        if (evt.message.authorId === state.me?.id) return;
        chat.push(evt.message);
        const box = $('#pty-chatlog');
        if (box) {
          fill(box, chatLog());
          box.scrollTop = box.scrollHeight;
        }
      } else if (evt.type === 'emote') {
        if (evt.userId !== state.me?.id) floatEmote(evt.emoji);
      } else if (evt.type === 'join' || evt.type === 'leave' || evt.type === 'device') {
        party = await api.parties.get(party.id);
        fill($('#pty-tiles'), tiles());
        const count = $('#pty-count');
        if (count) count.textContent = `${party.participants.length} people watching`;
      }
    })
  );
}

export function unmount() {
  detach?.();
  detach = null;
  disposers.forEach((d) => d());
  disposers = [];
  api.presence.setMyActivity({ videoId: null, partyId: null, status: 'online' });
  player = null;
  party = null;
  chat = [];
}
