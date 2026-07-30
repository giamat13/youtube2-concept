/**
 * Messages.
 *
 * Direct and group chats with videos shared inline. Group size is capped at 30
 * on the standard tier; the cap is an entitlement decision taken in the service
 * layer, and this screen only reports what it is told.
 */

import { api, on } from '../services/index.js';
import { h, raw, mount as fill, $, $$, clockTime, timeAgo } from '../core/dom.js';
import { icon } from '../core/icons.js';
import {
  avatar,
  avatarGroup,
  shareCard,
  button,
  iconButton,
  emptyState,
  errorState,
  skeletonRows,
  statusLabel,
  statusDotColor,
} from '../core/ui.js';
import { navigate } from '../core/router.js';
import { state } from '../core/state.js';
import { toast, openModal, closeModal } from '../core/overlay.js';

let chats = [];
let active = null;
let messages = [];
let limits = { maxMembers: 30, standardMax: 30, isVIP: false };
let presence = {};
let disposers = [];

export function title() {
  return active ? active.name : 'Messages';
}

/* ------------------------------------------------------------------ */

export async function render(params) {
  try {
    const [list, lim, pres] = await Promise.all([
      api.chats.list({ limit: 50 }),
      api.chats.limits(),
      api.presence.list(),
    ]);
    chats = list.items;
    limits = lim;
    presence = Object.fromEntries(pres.items.map((p) => [p.userId, p]));
  } catch (err) {
    return errorState(err, { retryAct: 'reload-messages' });
  }

  const wanted = params.id || chats[0]?.id;
  active = null;
  messages = [];
  if (wanted) {
    try {
      active = await api.chats.get(wanted);
      messages = (await api.chats.messages(active.id, { limit: 200 })).items;
      await api.chats.markRead(active.id);
    } catch {
      active = null;
    }
  }

  if (!chats.length) {
    return h`<div class="page">
      <div class="page__head">
        <div class="page__heading">
          <span class="page__icon">${icon('messages')}</span>
          <div>
            <h1 class="page__title">Messages</h1>
            <p class="page__lede">Send messages, share videos, and start group chats.</p>
          </div>
        </div>
      </div>
      ${emptyState({
        icon: 'messages',
        title: 'No conversations yet',
        body: `Start a chat with a friend, or make a group of up to ${limits.maxMembers} people.`,
        action: { label: 'New chat', act: 'new-chat' },
      })}
    </div>`;
  }

  return h`<div class="mp">
    <aside class="mp__list" aria-label="Conversations">
      <div class="mp__listhead">
        <h1 class="mp__listtitle">Messages</h1>
        ${iconButton('plus', { label: 'New chat', act: 'new-chat' })}
      </div>
      <ul id="msg-chats">${chatList()}</ul>
    </aside>
    <section class="mp__thread" id="msg-thread">${thread()}</section>
  </div>`;
}

/* ------------------------------------------------------------------ */

function chatList() {
  return h`${chats.map((c) => {
    const other = c.members?.find((m) => m.id !== state.me?.id);
    const status = c.kind === 'direct' && other ? presence[other.id]?.status : null;
    return h`<li>
      <a class="mp__chat ${active?.id === c.id ? 'is-on' : ''}"
         href="#/messages/${c.id}" data-act="nav" data-href="#/messages/${c.id}"
         ${active?.id === c.id ? raw('aria-current="page"') : ''}>
        ${
          c.kind === 'group'
            ? h`<span class="mp__groupav">${avatarGroup(c.members?.slice(0, 3) || [], { size: 'sm', max: 3 })}</span>`
            : avatar(other, { size: 'md', status: status || undefined })
        }
        <span class="mp__chatbody">
          <span class="mp__chattop">
            <span class="mp__chatname ellipsis">${c.name}</span>
            ${c.lastMessage ? h`<span class="mp__chattime">${clockTime(c.lastMessage.createdAt)}</span>` : ''}
          </span>
          <span class="mp__chatprev ellipsis">
            ${
              c.lastMessage
                ? c.lastMessage.videoId
                  ? 'Shared a video'
                  : c.lastMessage.text
                : 'No messages yet'
            }
          </span>
        </span>
        ${c.unreadCount ? h`<span class="badge-count">${c.unreadCount}</span>` : ''}
      </a>
    </li>`;
  })}`;
}

function thread() {
  if (!active) {
    return emptyState({ icon: 'messages', title: 'Pick a conversation' });
  }
  const other = active.members?.find((m) => m.id !== state.me?.id);
  const status = active.kind === 'direct' && other ? presence[other.id]?.status : null;
  const nearCap = active.memberIds.length >= limits.maxMembers - 1;

  return h`<header class="mp__head">
    <button type="button" class="mp__back" data-act="back-to-list" aria-label="Back to conversations">
      ${icon('chevronLeft')}
    </button>
    ${
      active.kind === 'group'
        ? h`<span class="mp__groupav">${avatarGroup(active.members?.slice(0, 3) || [], { size: 'md', max: 3 })}</span>`
        : avatar(other, { size: 'md' })
    }
    <div class="mp__headmeta">
      <span class="mp__headname ellipsis">${active.name}</span>
      ${
        active.kind === 'group'
          ? h`<button type="button" class="mp__headsub" data-act="show-members">
              ${active.memberIds.length} of ${limits.maxMembers} people
            </button>`
          : h`<span class="mp__headsub" style="color:${statusDotColor(status || 'offline')}">
              ${statusLabel(status || 'offline')}
            </span>`
      }
    </div>
    <span class="grow"></span>
    ${iconButton('camera', { label: 'Start a video call', act: 'call', id: 'video', cls: 'mp__callbtn' })}
    ${iconButton('phone', { label: 'Start a voice call', act: 'call', id: 'voice', cls: 'mp__callbtn' })}
    ${iconButton('more', { label: 'Conversation options', act: 'chat-menu' })}
  </header>

  ${
    nearCap
      ? h`<p class="mp__cap ${limits.isVIP ? '' : 'mp__cap--warn'}">
          ${icon('info')}
          ${
            limits.isVIP
              ? `YouTube VIP raises this group's limit to ${limits.maxMembers} people.`
              : `This group is close to the ${limits.standardMax}-person limit. YouTube VIP raises it.`
          }
          ${limits.isVIP ? '' : raw('<button type="button" data-act="goto-vip">See VIP</button>')}
        </p>`
      : ''
  }

  <div class="mp__scroll" id="msg-scroll" role="log" aria-live="polite" aria-label="Messages">
    ${messageList()}
  </div>

  <form class="mp__composer" data-act="send">
    <div class="composer">
      <button type="button" class="composer__add" data-act="attach" aria-label="Attach">
        ${icon('plus')}
      </button>
      <input id="msg-input" placeholder="Message ${active.kind === 'group' ? active.name : other?.displayName || ''}"
             autocomplete="off" aria-label="Write a message">
      <button type="button" class="composer__tool" data-act="pick-emoji" aria-label="Emoji">
        ${icon('emoji')}
      </button>
      <button type="button" class="composer__tool" data-act="share-video" aria-label="Share a video">
        ${icon('video')}
      </button>
      <button type="submit" class="composer__tool" aria-label="Send">${icon('send')}</button>
    </div>
  </form>`;
}

function messageList() {
  if (!messages.length) {
    return emptyState({ icon: 'messages', title: 'No messages yet', body: 'Say something.' });
  }
  return h`${messages.map((m, i) => {
    const mine = m.authorId === state.me?.id;
    const prev = messages[i - 1];
    const same = prev && prev.authorId === m.authorId;
    const next = messages[i + 1];
    const lastOfRun = !next || next.authorId !== m.authorId;
    const singleLine = m.text && m.text.length < 44 && !m.videoId;
    return h`<div class="msg ${mine ? 'msg--out' : ''}" data-same="${same ? 'true' : 'false'}">
      ${
        lastOfRun
          ? avatar(mine ? state.me : m.author, { size: 'md' })
          : h`<span class="msg__spacer"></span>`
      }
      <div class="msg__stack">
        ${m.videoId && m.video ? shareCard(m.video) : ''}
        ${m.text ? h`<div class="bubble ${singleLine ? 'bubble--single' : ''}">${m.text}</div>` : ''}
      </div>
      <span class="msg__time">${clockTime(m.createdAt)}</span>
    </div>`;
  })}`;
}

/* ------------------------------------------------------------------ */

function scrollToEnd() {
  const box = $('#msg-scroll');
  if (box) box.scrollTop = box.scrollHeight;
}

async function appendMessage(m) {
  messages.push(m);
  const box = $('#msg-scroll');
  if (box) {
    fill(box, messageList());
    scrollToEnd();
  }
}

export const actions = {
  'reload-messages': () => navigate('#/messages'),
  'back-to-list': () => $('.mp')?.classList.toggle('is-threadopen', false),
  'goto-vip': () => navigate('#/vip'),

  send: async (_p, e) => {
    e?.preventDefault?.();
    const input = $('#msg-input');
    const text = input?.value.trim();
    if (!text || !active) return;
    input.value = '';
    try {
      const m = await api.chats.send(active.id, { text });
      await appendMessage(m);
    } catch (err) {
      toast(err.message, { kind: 'error' });
    }
  },

  'share-video': async () => {
    try {
      const page = await api.videos.list({ limit: 30 });
      if (!page.items.length) {
        toast('There are no videos to share yet. Upload one first.', { kind: 'error' });
        return;
      }
      openModal({
        title: 'Share a video',
        wide: true,
        body: h`<ul class="mp__picker">
          ${page.items.map(
            (v) => h`<li>
              <button type="button" class="vrow vrow--lg" data-act="do-share" data-id="${v.id}">
                <span class="vrow__thumb">${
                  v.thumb?.url
                    ? raw(`<img src="${v.thumb.url}" alt="">`)
                    : raw(
                        `<span class="thumb-art" style="--art-bg:${v.thumb?.bg || 'var(--surface-2)'}"><span>${
                          v.thumb?.caption || ''
                        }</span></span>`
                      )
                }</span>
                <span class="vrow__body">
                  <span class="vrow__title clamp-2">${v.title}</span>
                  <span class="vrow__meta">${v.channel?.name || ''}</span>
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

  'do-share': async ({ id }) => {
    closeModal();
    try {
      const m = await api.chats.send(active.id, { videoId: id });
      await appendMessage(m);
    } catch (err) {
      toast(err.message, { kind: 'error' });
    }
  },

  attach: () => toast('Attachments in this build are videos from your library.'),
  'pick-emoji': () => {
    const input = $('#msg-input');
    if (input) {
      input.value += '🙂';
      input.focus();
    }
  },

  call: ({ id }) =>
    toast(
      id === 'video'
        ? 'Video calls need a camera and a server connection, which this build does not have.'
        : 'Voice calls need a server connection, which this build does not have.',
      { duration: 4500 }
    ),

  'show-members': () => {
    if (!active) return;
    openModal({
      title: active.name,
      body: h`<p class="fr-add__hint">
          ${active.memberIds.length} of ${limits.maxMembers} people.
          ${limits.isVIP ? 'Your VIP limit is in effect.' : `The standard limit is ${limits.standardMax}.`}
        </p>
        <ul class="mp__members">
          ${(active.members || []).map(
            (u) => h`<li class="mp__member">
              ${avatar(u, { size: 'md', status: presence[u.id]?.status })}
              <span class="mp__membername">${u.displayName}${u.id === state.me?.id ? ' (you)' : ''}</span>
              <span class="mp__memberhandle">${u.handle}</span>
            </li>`
          )}
        </ul>`,
      actions: h`${button('Close', { variant: 'ghost', act: 'close-modal' })}
        ${button('Add people', { variant: 'primary', act: 'add-people' })}`,
    });
  },

  'add-people': async () => {
    try {
      const friendsPage = await api.friends.list({ limit: 100 });
      const inChat = new Set(active.memberIds);
      const options = friendsPage.items.filter((f) => !inChat.has(f.user.id));
      if (!options.length) {
        toast('All of your friends are already in this chat.');
        return;
      }
      openModal({
        title: 'Add people',
        body: h`<p class="fr-add__hint">
            ${active.memberIds.length} of ${limits.maxMembers} in this group.
          </p>
          <ul class="mp__members">
            ${options.map(
              (f) => h`<li class="mp__member">
                ${avatar(f.user, { size: 'md' })}
                <span class="mp__membername">${f.user.displayName}</span>
                ${button('Add', { variant: 'primary', act: 'do-add-member', id: f.user.id })}
              </li>`
            )}
          </ul>`,
      });
    } catch (err) {
      toast(err.message, { kind: 'error' });
    }
  },

  'do-add-member': async ({ id }, _e, el) => {
    try {
      active = await api.chats.addMembers(active.id, [id]);
      el.textContent = 'Added';
      el.setAttribute('disabled', '');
      toast('Added to the group.', { kind: 'success' });
    } catch (err) {
      closeModal();
      if (err.code === 'MEMBER_LIMIT') {
        openModal({
          title: 'This group is full',
          body: h`<p>${err.message}</p>`,
          actions: h`${button('Not now', { variant: 'ghost', act: 'close-modal' })}
            ${button('See YouTube VIP', { variant: 'primary', act: 'goto-vip' })}`,
        });
      } else {
        toast(err.message, { kind: 'error' });
      }
    }
  },

  'new-chat': async () => {
    try {
      const friendsPage = await api.friends.list({ limit: 100 });
      if (!friendsPage.items.length) {
        toast('Add a friend first.', { kind: 'error' });
        return;
      }
      openModal({
        title: 'New conversation',
        body: h`<p class="fr-add__hint">
            Pick one person for a direct chat, or several for a group of up to
            ${limits.maxMembers}.
          </p>
          <ul class="mp__members" id="new-chat-picks">
            ${friendsPage.items.map(
              (f) => h`<li class="mp__member">
                <button type="button" class="check" role="checkbox" aria-checked="false"
                        data-act="toggle-pick" data-id="${f.user.id}"
                        aria-label="Include ${f.user.displayName}">${icon('check')}</button>
                ${avatar(f.user, { size: 'md' })}
                <span class="mp__membername">${f.user.displayName}</span>
              </li>`
            )}
          </ul>`,
        actions: h`${button('Cancel', { variant: 'ghost', act: 'close-modal' })}
          ${button('Create', { variant: 'primary', act: 'do-create-chat' })}`,
      });
    } catch (err) {
      toast(err.message, { kind: 'error' });
    }
  },

  'toggle-pick': (_p, _e, el) => {
    el.setAttribute('aria-checked', String(el.getAttribute('aria-checked') !== 'true'));
  },

  'do-create-chat': async () => {
    const picked = $$('#new-chat-picks [aria-checked="true"]').map((el) => el.dataset.id);
    if (!picked.length) {
      toast('Pick at least one person.', { kind: 'error' });
      return;
    }
    try {
      const chat = await api.chats.create({ memberIds: picked });
      closeModal();
      navigate(`#/messages/${chat.id}`);
    } catch (err) {
      if (err.code === 'MEMBER_LIMIT') {
        toast(err.message, { kind: 'error', duration: 6000 });
      } else {
        toast(err.message, { kind: 'error' });
      }
    }
  },

  'chat-menu': () => toast('Conversation settings are not part of this build yet.'),
};

/* ------------------------------------------------------------------ */

export async function mount(root) {
  scrollToEnd();
  if (active) root.querySelector('.mp')?.classList.add('is-threadopen');

  if (active) {
    disposers.push(
      on(`chat:${active.id}`, (evt) => {
        if (evt.type === 'message' && evt.message.authorId !== state.me?.id) {
          appendMessage(evt.message);
        }
      })
    );
  }
  disposers.push(
    on('chat', async () => {
      try {
        chats = (await api.chats.list({ limit: 50 })).items;
        const host = $('#msg-chats');
        if (host) fill(host, chatList());
      } catch {
        /* the list simply stays as it was */
      }
    })
  );
  disposers.push(
    on('presence', async () => {
      const pres = await api.presence.list();
      presence = Object.fromEntries(pres.items.map((p) => [p.userId, p]));
      const host = $('#msg-chats');
      if (host) fill(host, chatList());
    })
  );
}

export function unmount() {
  disposers.forEach((d) => d());
  disposers = [];
  active = null;
  messages = [];
}
