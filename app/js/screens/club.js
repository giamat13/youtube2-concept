/**
 * Channel Club, including the Bounty Board.
 *
 * A club is not a paid tier — it is the public group chat for a channel's fans,
 * and the successor to the Community tab. The Bounty Board is where fans post
 * video ideas and vote, so the best ones rise to where the creator can see them.
 */

import { api, on } from '../services/index.js';
import { h, raw, mount as fill, $, $$, compact, timeAgo, clockTime, sx } from '../core/dom.js';
import { icon } from '../core/icons.js';
import {
  avatar,
  shareCard,
  button,
  iconButton,
  tabs,
  emptyState,
  errorState,
  skeletonRows,
  thumbArt,
} from '../core/ui.js';
import { navigate } from '../core/router.js';
import { state } from '../core/state.js';
import { toast, openModal, closeModal } from '../core/overlay.js';

const SECTIONS = [
  { id: 'chat', label: 'Club Chat' },
  { id: 'bounties', label: 'Bounty Board' },
];
const BOUNTY_TABS = [
  { id: 'active', label: 'Active Bounties' },
  { id: 'mine', label: 'My Submissions' },
  { id: 'completed', label: 'Completed' },
];

let club = null;
let section = 'chat';
let bountyTab = 'active';
let messages = [];
let bounties = [];
let disposers = [];

export function title() {
  return club?.name || 'Creator Club';
}

/* ------------------------------------------------------------------ */

export async function render(params) {
  section = params.query?.tab === 'bounties' || location.hash.includes('/bounties')
    ? 'bounties'
    : 'chat';
  try {
    club = await api.clubs.get(params.id);
    [messages, bounties] = await Promise.all([
      api.clubs.messages(club.id, { limit: 80 }).then((p) => p.items),
      api.clubs.bounties.list(club.id, { status: bountyTab }).then((p) => p.items),
    ]);
  } catch (err) {
    return errorState(err, { retryAct: 'reload-club' });
  }

  return h`<div class="page club">
    <header class="club__head">
      <div class="club__id">
        ${avatar(club.channel, { size: 'xl' })}
        <div class="club__idmeta">
          <h1 class="club__name">${club.name}</h1>
          <p class="club__sub">
            <a href="#/channel/${club.channelId}" data-act="nav" data-href="#/channel/${club.channelId}">
              ${club.channel?.name || ''}
            </a>
            • ${compact(club.memberCount)} members • ${compact(club.onlineCount)} online
          </p>
          <p class="club__desc">${club.description}</p>
        </div>
      </div>
      <div class="club__actions">
        ${button(club.isMember ? 'Joined' : 'Join club', {
          variant: club.isMember ? 'surface' : 'primary',
          act: 'toggle-member',
          iconName: club.isMember ? 'check' : 'plus',
        })}
      </div>
    </header>

    <p class="club__note">
      ${icon('info')}
      Clubs are free and public. This is not a channel membership — it is where this channel's
      viewers hang out.
    </p>

    ${tabs(SECTIONS, section, { act: 'select-section' })}
    <div id="club-body">${body()}</div>
  </div>`;
}

function body() {
  return section === 'bounties' ? bountyBoard() : clubChat();
}

/* --- Club chat ---------------------------------------------------------- */

function clubChat() {
  return h`<div class="club__chat">
    <div class="club__log" id="club-log" role="log" aria-live="polite">
      ${
        messages.length
          ? messages.map(
              (m) => h`<div class="club__msg">
                ${avatar(m.author, { size: 'md' })}
                <div class="club__msgbody">
                  <p class="club__msghead">
                    <span class="club__msgwho">${m.author?.displayName || 'Fan'}</span>
                    <span class="club__msgtime">${clockTime(m.createdAt)}</span>
                  </p>
                  ${m.video ? shareCard(m.video) : ''}
                  ${m.text ? h`<p class="club__msgtext">${m.text}</p>` : ''}
                </div>
              </div>`
            )
          : emptyState({
              icon: 'clubs',
              title: 'Nothing posted yet',
              body: 'Say hello, share fan art, or start a discussion about a video.',
            })
      }
    </div>
    <form class="club__composer" data-act="post">
      <div class="composer">
        <button type="button" class="composer__add" data-act="club-attach" aria-label="Attach">
          ${icon('plus')}
        </button>
        <input id="club-input" placeholder="Post to ${club.name}" autocomplete="off"
               aria-label="Post to the club">
        <button type="button" class="composer__tool" data-act="club-share" aria-label="Share a video">
          ${icon('video')}
        </button>
        <button type="submit" class="composer__tool" aria-label="Post">${icon('send')}</button>
      </div>
    </form>
  </div>`;
}

/* --- Bounty Board ------------------------------------------------------- */

function bountyBoard() {
  return h`<div class="bb">
    <header class="bb__hero">
      <span class="bb__heroicon">${icon('target')}</span>
      <div class="bb__herotext">
        <h2 class="bb__title">Bounty Board</h2>
        <p class="bb__lede">
          Viewers can submit video ideas (bounties) to their favorite creator. Ideas with more votes
          are pushed to the top of the board, where they're more likely to be brought to life
        </p>
      </div>
      ${button('How it works', { variant: 'surface', act: 'how-it-works', iconName: 'info' })}
    </header>

    ${tabs(BOUNTY_TABS, bountyTab, { act: 'select-bounty-tab' })}

    <div class="bb__new">
      ${button('Post an idea', { variant: 'primary', act: 'new-bounty', iconName: 'plus' })}
    </div>

    <div id="bb-list">${bountyList()}</div>
  </div>`;
}

function bountyList() {
  if (!bounties.length) {
    return emptyState({
      icon: 'target',
      title:
        bountyTab === 'mine'
          ? 'You have not posted an idea yet'
          : bountyTab === 'completed'
            ? 'Nothing has been made yet'
            : 'No bounties on this board',
      body:
        bountyTab === 'completed'
          ? 'When the creator makes a video from an idea here, it moves to this tab.'
          : 'Post an idea and other fans can vote it up to the top.',
      action: bountyTab === 'completed' ? undefined : { label: 'Post an idea', act: 'new-bounty' },
    });
  }
  return h`<ul class="bb__list">
    ${bounties.map(
      (b) => h`<li class="bounty">
        <button type="button" class="bounty__vote" data-act="vote" data-id="${b.id}"
                aria-pressed="${b.hasVoted ? 'true' : 'false'}"
                aria-label="${b.hasVoted ? 'Remove your vote from' : 'Vote for'} ${b.title}">
          ${icon('voteStack')}
          <span class="bounty__count">${compact(b.votes)}</span>
          <span class="bounty__votelabel">Votes</span>
        </button>
        <div class="bounty__body">
          <h3 class="bounty__title">${b.title}</h3>
          ${b.description ? h`<p class="bounty__desc">${b.description}</p>` : ''}
          <p class="bounty__meta">
            ${avatar(b.author, { size: 'xs' })}
            <span>${b.author?.displayName || 'A fan'}</span>
            <span>• ${timeAgo(b.createdAt)}</span>
            ${b.status === 'completed' ? h`<span class="badge badge--success">Made it</span>` : ''}
            ${
              b.fulfilledVideoId
                ? h`<a href="#/watch/${b.fulfilledVideoId}" data-act="nav"
                     data-href="#/watch/${b.fulfilledVideoId}">Watch the result</a>`
                : ''
            }
          </p>
        </div>
      </li>`
    )}
  </ul>`;
}

/* ------------------------------------------------------------------ */

async function reloadBounties() {
  bounties = (await api.clubs.bounties.list(club.id, { status: bountyTab })).items;
  const host = $('#bb-list');
  if (host) fill(host, bountyList());
}

export const actions = {
  'reload-club': () => location.reload(),

  'select-section': ({ id }) => {
    section = id;
    $$('.tabs__item[data-act="select-section"]').forEach((el) =>
      el.setAttribute('aria-selected', String(el.dataset.id === id))
    );
    fill($('#club-body'), body());
    if (id === 'chat') {
      const log = $('#club-log');
      if (log) log.scrollTop = log.scrollHeight;
    }
  },

  'select-bounty-tab': async ({ id }) => {
    bountyTab = id;
    $$('.tabs__item[data-act="select-bounty-tab"]').forEach((el) =>
      el.setAttribute('aria-selected', String(el.dataset.id === id))
    );
    fill($('#bb-list'), skeletonRows(3));
    await reloadBounties();
  },

  vote: async ({ id }, _e, el) => {
    const wasVoted = el.getAttribute('aria-pressed') === 'true';
    try {
      const b = await api.clubs.bounties.vote(id, !wasVoted);
      el.setAttribute('aria-pressed', String(b.hasVoted));
      const count = el.querySelector('.bounty__count');
      if (count) count.textContent = compact(b.votes);
    } catch (err) {
      toast(err.message, { kind: 'error' });
    }
  },

  'new-bounty': () => {
    openModal({
      title: 'Post a video idea',
      body: h`<p class="fr-add__hint">
          Keep it specific — ideas that read like a video title get the most votes.
        </p>
        <label class="up-field">
          <span class="up-field__label">Idea</span>
          <input class="field" id="bb-title" maxlength="90" placeholder="I let viewers control my day">
        </label>
        <label class="up-field">
          <span class="up-field__label">What should happen</span>
          <textarea class="field" id="bb-desc" rows="3" maxlength="240"
                    placeholder="A sentence or two on how it would work."></textarea>
        </label>`,
      actions: h`${button('Cancel', { variant: 'ghost', act: 'close-modal' })}
        ${button('Post it', { variant: 'primary', act: 'save-bounty' })}`,
    });
  },

  'save-bounty': async () => {
    const title = $('#bb-title')?.value || '';
    try {
      await api.clubs.bounties.create(club.id, {
        title,
        description: $('#bb-desc')?.value || '',
      });
      closeModal();
      bountyTab = 'active';
      $$('.tabs__item[data-act="select-bounty-tab"]').forEach((el) =>
        el.setAttribute('aria-selected', String(el.dataset.id === 'active'))
      );
      await reloadBounties();
      toast('Posted. Your own vote is already on it.', { kind: 'success' });
    } catch (err) {
      toast(err.message, { kind: 'error' });
    }
  },

  'how-it-works': () =>
    openModal({
      title: 'How the Bounty Board works',
      body: h`<ol class="bb__steps">
        <li>Any club member posts a video idea.</li>
        <li>Other fans vote on the ideas they want to see.</li>
        <li>The board sorts by votes, so the strongest ideas sit at the top.</li>
        <li>The creator works from the top of the board. When they make one, it moves to
            Completed with a link to the video.</li>
      </ol>
      <p class="fr-add__hint">
        Plenty of creators already find their best ideas in the comments. This just makes that
        legible instead of buried.
      </p>`,
    }),

  'toggle-member': async (_p, _e, el) => {
    try {
      club = club.isMember ? await api.clubs.leave(club.id) : await api.clubs.join(club.id);
      el.textContent = club.isMember ? 'Joined' : 'Join club';
      el.className = `btn btn--${club.isMember ? 'surface' : 'primary'}`;
    } catch (err) {
      toast(err.message, { kind: 'error' });
    }
  },

  post: async (_p, e) => {
    e?.preventDefault?.();
    const input = $('#club-input');
    const text = input?.value.trim();
    if (!text) return;
    input.value = '';
    try {
      const m = await api.clubs.post(club.id, { text });
      messages.push(m);
      await redrawLog();
    } catch (err) {
      toast(err.message, { kind: 'error' });
    }
  },

  'club-attach': () => toast('Attachments in this build are videos from your library.'),

  'club-share': async () => {
    const page = await api.videos.list({ limit: 30 });
    if (!page.items.length) {
      toast('No videos to share yet.', { kind: 'error' });
      return;
    }
    openModal({
      title: 'Share a video with the club',
      wide: true,
      body: h`<ul class="mp__picker">
        ${page.items.map(
          (v) => h`<li>
            <button type="button" class="vrow vrow--lg" data-act="do-club-share" data-id="${v.id}">
              <span class="vrow__thumb">${thumbArt(v.thumb, { fontSize: 16 })}</span>
              <span class="vrow__body">
                <span class="vrow__title clamp-2">${v.title}</span>
                <span class="vrow__meta">${v.channel?.name || ''}</span>
              </span>
            </button>
          </li>`
        )}
      </ul>`,
    });
  },

  'do-club-share': async ({ id }) => {
    closeModal();
    try {
      const m = await api.clubs.post(club.id, { videoId: id });
      messages.push(m);
      await redrawLog();
    } catch (err) {
      toast(err.message, { kind: 'error' });
    }
  },
};

async function redrawLog() {
  const host = $('#club-body');
  if (!host || section !== 'chat') return;
  fill(host, clubChat());
  const log = $('#club-log');
  if (log) log.scrollTop = log.scrollHeight;
}

/* ------------------------------------------------------------------ */

export async function mount() {
  const log = $('#club-log');
  if (log) log.scrollTop = log.scrollHeight;

  disposers.push(
    on(`club:${club.id}`, async (evt) => {
      if (evt.type === 'message' && evt.message.authorId !== state.me?.id) {
        messages.push(evt.message);
        await redrawLog();
      } else if (evt.type === 'bounty-vote' && section === 'bounties') {
        // Only nudge the count in place — re-sorting under the reader's cursor
        // would make the board unusable.
        const row = $(`.bounty__vote[data-id="${evt.bounty.id}"] .bounty__count`);
        if (row) row.textContent = compact(evt.bounty.votes);
      } else if (evt.type === 'bounty-created' && section === 'bounties') {
        await reloadBounties();
      }
    })
  );
}

export function unmount() {
  disposers.forEach((d) => d());
  disposers = [];
  club = null;
  messages = [];
  bounties = [];
  section = 'chat';
  bountyTab = 'active';
}
