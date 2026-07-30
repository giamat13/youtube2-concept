/**
 * Scripted background activity.
 *
 * There is no server, so the world has to move on its own: friends switch
 * videos, go idle, join parties; chat arrives; reactions land on timelines.
 * This is a mock-provider concern only — a real backend replaces it with actual
 * events on the same topics, and nothing downstream changes.
 */

import { db, save } from '../local/db.js';

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const chance = (p) => Math.random() < p;
const now = () => new Date().toISOString();

const CHATTER = [
  'lol',
  'no way',
  'ok this is actually good',
  'have you seen the new one yet',
  'watching this now',
  'that part killed me',
  'we should do a watch party for this',
  'brb',
  'ok im back',
  'send me that link again',
];
const EMOJI = ['😂', '😮', '🔥', '💀', '👍', '😭', '🤣', '👀'];

/**
 * @param {import('../realtime.js').Realtime & {addScript: Function}} realtime
 * @param {ReturnType<import('../realtime.js').createBus>} bus
 */
export function startMockActivity(realtime, bus) {
  const friendIds = () => db.friendships.map((f) => f.userId);

  // --- friends change what they're watching ------------------------------
  realtime.addScript({
    every: 9000,
    jitter: 7000,
    run() {
      const ids = friendIds();
      if (!ids.length || !db.videos.length) return;
      const userId = pick(ids);
      const p = db.presence[userId];
      if (!p) return;

      // Offline friends occasionally come online, and vice versa.
      if (p.status === 'offline') {
        if (!chance(0.35)) return;
        p.status = 'online';
        p.videoId = null;
      } else if (chance(0.08)) {
        p.status = 'offline';
        p.videoId = null;
        p.partyId = null;
      } else if (p.status === 'party') {
        // People stay in parties; leave them be most of the time.
        if (!chance(0.15)) return;
        p.status = 'watching';
        p.partyId = null;
        p.videoId = pick(db.videos).id;
      } else if (chance(0.25)) {
        p.status = p.status === 'paused' ? 'watching' : 'paused';
      } else {
        p.status = 'watching';
        p.videoId = pick(db.videos).id;
        p.positionSec = Math.floor(Math.random() * 600);
      }
      p.updatedAt = now();
      save();
      bus.publish('presence', { type: 'changed', userId });
    },
  });

  // --- chat arrives -------------------------------------------------------
  realtime.addScript({
    every: 15000,
    jitter: 14000,
    run() {
      const chat = pick(db.chats);
      if (!chat) return;
      const others = chat.memberIds.filter((id) => id !== db.meId);
      if (!others.length) return;
      const msg = {
        id: `msg_sim${Date.now().toString(36)}`,
        chatId: chat.id,
        authorId: pick(others),
        text: pick(CHATTER),
        videoId: chance(0.12) ? pick(db.videos).id : null,
        createdAt: now(),
      };
      if (msg.videoId) msg.text = '';
      db.messages.push(msg);
      chat.updatedAt = msg.createdAt;
      chat.unreadCount = (chat.unreadCount || 0) + 1;
      save();
      bus.publish(`chat:${chat.id}`, { type: 'message', message: hydrate(msg) });
      bus.publish('chat', { type: 'unread', chatId: chat.id });
    },
  });

  // --- reactions land on timelines ---------------------------------------
  realtime.addScript({
    every: 20000,
    jitter: 20000,
    run() {
      const ids = friendIds();
      const video = pick(db.videos);
      if (!video || !ids.length) return;
      const r = {
        id: `rct_sim${Date.now().toString(36)}`,
        videoId: video.id,
        authorId: pick(ids),
        atSec: Math.floor(Math.random() * Math.max(1, video.durationSec)),
        emoji: pick(EMOJI),
        note: chance(0.4) ? pick(['this bit', 'watch this', 'told you', 'every time']) : '',
        createdAt: now(),
      };
      db.reactions.push(r);
      save();
      bus.publish(`reactions:${video.id}`, { type: 'created', reaction: hydrate(r) });
    },
  });

  // --- watch parties advance and chat -------------------------------------
  realtime.addScript({
    every: 1000,
    run() {
      for (const party of db.parties) {
        if (!party.playing) continue;
        const video = db.videos.find((v) => v.id === party.videoId);
        party.positionSec = Math.min((party.positionSec || 0) + 1, video?.durationSec ?? 1e9);
        // Only wake subscribers — no one is listening when the screen is closed.
        bus.publish(`party:${party.id}`, {
          type: 'tick',
          positionSec: party.positionSec,
          playing: party.playing,
        });
      }
    },
  });

  realtime.addScript({
    every: 11000,
    jitter: 9000,
    run() {
      const party = pick(db.parties);
      if (!party) return;
      const others = party.participants.filter((p) => p.userId !== db.meId);
      if (!others.length) return;
      if (chance(0.45)) {
        bus.publish(`party:${party.id}`, {
          type: 'emote',
          emoji: pick(EMOJI),
          userId: pick(others).userId,
        });
        return;
      }
      const msg = {
        id: `msg_sim${Date.now().toString(36)}`,
        chatId: party.id,
        authorId: pick(others).userId,
        text: pick(CHATTER),
        videoId: null,
        createdAt: now(),
      };
      db.partyChat[party.id] = db.partyChat[party.id] || [];
      db.partyChat[party.id].push(msg);
      bus.publish(`party:${party.id}`, { type: 'chat', message: hydrate(msg) });
    },
  });

  // --- club chatter --------------------------------------------------------
  realtime.addScript({
    every: 18000,
    jitter: 16000,
    run() {
      const club = pick(db.clubs);
      if (!club) return;
      const author = pick(db.users.filter((u) => u.id !== db.meId));
      const msg = {
        id: `msg_sim${Date.now().toString(36)}`,
        chatId: club.id,
        authorId: author.id,
        text: pick(CHATTER),
        videoId: null,
        createdAt: now(),
      };
      db.clubMessages.push(msg);
      bus.publish(`club:${club.id}`, { type: 'message', message: hydrate(msg) });
    },
  });

  // --- bounty votes drift upward ------------------------------------------
  realtime.addScript({
    every: 6000,
    jitter: 6000,
    run() {
      const active = db.bounties.filter((b) => b.status === 'active');
      if (!active.length) return;
      const b = pick(active);
      b.votes += Math.random() < 0.85 ? 1 : -1;
      save();
      bus.publish(`club:${b.clubId}`, {
        type: 'bounty-vote',
        bounty: { ...b, hasVoted: db.bountyVotes.includes(b.id) },
      });
    },
  });

  function hydrate(m) {
    const author = db.users.find((u) => u.id === m.authorId) || null;
    const video = m.videoId ? db.videos.find((v) => v.id === m.videoId) : null;
    const out = { ...m, author };
    if (video) {
      out.video = { ...video, channel: db.channels.find((c) => c.id === video.channelId) || null };
    }
    return out;
  }
}
