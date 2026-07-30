/**
 * The live application document.
 *
 * YouTube 2 is a real local-first app: by default this starts as YOUR empty
 * account — one user, one channel, no videos, no friends. Everything that
 * appears afterwards is something you actually did.
 *
 * Demo content is opt-in (Settings → Demo content). Enabling it merges
 * `services/demo/fixtures.js` into this document and tags every record it added
 * with `_demo: true`, so turning it off removes exactly those records and never
 * touches anything real.
 */

import { fixtures, fixtureIds } from '../demo/fixtures.js';
import * as store from './store.js';

/* Categories, home backgrounds and video filters are product taxonomy, not
   sample content — they must exist with or without demo mode. They are authored
   in the fixtures file to keep one source of truth. */
const TAXONOMY = {
  categories: fixtures.categories,
  backgrounds: fixtures.backgrounds,
  filters: fixtures.filters,
};

const nowIso = () => new Date().toISOString();

/** A fresh, real account. */
function emptyDoc() {
  const meId = 'usr_local';
  const channelId = 'chn_local';
  return {
    version: 1,
    meId,
    demoEnabled: false,
    createdAt: nowIso(),

    ...structuredClone(TAXONOMY),

    users: [
      {
        id: meId,
        handle: '@you',
        displayName: 'You',
        avatar: {
          bg: 'linear-gradient(135deg,#0d2733 0%,#1a1030 100%)',
          ink: '#FFFFFF',
          caption: '🙂',
        },
        bio: '',
        joinedAt: nowIso(),
        isVIP: false,
        channelId,
        friendCount: 0,
        shareWatchActivity: true,
        publicPlaylistIds: [],
        showSubscriptions: true,
      },
    ],
    channels: [
      {
        id: channelId,
        handle: '@you',
        name: 'Your Channel',
        avatar: {
          bg: 'linear-gradient(135deg,#0d2733 0%,#1a1030 100%)',
          ink: '#FFFFFF',
          caption: '🙂',
        },
        banner: null,
        subscriberCount: 0,
        videoCount: 0,
        description: '',
        joinedAt: nowIso(),
        isSubscribed: false,
        clubId: null,
        ownerId: meId,
      },
    ],

    videos: [],
    friendRecommendations: [],
    friendships: [],
    friendRequests: [],
    contacts: [],
    presence: {},
    chats: [],
    messages: [],
    parties: [],
    partyChat: {},
    partyLocalSettings: {},
    clubs: [],
    clubMessages: [],
    bounties: [],
    bountyVotes: [],
    achievements: realAchievements(),
    playlists: [],
    reactions: [],
    notifications: [],
    progress: {},

    prefs: {
      backgroundId: 'bg_none',
      backgroundCss: 'none',
      backgroundUrl: null,
      backgroundScrim: 0.55,
      theme: 'teal',
      defaultFilter: 'none',
      captionsOn: false,
      quality: 'auto',
      reduceMotion: false,
      shareWatchActivity: true,
    },
    entitlements: { isVIP: false, vipSince: null, features: [] },
  };
}

/**
 * Achievements are a real product feature, so a real account starts with the
 * full set at zero progress. Taken from the fixture definitions with progress
 * reset — the definitions are the product, the progress is the demo.
 */
function realAchievements() {
  return (fixtures.achievements || []).map((a) => ({
    ...structuredClone(a),
    current: 0,
    progress: 0,
    unlockedAt: null,
  }));
}

/** The live document. Mutated in place by the API; never reassigned. */
export const db = emptyDoc();

/* ------------------------------------------------------------------ */
/* Persistence                                                         */
/* ------------------------------------------------------------------ */

/** Blob URLs for stored media, keyed by mediaId. Rebuilt every session —
 *  object URLs cannot be persisted, so only the mediaId ever is. */
const mediaUrls = new Map();

export const mediaUrl = (mediaId) => (mediaId ? mediaUrls.get(mediaId) || null : null);

export function rememberMediaUrl(mediaId, blob) {
  if (!mediaId || !blob) return null;
  const existing = mediaUrls.get(mediaId);
  if (existing) return existing;
  const url = URL.createObjectURL(blob);
  mediaUrls.set(mediaId, url);
  return url;
}

export function forgetMediaUrl(mediaId) {
  const url = mediaUrls.get(mediaId);
  if (url) URL.revokeObjectURL(url);
  mediaUrls.delete(mediaId);
}

let saveTimer = null;

/** Debounced write-behind. Callers can treat it as fire-and-forget. */
export function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    store.writeState(db);
  }, 120);
}

/** Immediate flush — used before anything destructive. */
export const flush = () => store.writeState(db);

/** Load the persisted document and rebuild media URLs. Call once at boot. */
export async function initDb() {
  const saved = await store.readState();
  if (saved && typeof saved === 'object' && saved.meId) {
    // Merge onto the fresh doc so a document written by an older build still
    // gains any keys added since.
    const fresh = emptyDoc();
    for (const key of Object.keys(fresh)) {
      if (saved[key] === undefined) saved[key] = fresh[key];
    }
    // Taxonomy always comes from code, never from the saved copy.
    Object.assign(saved, structuredClone(TAXONOMY));
    for (const key of Object.keys(db)) delete db[key];
    Object.assign(db, saved);
  }

  for (const record of await store.allMedia()) {
    if (record?.blob) rememberMediaUrl(record.id, record.blob);
  }

  return db;
}

/* ------------------------------------------------------------------ */
/* Demo content                                                        */
/* ------------------------------------------------------------------ */

const DEMO_ARRAYS = [
  'users',
  'channels',
  'videos',
  'chats',
  'messages',
  'parties',
  'clubs',
  'clubMessages',
  'bounties',
  'playlists',
  'reactions',
  'notifications',
  'friendRequests',
  'contacts',
  'friendships',
  'friendRecommendations',
];

export const isDemoEnabled = () => !!db.demoEnabled;

/**
 * Merge the sample world in. Records are tagged `_demo: true` so they can be
 * removed again precisely. Real content is never modified.
 */
export function enableDemo() {
  if (db.demoEnabled) return db;
  const f = structuredClone(fixtures);

  // The fixture world has its own signed-in user. The real account stays the
  // signed-in one, so every reference to the fixture's "me" is rewritten to
  // point at the real account — otherwise your own demo messages come back
  // looking like someone else's.
  remapSelf(f, fixtures.meId, db.meId);

  const tag = (x) => ({ ...x, _demo: true });

  for (const key of DEMO_ARRAYS) {
    const incoming = (f[key] || []).map(tag);
    if (key === 'friendships' || key === 'friendRecommendations') {
      db[key] = [...db[key], ...incoming];
    } else {
      const existing = new Set(db[key].map((x) => x.id));
      db[key] = [...db[key], ...incoming.filter((x) => !existing.has(x.id))];
    }
  }

  Object.assign(db.presence, f.presence);
  Object.assign(db.partyChat, f.partyChat);
  Object.assign(db.progress, f.progress);
  db.bountyVotes = [...new Set([...db.bountyVotes, ...(f.bountyVotes || [])])];

  // Demo achievement progress, applied only to achievements at zero.
  for (const a of f.achievements || []) {
    const mine = db.achievements.find((x) => x.id === a.id);
    if (mine && !mine.unlockedAt && !mine.current) {
      mine.current = a.current;
      mine.progress = a.progress;
      mine.unlockedAt = a.unlockedAt;
      mine._demoProgress = true;
    }
  }

  // The demo world's signed-in user is a fixture; keep the real account and
  // simply give it the demo social graph.
  db.demoEnabled = true;
  save();
  return db;
}

/**
 * Rewrite every reference to the fixture's signed-in user so it points at the
 * real account, and drop the fixture user record itself. Mutates `f` in place.
 */
function remapSelf(f, fromId, toId) {
  if (!fromId || fromId === toId) return;

  f.users = (f.users || []).filter((u) => u.id !== fromId);
  f.friendships = (f.friendships || []).filter((x) => x.userId !== fromId);
  f.contacts = (f.contacts || []).filter((x) => x.userId !== fromId);
  f.friendRequests = (f.friendRequests || []).filter((x) => x.userId !== fromId);
  delete f.presence?.[fromId];

  for (const m of f.messages || []) if (m.authorId === fromId) m.authorId = toId;
  for (const m of f.clubMessages || []) if (m.authorId === fromId) m.authorId = toId;
  for (const r of f.reactions || []) if (r.authorId === fromId) r.authorId = toId;
  for (const b of f.bounties || []) if (b.authorId === fromId) b.authorId = toId;
  for (const p of f.playlists || []) if (p.ownerId === fromId) p.ownerId = toId;

  for (const c of f.chats || []) {
    c.memberIds = [...new Set((c.memberIds || []).map((id) => (id === fromId ? toId : id)))];
  }
  for (const p of f.parties || []) {
    if (p.hostId === fromId) p.hostId = toId;
    const seen = new Set();
    p.participants = (p.participants || [])
      .map((pt) => (pt.userId === fromId ? { ...pt, userId: toId } : pt))
      .filter((pt) => (seen.has(pt.userId) ? false : seen.add(pt.userId)));
  }
  for (const list of Object.values(f.partyChat || {})) {
    for (const m of list) if (m.authorId === fromId) m.authorId = toId;
  }
  for (const r of f.friendRecommendations || []) {
    r.friendIds = (r.friendIds || []).filter((id) => id !== fromId);
  }
}

/** Remove every demo record. Anything you created stays. */
export function disableDemo() {
  if (!db.demoEnabled) return db;
  const ids = fixtureIds();

  for (const key of DEMO_ARRAYS) {
    db[key] = db[key].filter((x) => !x._demo);
  }

  for (const userId of ids.friendUserIds) delete db.presence[userId];
  for (const id of Object.keys(db.presence)) {
    if (ids.users.includes(id)) delete db.presence[id];
  }
  for (const id of ids.parties) delete db.partyChat[id];
  for (const id of ids.videos) delete db.progress[id];
  db.bountyVotes = db.bountyVotes.filter((id) => !ids.bounties.includes(id));

  for (const a of db.achievements) {
    if (a._demoProgress) {
      a.current = 0;
      a.progress = 0;
      a.unlockedAt = null;
      delete a._demoProgress;
    }
  }

  db.demoEnabled = false;
  save();
  return db;
}

/** Full reset — real content included. Destructive; the UI must confirm first. */
export async function resetEverything() {
  await store.wipeAll();
  for (const url of mediaUrls.values()) URL.revokeObjectURL(url);
  mediaUrls.clear();
  const fresh = emptyDoc();
  for (const key of Object.keys(db)) delete db[key];
  Object.assign(db, fresh);
  await flush();
  return db;
}

export { store };
