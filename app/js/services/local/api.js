/**
 * Local provider — the real default backend.
 *
 * State is a persisted document in IndexedDB; uploaded videos are real files
 * kept as blobs and played back from the store. Nothing here is simulated
 * except the small `delay()`, which exists so that swapping in an HTTP provider
 * changes timing, not behaviour, and so loading states are exercised honestly.
 *
 * Demo content (sample friends, videos, clubs) is opt-in via `api.demo`.
 *
 * Nothing here is imported by a screen — screens import `services/index.js`.
 */

import {
  db,
  save,
  flush,
  mediaUrl,
  rememberMediaUrl,
  forgetMediaUrl,
  initDb,
  enableDemo,
  disableDemo,
  isDemoEnabled,
  resetEverything,
  store,
} from './db.js';
import { probeVideo, posterAt, isProbablyPlayable, formatBytes } from './media.js';

/** Simulated round-trip. Small enough to feel local, real enough to expose
 *  missing loading states. */
const LATENCY = [45, 160];
const delay = () =>
  new Promise((r) => setTimeout(r, LATENCY[0] + Math.random() * (LATENCY[1] - LATENCY[0])));

let idSeq = 0;
const newId = (prefix) =>
  `${prefix}_${Date.now().toString(36)}${(idSeq++).toString(36).padStart(2, '0')}`;
const now = () => new Date().toISOString();
const clone = (v) => (typeof structuredClone === 'function' ? structuredClone(v) : JSON.parse(JSON.stringify(v)));

/** Cursor pagination over an array. Cursor is the offset, base64-ish so nothing
 *  depends on its shape. */
function paginate(items, { cursor = null, limit = 24 } = {}) {
  const start = cursor ? Number(atob(cursor)) : 0;
  const slice = items.slice(start, start + limit);
  const next = start + limit < items.length ? btoa(String(start + limit)) : null;
  return { items: clone(slice), nextCursor: next, total: items.length };
}

class NotFoundError extends Error {
  constructor(what) {
    super(`${what} not found`);
    this.name = 'NotFoundError';
    this.status = 404;
  }
}

/**
 * @param {ReturnType<import('../realtime.js').createBus>} bus
 */
export function createLocalApi(bus) {
  // ---------------------------------------------------------------- helpers
  const findUser = (id) => db.users.find((u) => u.id === id || u.handle === id);
  const findChannel = (id) => db.channels.find((c) => c.id === id || c.handle === id);
  const findVideo = (id) => db.videos.find((v) => v.id === id);
  const me = () => findUser(db.meId);

  /** Videos always travel with their channel denormalised — list screens need
   *  the channel name and avatar and should not have to N+1 for it. */
  function hydrateVideo(v) {
    if (!v) return null;
    const out = clone(v);
    out.channel = clone(findChannel(v.channelId)) || null;
    const p = db.progress[v.id];
    if (p != null) out.progressSec = p;

    // Uploaded files live in IndexedDB. Only the mediaId is persisted; the blob
    // URL is minted per session, so it is resolved here rather than stored.
    if (v.mediaId) {
      const url = mediaUrl(v.mediaId);
      if (url) out.mediaUrl = url;
    }
    if (v.posterId) {
      const url = mediaUrl(v.posterId);
      if (url) out.thumb = { ...(out.thumb || {}), url };
    }
    return out;
  }
  const hydrateVideos = (list) => list.map(hydrateVideo);

  function hydratePresence(p) {
    const out = clone(p);
    // The rail renders a name and avatar straight off presence, so the user
    // travels with it — otherwise every row needs a second lookup.
    out.user = clone(findUser(p.userId)) || null;
    out.video = p.videoId ? hydrateVideo(findVideo(p.videoId)) : null;
    return out;
  }

  function hydrateMessage(m) {
    const out = clone(m);
    out.author = clone(findUser(m.authorId)) || null;
    out.video = m.videoId ? hydrateVideo(findVideo(m.videoId)) : null;
    return out;
  }

  function hydrateChat(c) {
    const out = clone(c);
    out.members = c.memberIds.map((id) => clone(findUser(id))).filter(Boolean);
    const msgs = db.messages.filter((m) => m.chatId === c.id);
    out.lastMessage = msgs.length ? hydrateMessage(msgs[msgs.length - 1]) : null;
    out.memberLimit = groupChatLimit();
    return out;
  }

  function hydrateParty(p) {
    const out = clone(p);
    out.video = hydrateVideo(findVideo(p.videoId));
    out.participants = p.participants.map((pt) => ({
      ...clone(pt),
      user: clone(findUser(pt.userId)) || null,
    }));
    return out;
  }

  function hydrateBounty(b) {
    const out = clone(b);
    out.author = clone(findUser(b.authorId)) || null;
    out.hasVoted = db.bountyVotes.includes(b.id);
    return out;
  }

  /** The single place VIP capability is decided. §13 of the spec: one
   *  entitlement flag, checked once. */
  const isVIP = () => db.entitlements.isVIP;
  const groupChatLimit = () => (isVIP() ? 300 : 30);

  // ------------------------------------------------------------------- API
  const api = {
    /** Swappable-provider marker. `services/index.js` reads this. */
    providerName: 'local',

    // ----------------------------------------------------------- demo mode
    /**
     * Sample content. Off by default — YouTube 2 runs as a real app against
     * your own account and your own uploads. Turning this on adds a sample
     * social world so the friendship features can be demonstrated; turning it
     * off removes exactly those records and leaves everything you made intact.
     */
    demo: {
      async status() {
        return {
          enabled: isDemoEnabled(),
          counts: {
            videos: db.videos.filter((v) => v._demo).length,
            friends: db.friendships.filter((f) => f._demo).length,
            clubs: db.clubs.filter((c) => c._demo).length,
            chats: db.chats.filter((c) => c._demo).length,
          },
        };
      },
      async enable() {
        enableDemo();
        await flush();
        bus.publish('demo', { enabled: true });
        return { enabled: true };
      },
      async disable() {
        disableDemo();
        await flush();
        bus.publish('demo', { enabled: false });
        return { enabled: false };
      },
      subscribe(handler) {
        return bus.subscribe('demo', handler);
      },
    },

    // ------------------------------------------------------------- storage
    storage: {
      async usage() {
        const { used, quota } = await store.usage();
        return {
          used,
          quota,
          usedLabel: formatBytes(used),
          quotaLabel: quota ? formatBytes(quota) : null,
          videoCount: db.videos.filter((v) => v.mediaId).length,
          persistent: await store.hasIndexedDB(),
        };
      },
      /** Destructive: wipes real content too. The UI must confirm first. */
      async reset() {
        await resetEverything();
        bus.publish('demo', { enabled: false });
        bus.publish('videos', { type: 'reset' });
        return { ok: true };
      },
    },

    // ---------------------------------------------------------- categories
    categories: {
      async list() {
        await delay();
        return paginate(db.categories, { limit: 100 });
      },
      async get(id) {
        await delay();
        return clone(db.categories.find((c) => c.id === id)) || null;
      },
    },

    // -------------------------------------------------------------- videos
    videos: {
      async list({ cursor, limit, categoryId, channelId, query, exclusiveOnly } = {}) {
        await delay();
        let items = db.videos;
        if (categoryId && categoryId !== 'all') items = items.filter((v) => v.categoryId === categoryId);
        if (channelId) items = items.filter((v) => v.channelId === channelId);
        if (exclusiveOnly) items = items.filter((v) => v.isExclusive);
        if (query) {
          const q = query.toLowerCase();
          items = items.filter(
            (v) =>
              v.title.toLowerCase().includes(q) ||
              (findChannel(v.channelId)?.name || '').toLowerCase().includes(q)
          );
        }
        return paginate(hydrateVideos(items), { cursor, limit });
      },

      async get(videoId) {
        await delay();
        const v = findVideo(videoId);
        if (!v) throw new NotFoundError('Video');
        return hydrateVideo(v);
      },

      /** Friends who are watching something right now and have opted in. */
      async friendsWatching({ cursor, limit } = {}) {
        await delay();
        const friendIds = db.friendships.map((f) => f.userId);
        const items = Object.values(db.presence)
          .filter(
            (p) =>
              friendIds.includes(p.userId) &&
              p.videoId &&
              findUser(p.userId)?.shareWatchActivity !== false
          )
          .map((p) => ({
            friend: clone(findUser(p.userId)),
            presence: hydratePresence(p),
            video: hydrateVideo(findVideo(p.videoId)),
          }));
        return paginate(items, { cursor, limit });
      },

      /** §2 — recommendations that say WHY. */
      async friendRecommendations({ cursor, limit } = {}) {
        await delay();
        const items = db.friendRecommendations.map((r) => {
          const names = r.friendIds.map((id) => findUser(id)?.displayName).filter(Boolean);
          const reason =
            names.length === 1
              ? `Because ${names[0]} watched this`
              : names.length === 2
                ? `Because ${names[0]} and ${names[1]} watched this`
                : `Because ${names.length} friends watched this`;
          return { video: hydrateVideo(findVideo(r.videoId)), reason, friendIds: r.friendIds };
        });
        return paginate(items, { cursor, limit });
      },

      async continueWatching({ cursor, limit } = {}) {
        await delay();
        const items = Object.keys(db.progress)
          .map((id) => hydrateVideo(findVideo(id)))
          .filter(Boolean);
        return paginate(items, { cursor, limit });
      },

      async recommended({ cursor, limit } = {}) {
        await delay();
        const items = hydrateVideos(db.videos.filter((v) => !db.progress[v.id]));
        return paginate(items, { cursor, limit });
      },

      async related(videoId, { cursor, limit } = {}) {
        await delay();
        const v = findVideo(videoId);
        const items = hydrateVideos(
          db.videos.filter((x) => x.id !== videoId).sort((a) => (a.categoryId === v?.categoryId ? -1 : 1))
        );
        return paginate(items, { cursor, limit });
      },

      async recordProgress(videoId, seconds) {
        db.progress[videoId] = Math.max(0, Math.round(seconds));
        save();
        return true;
      },

      async setLiked(videoId, liked) {
        await delay();
        const v = findVideo(videoId);
        if (!v) throw new NotFoundError('Video');
        if (v.isLiked !== liked) v.likeCount += liked ? 1 : -1;
        v.isLiked = liked;
        save();
        return hydrateVideo(v);
      },

      async setSaved(videoId, saved) {
        await delay();
        const v = findVideo(videoId);
        if (!v) throw new NotFoundError('Video');
        v.isSaved = saved;
        save();
        return hydrateVideo(v);
      },

      /**
       * A real upload. The chosen file is stored as-is, probed for its actual
       * duration, and a poster frame is captured off the decoded video. The
       * resulting video appears everywhere immediately and survives a reload.
       *
       * @param {{file: File, title: string, description?: string,
       *          categoryId?: string, isExclusive?: boolean,
       *          onProgress?: (stage: string, pct: number) => void}} input
       */
      async upload({ file, title, description = '', categoryId, isExclusive = false, onProgress }) {
        const step = (stage, pct) => {
          try {
            onProgress?.(stage, pct);
          } catch {
            /* a reporting failure must not fail the upload */
          }
        };

        if (!file) {
          const err = new Error('Choose a video file to upload.');
          err.code = 'VALIDATION';
          throw err;
        }
        if (!isProbablyPlayable(file)) {
          const err = new Error(
            'That file is not a video this browser can play. Try an MP4 or WebM file.'
          );
          err.code = 'UNSUPPORTED_MEDIA';
          throw err;
        }
        if (!title?.trim()) {
          const err = new Error('Give your video a title.');
          err.code = 'VALIDATION';
          throw err;
        }
        if (!(await store.hasIndexedDB())) {
          const err = new Error(
            'This browser cannot store uploaded files, so the upload would be lost on reload.'
          );
          err.code = 'NO_STORAGE';
          throw err;
        }

        step('reading', 10);
        const probe = await probeVideo(file);

        const mediaId = newId('med');
        const posterId = probe.poster ? newId('med') : null;

        step('storing', 45);
        await store.putMedia({
          id: mediaId,
          kind: 'video',
          blob: file,
          type: file.type,
          name: file.name,
          size: file.size,
          createdAt: now(),
        });
        rememberMediaUrl(mediaId, file);

        if (posterId) {
          await store.putMedia({
            id: posterId,
            kind: 'poster',
            blob: probe.poster,
            type: probe.poster.type,
            name: `${file.name}.poster.jpg`,
            size: probe.poster.size,
            createdAt: now(),
          });
          rememberMediaUrl(posterId, probe.poster);
        }

        step('publishing', 85);
        const channel = findChannel(me().channelId);
        const video = {
          id: newId('vid'),
          title: title.trim(),
          description: description.trim(),
          durationSec: probe.durationSec,
          width: probe.width,
          height: probe.height,
          thumb: {
            bg: 'var(--surface-2)',
            ink: '#FFFFFF',
            caption: title.trim().slice(0, 40),
          },
          mediaId,
          posterId,
          fileName: file.name,
          fileSize: file.size,
          channelId: channel?.id || me().channelId,
          categoryId: categoryId || db.categories[0]?.id,
          viewCount: 0,
          likeCount: 0,
          dislikeCount: 0,
          publishedAt: now(),
          isExclusive: !!isExclusive,
          isLiked: false,
          isSaved: false,
        };

        db.videos.unshift(video);
        if (channel) channel.videoCount = (channel.videoCount || 0) + 1;
        db.notifications.unshift({
          id: newId('ntf'),
          kind: 'upload',
          text: `"${video.title}" is live on your channel`,
          href: `#/watch/${video.id}`,
          read: false,
          createdAt: now(),
        });
        await flush();
        bumpAchievement('ach_c_first', 1);
        bus.publish('videos', { type: 'uploaded', video: hydrateVideo(video) });
        step('done', 100);
        return hydrateVideo(video);
      },

      /** Replace a video's poster with the frame at `seconds`. */
      async setPosterAt(videoId, seconds) {
        const v = findVideo(videoId);
        if (!v?.mediaId) throw new NotFoundError('Uploaded video');
        const record = await store.getMedia(v.mediaId);
        if (!record?.blob) throw new NotFoundError('Video file');
        const poster = await posterAt(record.blob, seconds);
        if (!poster) throw new Error('Could not read a frame at that position.');
        if (v.posterId) {
          await store.deleteMedia(v.posterId);
          forgetMediaUrl(v.posterId);
        }
        const posterId = newId('med');
        await store.putMedia({
          id: posterId,
          kind: 'poster',
          blob: poster,
          type: poster.type,
          size: poster.size,
          createdAt: now(),
        });
        rememberMediaUrl(posterId, poster);
        v.posterId = posterId;
        await flush();
        return hydrateVideo(v);
      },

      async update(videoId, patch) {
        await delay();
        const v = findVideo(videoId);
        if (!v) throw new NotFoundError('Video');
        const allowed = ['title', 'description', 'categoryId', 'isExclusive'];
        for (const key of allowed) if (patch[key] !== undefined) v[key] = patch[key];
        if (patch.title) v.thumb = { ...v.thumb, caption: patch.title.slice(0, 40) };
        await flush();
        return hydrateVideo(v);
      },

      /** Delete an uploaded video and reclaim its bytes. */
      async remove(videoId) {
        const v = findVideo(videoId);
        if (!v) throw new NotFoundError('Video');
        if (v._demo) {
          const err = new Error('Demo videos are removed by turning demo content off in Settings.');
          err.code = 'DEMO_RECORD';
          throw err;
        }
        for (const id of [v.mediaId, v.posterId].filter(Boolean)) {
          await store.deleteMedia(id);
          forgetMediaUrl(id);
        }
        db.videos = db.videos.filter((x) => x.id !== videoId);
        db.reactions = db.reactions.filter((r) => r.videoId !== videoId);
        delete db.progress[videoId];
        const channel = findChannel(v.channelId);
        if (channel) channel.videoCount = Math.max(0, (channel.videoCount || 1) - 1);
        await flush();
        bus.publish('videos', { type: 'removed', videoId });
        return { ok: true };
      },

      /** Count a view. Real number, incremented once per watch session. */
      async recordView(videoId) {
        const v = findVideo(videoId);
        if (!v) return null;
        v.viewCount = (v.viewCount || 0) + 1;
        save();
        bumpAchievement('ach_v_watch100', 1);
        return v.viewCount;
      },

      subscribe(handler) {
        return bus.subscribe('videos', handler);
      },
    },

    // --------------------------------------------------------------- users
    users: {
      async me() {
        await delay();
        return clone(me());
      },
      async get(idOrHandle) {
        await delay();
        const u = findUser(idOrHandle);
        if (!u) throw new NotFoundError('User');
        return clone(u);
      },
      async update(patch) {
        await delay();
        Object.assign(me(), patch);
        save();
        return clone(me());
      },
      async search(query, { cursor, limit } = {}) {
        await delay();
        const q = (query || '').toLowerCase().replace(/^@/, '');
        const friendIds = new Set(db.friendships.map((f) => f.userId));
        const items = db.users
          .filter((u) => u.id !== db.meId)
          .filter(
            (u) =>
              !q ||
              u.displayName.toLowerCase().includes(q) ||
              u.handle.toLowerCase().includes(q)
          )
          .map((u) => ({ ...clone(u), isFriend: friendIds.has(u.id) }));
        return paginate(items, { cursor, limit });
      },
    },

    // ------------------------------------------------------------- friends
    friends: {
      async list({ cursor, limit } = {}) {
        await delay();
        const items = db.friendships
          .map((f) => {
            const user = findUser(f.userId);
            if (!user) return null;
            return {
              user: clone(user),
              presence: hydratePresence(db.presence[f.userId] || { userId: f.userId, status: 'offline', videoId: null, partyId: null, updatedAt: now() }),
              friendsSince: f.since,
              source: f.source,
            };
          })
          .filter(Boolean)
          .sort((a, b) => statusRank(a.presence.status) - statusRank(b.presence.status));
        return paginate(items, { cursor, limit });
      },

      async requests({ cursor, limit } = {}) {
        await delay();
        const items = db.friendRequests.map((r) => ({ ...clone(r), user: clone(findUser(r.userId)) }));
        return paginate(items, { cursor, limit });
      },

      /** §1 — add friends from your contacts. */
      async contacts({ cursor, limit } = {}) {
        await delay();
        const friendIds = new Set(db.friendships.map((f) => f.userId));
        const items = db.contacts
          .filter((c) => !friendIds.has(c.userId))
          .map((c) => ({ ...clone(c), user: clone(findUser(c.userId)) }))
          .filter((c) => c.user);
        return paginate(items, { cursor, limit });
      },

      async add(userId, source = 'search') {
        await delay();
        if (db.friendships.some((f) => f.userId === userId)) return { ok: true, already: true };
        db.friendships.push({ userId, since: now(), source });
        db.friendRequests = db.friendRequests.filter((r) => r.userId !== userId);
        if (!db.presence[userId]) {
          db.presence[userId] = { userId, status: 'offline', videoId: null, partyId: null, updatedAt: now() };
        }
        save();
        bus.publish('presence', { type: 'friend-added', userId });
        bumpAchievement('ach_v_friends', 1);
        return { ok: true };
      },

      async remove(userId) {
        await delay();
        db.friendships = db.friendships.filter((f) => f.userId !== userId);
        save();
        bus.publish('presence', { type: 'friend-removed', userId });
        return { ok: true };
      },

      async accept(requestId) {
        await delay();
        const req = db.friendRequests.find((r) => r.id === requestId);
        if (!req) throw new NotFoundError('Request');
        db.friendRequests = db.friendRequests.filter((r) => r.id !== requestId);
        db.friendships.push({ userId: req.userId, since: now(), source: 'search' });
        save();
        bus.publish('presence', { type: 'friend-added', userId: req.userId });
        bumpAchievement('ach_v_friends', 1);
        return { ok: true };
      },

      async decline(requestId) {
        await delay();
        db.friendRequests = db.friendRequests.filter((r) => r.id !== requestId);
        save();
        return { ok: true };
      },
    },

    // ------------------------------------------------------------ presence
    presence: {
      async list() {
        await delay();
        const friendIds = db.friendships.map((f) => f.userId);
        const items = friendIds
          .map((id) => db.presence[id])
          .filter(Boolean)
          .map(hydratePresence)
          .sort((a, b) => statusRank(a.status) - statusRank(b.status));
        return paginate(items, { limit: 100 });
      },
      /** Live stream of presence changes. Returns unsubscribe. */
      subscribe(handler) {
        return bus.subscribe('presence', handler);
      },
      /** §1 — sharing is a choice. */
      async setSharing(enabled) {
        await delay();
        me().shareWatchActivity = enabled;
        db.prefs.shareWatchActivity = enabled;
        save();
        bus.publish('presence', { type: 'sharing-changed', enabled });
        return clone(me());
      },
      /** Broadcast what I'm watching, if I've opted in. */
      async setMyActivity({ videoId = null, partyId = null, status = 'online', positionSec = 0 }) {
        db.presence[db.meId] = {
          userId: db.meId,
          status: me().shareWatchActivity ? status : 'online',
          videoId: me().shareWatchActivity ? videoId : null,
          partyId,
          positionSec,
          updatedAt: now(),
        };
        bus.publish('presence', { type: 'changed', userId: db.meId });
        return true;
      },
    },

    // --------------------------------------------------------------- chats
    chats: {
      async list({ cursor, limit } = {}) {
        await delay();
        const items = db.chats
          .map(hydrateChat)
          .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
        return paginate(items, { cursor, limit });
      },
      async get(chatId) {
        await delay();
        const c = db.chats.find((x) => x.id === chatId);
        if (!c) throw new NotFoundError('Chat');
        return hydrateChat(c);
      },
      async messages(chatId, { cursor, limit = 60 } = {}) {
        await delay();
        const items = db.messages.filter((m) => m.chatId === chatId).map(hydrateMessage);
        return paginate(items, { cursor, limit });
      },
      async send(chatId, { text = '', videoId = null } = {}) {
        await delay();
        const chat = db.chats.find((x) => x.id === chatId);
        if (!chat) throw new NotFoundError('Chat');
        const msg = {
          id: newId('msg'),
          chatId,
          authorId: db.meId,
          text,
          videoId,
          createdAt: now(),
        };
        db.messages.push(msg);
        chat.updatedAt = msg.createdAt;
        chat.unreadCount = 0;
        save();
        bus.publish(`chat:${chatId}`, { type: 'message', message: hydrateMessage(msg) });
        return hydrateMessage(msg);
      },
      /** §3 — group chats. The 30-person cap is an entitlement decision, taken
       *  in exactly one place. */
      async create({ memberIds = [], name = '' } = {}) {
        await delay();
        const limit = groupChatLimit();
        if (memberIds.length + 1 > limit) {
          const err = new Error(
            `Group chats are limited to ${limit} people. YouTube VIP raises this limit.`
          );
          err.code = 'MEMBER_LIMIT';
          err.limit = limit;
          throw err;
        }
        const chat = {
          id: newId('cht'),
          kind: memberIds.length > 1 ? 'group' : 'direct',
          name: name || memberIds.map((id) => findUser(id)?.displayName).filter(Boolean).join(', '),
          memberIds: [db.meId, ...memberIds],
          unreadCount: 0,
          updatedAt: now(),
        };
        db.chats.unshift(chat);
        save();
        bumpAchievement('ach_v_social', 1);
        return hydrateChat(chat);
      },
      async addMembers(chatId, userIds) {
        await delay();
        const chat = db.chats.find((x) => x.id === chatId);
        if (!chat) throw new NotFoundError('Chat');
        const limit = groupChatLimit();
        if (chat.memberIds.length + userIds.length > limit) {
          const err = new Error(
            `This group is at its ${limit}-person limit. YouTube VIP raises it.`
          );
          err.code = 'MEMBER_LIMIT';
          err.limit = limit;
          throw err;
        }
        chat.memberIds.push(...userIds.filter((id) => !chat.memberIds.includes(id)));
        chat.kind = 'group';
        save();
        bus.publish(`chat:${chatId}`, { type: 'members', memberIds: chat.memberIds });
        return hydrateChat(chat);
      },
      async markRead(chatId) {
        const chat = db.chats.find((x) => x.id === chatId);
        if (chat) chat.unreadCount = 0;
        save();
        return true;
      },
      subscribe(chatId, handler) {
        return bus.subscribe(`chat:${chatId}`, handler);
      },
      async limits() {
        return { maxMembers: groupChatLimit(), standardMax: 30, isVIP: isVIP() };
      },
    },

    // ------------------------------------------------------------- parties
    parties: {
      async list({ cursor, limit } = {}) {
        await delay();
        return paginate(db.parties.map(hydrateParty), { cursor, limit });
      },
      async get(partyId) {
        await delay();
        const p = db.parties.find((x) => x.id === partyId);
        if (!p) throw new NotFoundError('Watch party');
        return hydrateParty(p);
      },
      /** §4 — up to 30 people. */
      async create({ videoId, inviteeIds = [], name } = {}) {
        await delay();
        const video = findVideo(videoId);
        if (!video) throw new NotFoundError('Video');
        const party = {
          id: newId('pty'),
          name: name || video.title,
          hostId: db.meId,
          videoId,
          participants: [
            { userId: db.meId, isHost: true, cameraOn: false, micOn: true, joinedAt: now() },
            ...inviteeIds.map((id) => ({
              userId: id,
              isHost: false,
              cameraOn: Math.random() > 0.5,
              micOn: true,
              joinedAt: now(),
            })),
          ],
          participantLimit: 30,
          positionSec: 0,
          playing: true,
          startedAt: now(),
        };
        db.parties.unshift(party);
        save();
        bumpAchievement('ach_v_party', 1);
        return hydrateParty(party);
      },
      async join(partyId) {
        await delay();
        const p = db.parties.find((x) => x.id === partyId);
        if (!p) throw new NotFoundError('Watch party');
        if (p.participants.length >= p.participantLimit) {
          const err = new Error('This watch party is full (30 people).');
          err.code = 'PARTY_FULL';
          throw err;
        }
        if (!p.participants.some((pt) => pt.userId === db.meId)) {
          p.participants.push({
            userId: db.meId,
            isHost: false,
            cameraOn: false,
            micOn: true,
            joinedAt: now(),
          });
          bumpAchievement('ach_v_party', 1);
        }
        save();
        bus.publish(`party:${partyId}`, { type: 'join', userId: db.meId });
        return hydrateParty(p);
      },
      async leave(partyId) {
        await delay();
        const p = db.parties.find((x) => x.id === partyId);
        if (!p) return { ok: true };
        p.participants = p.participants.filter((pt) => pt.userId !== db.meId);
        save();
        bus.publish(`party:${partyId}`, { type: 'leave', userId: db.meId });
        return { ok: true };
      },
      /** Shared transport only. Personal settings never come through here. */
      async setPlayback(partyId, { positionSec, playing }) {
        const p = db.parties.find((x) => x.id === partyId);
        if (!p) throw new NotFoundError('Watch party');
        if (positionSec != null) p.positionSec = positionSec;
        if (playing != null) p.playing = playing;
        bus.publish(`party:${partyId}`, {
          type: 'playback',
          positionSec: p.positionSec,
          playing: p.playing,
          byUserId: db.meId,
        });
        return { positionSec: p.positionSec, playing: p.playing };
      },
      /** §4 — captions, quality and filters are per-participant. Stored locally,
       *  never broadcast. */
      async setLocalSettings(partyId, patch) {
        db.partyLocalSettings[partyId] = { ...(db.partyLocalSettings[partyId] || {}), ...patch };
        save();
        return clone(db.partyLocalSettings[partyId]);
      },
      async getLocalSettings(partyId) {
        return clone(
          db.partyLocalSettings[partyId] || {
            captions: db.prefs.captionsOn,
            captionLanguage: 'en',
            quality: db.prefs.quality,
            filter: db.prefs.defaultFilter,
            volume: 1,
            playbackRate: 1,
          }
        );
      },
      async setDevice(partyId, { cameraOn, micOn }) {
        const p = db.parties.find((x) => x.id === partyId);
        const self = p?.participants.find((pt) => pt.userId === db.meId);
        if (self) {
          if (cameraOn != null) self.cameraOn = cameraOn;
          if (micOn != null) self.micOn = micOn;
          bus.publish(`party:${partyId}`, { type: 'device', userId: db.meId });
        }
        save();
        return { ok: true };
      },
      async sendChat(partyId, text) {
        const msg = {
          id: newId('msg'),
          chatId: partyId,
          authorId: db.meId,
          text,
          videoId: null,
          createdAt: now(),
        };
        db.partyChat[partyId] = db.partyChat[partyId] || [];
        db.partyChat[partyId].push(msg);
        bus.publish(`party:${partyId}`, { type: 'chat', message: hydrateMessage(msg) });
        return hydrateMessage(msg);
      },
      async chat(partyId) {
        await delay();
        return paginate((db.partyChat[partyId] || []).map(hydrateMessage), { limit: 200 });
      },
      async sendEmote(partyId, emoji) {
        bus.publish(`party:${partyId}`, { type: 'emote', emoji, userId: db.meId });
        return { ok: true };
      },
      subscribe(partyId, handler) {
        return bus.subscribe(`party:${partyId}`, handler);
      },
    },

    // --------------------------------------------------------------- clubs
    clubs: {
      async list({ cursor, limit } = {}) {
        await delay();
        const items = db.clubs.map((c) => ({ ...clone(c), channel: clone(findChannel(c.channelId)) }));
        return paginate(items, { cursor, limit });
      },
      async get(clubId) {
        await delay();
        const c = db.clubs.find((x) => x.id === clubId || x.channelId === clubId);
        if (!c) throw new NotFoundError('Club');
        return { ...clone(c), channel: clone(findChannel(c.channelId)) };
      },
      async messages(clubId, { cursor, limit = 60 } = {}) {
        await delay();
        const items = db.clubMessages.filter((m) => m.chatId === clubId).map(hydrateMessage);
        return paginate(items, { cursor, limit });
      },
      async post(clubId, { text = '', videoId = null } = {}) {
        await delay();
        const msg = { id: newId('msg'), chatId: clubId, authorId: db.meId, text, videoId, createdAt: now() };
        db.clubMessages.push(msg);
        save();
        bus.publish(`club:${clubId}`, { type: 'message', message: hydrateMessage(msg) });
        return hydrateMessage(msg);
      },
      async join(clubId) {
        await delay();
        const c = db.clubs.find((x) => x.id === clubId);
        if (c && !c.isMember) {
          c.isMember = true;
          c.memberCount += 1;
        }
        save();
        return clone(c);
      },
      async leave(clubId) {
        await delay();
        const c = db.clubs.find((x) => x.id === clubId);
        if (c && c.isMember) {
          c.isMember = false;
          c.memberCount -= 1;
        }
        save();
        return clone(c);
      },
      subscribe(clubId, handler) {
        return bus.subscribe(`club:${clubId}`, handler);
      },

      // §6 — Bounty Board
      bounties: {
        async list(clubId, { status = 'active', cursor, limit = 20 } = {}) {
          await delay();
          let items = db.bounties.filter((b) => b.clubId === clubId);
          if (status === 'completed') items = items.filter((b) => b.status === 'completed');
          else if (status === 'mine') items = items.filter((b) => b.authorId === db.meId);
          else items = items.filter((b) => b.status === 'active');
          items = items.map(hydrateBounty).sort((a, b) => b.votes - a.votes);
          return paginate(items, { cursor, limit });
        },
        async create(clubId, { title, description = '' }) {
          await delay();
          if (!title || !title.trim()) {
            const err = new Error('Give your bounty a title.');
            err.code = 'VALIDATION';
            throw err;
          }
          const bounty = {
            id: newId('bty'),
            clubId,
            title: title.trim(),
            description: description.trim(),
            authorId: db.meId,
            votes: 1,
            status: 'active',
            fulfilledVideoId: null,
            createdAt: now(),
          };
          db.bounties.unshift(bounty);
          db.bountyVotes.push(bounty.id);
          save();
          bus.publish(`club:${clubId}`, { type: 'bounty-created', bounty: hydrateBounty(bounty) });
          return hydrateBounty(bounty);
        },
        async vote(bountyId, up = true) {
          await delay();
          const b = db.bounties.find((x) => x.id === bountyId);
          if (!b) throw new NotFoundError('Bounty');
          const had = db.bountyVotes.includes(bountyId);
          if (up && !had) {
            db.bountyVotes.push(bountyId);
            b.votes += 1;
          } else if (!up && had) {
            db.bountyVotes = db.bountyVotes.filter((id) => id !== bountyId);
            b.votes -= 1;
          }
          save();
          bus.publish(`club:${b.clubId}`, { type: 'bounty-vote', bounty: hydrateBounty(b) });
          return hydrateBounty(b);
        },
      },
    },

    // ----------------------------------------------------------- reactions
    /** §7 — notes and emoticons pinned to a moment in a video. */
    reactions: {
      async forVideo(videoId, { cursor, limit = 100 } = {}) {
        await delay();
        const items = db.reactions
          .filter((r) => r.videoId === videoId)
          .map((r) => ({ ...clone(r), author: clone(findUser(r.authorId)) }))
          .sort((a, b) => a.atSec - b.atSec);
        return paginate(items, { cursor, limit });
      },
      async create({ videoId, atSec, emoji, note = '' }) {
        await delay();
        const r = {
          id: newId('rct'),
          videoId,
          authorId: db.meId,
          atSec: Math.max(0, Math.round(atSec)),
          emoji,
          note: note.trim(),
          createdAt: now(),
        };
        db.reactions.push(r);
        save();
        bus.publish(`reactions:${videoId}`, {
          type: 'created',
          reaction: { ...clone(r), author: clone(me()) },
        });
        bumpAchievement('ach_v_reactor', 1);
        return { ...clone(r), author: clone(me()) };
      },
      async remove(reactionId) {
        await delay();
        const r = db.reactions.find((x) => x.id === reactionId);
        db.reactions = db.reactions.filter((x) => x.id !== reactionId);
        save();
        if (r) bus.publish(`reactions:${r.videoId}`, { type: 'removed', reactionId });
        return { ok: true };
      },
      subscribe(videoId, handler) {
        return bus.subscribe(`reactions:${videoId}`, handler);
      },
    },

    // -------------------------------------------------------- achievements
    /** §11 — two separate systems. */
    achievements: {
      async viewer(userId = db.meId) {
        await delay();
        const items = db.achievements
          .filter((a) => a.system === 'viewer')
          .map((a) => ({ ...clone(a), progress: Math.min(1, a.current / a.target) }));
        return summarise(items, userId);
      },
      async creator(userId = db.meId) {
        await delay();
        const items = db.achievements
          .filter((a) => a.system === 'creator')
          .map((a) => ({ ...clone(a), progress: Math.min(1, a.current / a.target) }));
        return summarise(items, userId);
      },
      /** Publicly visible on a profile — the showcase subset. */
      async showcase(userId = db.meId, count = 6) {
        await delay();
        const items = db.achievements
          .filter((a) => a.unlockedAt)
          .sort((a, b) => tierRank(b.tier) - tierRank(a.tier))
          .slice(0, count)
          .map((a) => ({ ...clone(a), progress: 1 }));
        return { items, nextCursor: null, total: items.length };
      },
    },

    // ------------------------------------------------------------ channels
    channels: {
      async get(idOrHandle) {
        await delay();
        const c = findChannel(idOrHandle);
        if (!c) throw new NotFoundError('Channel');
        return clone(c);
      },
      async videos(channelId, { cursor, limit } = {}) {
        await delay();
        const items = hydrateVideos(db.videos.filter((v) => v.channelId === channelId));
        return paginate(items, { cursor, limit });
      },
      async setSubscribed(channelId, subscribed) {
        await delay();
        const c = findChannel(channelId);
        if (!c) throw new NotFoundError('Channel');
        if (c.isSubscribed !== subscribed) c.subscriberCount += subscribed ? 1 : -1;
        c.isSubscribed = subscribed;
        save();
        return clone(c);
      },
      async subscriptions({ cursor, limit } = {}) {
        await delay();
        return paginate(db.channels.filter((c) => c.isSubscribed).map(clone), { cursor, limit });
      },
    },

    // ----------------------------------------------------------- playlists
    playlists: {
      async list(userId = db.meId, { publicOnly = false } = {}) {
        await delay();
        let items = db.playlists.filter((p) => p.ownerId === userId);
        if (publicOnly) items = items.filter((p) => p.isPublic);
        return paginate(items.map(clone), { limit: 50 });
      },
      async get(playlistId) {
        await delay();
        const p = db.playlists.find((x) => x.id === playlistId);
        if (!p) throw new NotFoundError('Playlist');
        return { ...clone(p), videos: hydrateVideos(p.videoIds.map(findVideo).filter(Boolean)) };
      },
    },

    // -------------------------------------------------------- entitlements
    /** §13 — the ONE place VIP is decided. Every gated capability asks here. */
    entitlements: {
      async get() {
        return clone({ ...db.entitlements, groupChatLimit: groupChatLimit() });
      },
      /** Free to activate today. When VIP becomes paid, a payment step is
       *  inserted before this call — the call itself does not change. */
      async setVIP(enabled) {
        await delay();
        db.entitlements.isVIP = enabled;
        db.entitlements.vipSince = enabled ? now() : null;
        db.entitlements.features = enabled ? [...VIP_FEATURES] : [];
        if (!enabled && db.prefs.theme !== 'teal') {
          // Revoking VIP cleanly reverts the standard experience, branding included.
          db.prefs.theme = 'teal';
        }
        save();
        bus.publish('entitlements', { isVIP: enabled });
        return clone({ ...db.entitlements, groupChatLimit: groupChatLimit() });
      },
      /** Single capability check. Never scatter `isVIP` tests across screens. */
      async can(feature) {
        return isVIP() || !VIP_FEATURES.includes(feature);
      },
      subscribe(handler) {
        return bus.subscribe('entitlements', handler);
      },
    },

    // --------------------------------------------------------------- prefs
    prefs: {
      async get() {
        return clone(db.prefs);
      },
      async set(patch) {
        await delay();
        Object.assign(db.prefs, patch);
        save();
        bus.publish('prefs', clone(db.prefs));
        return clone(db.prefs);
      },
      async backgrounds() {
        await delay();
        return paginate(db.backgrounds.map(clone), { limit: 50 });
      },
      async filters() {
        await delay();
        return paginate(db.filters.map(clone), { limit: 50 });
      },
      subscribe(handler) {
        return bus.subscribe('prefs', handler);
      },
    },

    // ------------------------------------------------------- notifications
    notifications: {
      async list({ cursor, limit = 20 } = {}) {
        await delay();
        return paginate(db.notifications.map(clone), { cursor, limit });
      },
      async markAllRead() {
        db.notifications.forEach((n) => (n.read = true));
        save();
        return true;
      },
      subscribe(handler) {
        return bus.subscribe('notifications', handler);
      },
    },

    // -------------------------------------------------------------- search
    async search(query) {
      await delay();
      const q = (query || '').toLowerCase();
      if (!q) return { videos: [], channels: [], users: [] };
      return {
        videos: hydrateVideos(db.videos.filter((v) => v.title.toLowerCase().includes(q))).slice(0, 12),
        channels: db.channels.filter((c) => c.name.toLowerCase().includes(q)).map(clone).slice(0, 6),
        users: db.users
          .filter((u) => u.id !== db.meId)
          .filter((u) => u.displayName.toLowerCase().includes(q) || u.handle.toLowerCase().includes(q))
          .map(clone)
          .slice(0, 6),
      };
    },
  };

  // ---------------------------------------------------------------- internals
  function summarise(items, userId) {
    const unlocked = items.filter((a) => a.unlockedAt).length;
    return {
      items,
      nextCursor: null,
      total: items.length,
      unlocked,
      userId,
      points: items.filter((a) => a.unlockedAt).reduce((n, a) => n + tierRank(a.tier) * 25, 0),
    };
  }

  function bumpAchievement(id, by) {
    const a = db.achievements.find((x) => x.id === id);
    if (!a) return;
    a.current = Math.min(a.target, a.current + by);
    if (a.current >= a.target && !a.unlockedAt) {
      a.unlockedAt = now();
      bus.publish('notifications', {
        type: 'achievement',
        achievement: clone(a),
      });
    }
    save();
  }

  return api;
}

const VIP_FEATURES = [
  'branding.gold',
  'theme.classic',
  'chat.largeGroups',
  'customization.extra',
  'filters.extra',
  'profile.borders',
  'ads.none',
];

const statusRank = (s) =>
  ({ party: 0, watching: 1, online: 2, paused: 3, offline: 4 })[s] ?? 5;
const tierRank = (t) => ({ bronze: 1, silver: 2, gold: 3, platinum: 4 })[t] ?? 0;
