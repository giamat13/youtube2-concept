/**
 * Local persistence — IndexedDB.
 *
 * YouTube 2 runs as a real application against this store. Uploaded videos are
 * real files kept as blobs; everything else (channels, reactions, chats, clubs,
 * prefs) is a JSON document. Nothing here is simulated.
 *
 * Object stores
 *   state  key 'db'        the whole application document
 *   media  key mediaId     { id, blob, type, name, size, kind }  video + poster files
 *
 * Falls back to localStorage for the JSON document when IndexedDB is
 * unavailable (private mode, ancient browser). Media uploads require IndexedDB
 * — the UI must say so rather than pretend a file was saved.
 */

const DB_NAME = 'youtube2';
const DB_VERSION = 1;
const STATE_KEY = 'db';
const LS_KEY = 'yt2.state.v1';

let dbPromise = null;

function open() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (!globalThis.indexedDB) {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const idb = req.result;
      if (!idb.objectStoreNames.contains('state')) idb.createObjectStore('state');
      if (!idb.objectStoreNames.contains('media')) idb.createObjectStore('media', { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error('IndexedDB blocked by another tab'));
  }).catch((err) => {
    console.warn('[store] IndexedDB unavailable, falling back to localStorage:', err.message);
    return null;
  });
  return dbPromise;
}

function tx(idb, storeName, mode, fn) {
  return new Promise((resolve, reject) => {
    const t = idb.transaction(storeName, mode);
    const store = t.objectStore(storeName);
    let result;
    try {
      result = fn(store);
    } catch (err) {
      reject(err);
      return;
    }
    t.oncomplete = () => resolve(result?.result !== undefined ? result.result : result);
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error || new Error('transaction aborted'));
  });
}

export async function hasIndexedDB() {
  return !!(await open());
}

/* ------------------------------------------------------------------ */
/* Application document                                                */
/* ------------------------------------------------------------------ */

export async function readState() {
  const idb = await open();
  if (idb) {
    try {
      return await tx(idb, 'state', 'readonly', (s) => s.get(STATE_KEY));
    } catch (err) {
      console.warn('[store] state read failed', err);
    }
  }
  try {
    const raw = globalThis.localStorage?.getItem(LS_KEY);
    return raw ? JSON.parse(raw) : undefined;
  } catch {
    return undefined;
  }
}

let writeChain = Promise.resolve();

/** Serialised so rapid successive saves cannot interleave. */
export function writeState(doc) {
  writeChain = writeChain.then(async () => {
    const idb = await open();
    if (idb) {
      try {
        await tx(idb, 'state', 'readwrite', (s) => s.put(doc, STATE_KEY));
        return;
      } catch (err) {
        console.warn('[store] state write failed', err);
      }
    }
    try {
      globalThis.localStorage?.setItem(LS_KEY, JSON.stringify(doc));
    } catch {
      /* Out of quota — the session keeps working from memory. */
    }
  });
  return writeChain;
}

/* ------------------------------------------------------------------ */
/* Media blobs — real uploaded files                                   */
/* ------------------------------------------------------------------ */

export async function putMedia(record) {
  const idb = await open();
  if (!idb) throw new Error('This browser cannot store uploaded files (IndexedDB unavailable).');
  await tx(idb, 'media', 'readwrite', (s) => s.put(record));
  return record.id;
}

export async function getMedia(id) {
  const idb = await open();
  if (!idb) return undefined;
  try {
    return await tx(idb, 'media', 'readonly', (s) => s.get(id));
  } catch {
    return undefined;
  }
}

export async function deleteMedia(id) {
  const idb = await open();
  if (!idb) return;
  try {
    await tx(idb, 'media', 'readwrite', (s) => s.delete(id));
  } catch (err) {
    console.warn('[store] media delete failed', err);
  }
}

export async function allMedia() {
  const idb = await open();
  if (!idb) return [];
  try {
    return (await tx(idb, 'media', 'readonly', (s) => s.getAll())) || [];
  } catch {
    return [];
  }
}

/** Bytes used by stored media, and the browser's quota when it will tell us. */
export async function usage() {
  let used = 0;
  for (const m of await allMedia()) used += m.size || m.blob?.size || 0;
  let quota = null;
  try {
    const est = await navigator.storage?.estimate?.();
    quota = est?.quota ?? null;
  } catch {
    /* not available */
  }
  return { used, quota };
}

export async function wipeAll() {
  const idb = await open();
  if (idb) {
    try {
      await tx(idb, 'state', 'readwrite', (s) => s.clear());
      await tx(idb, 'media', 'readwrite', (s) => s.clear());
    } catch (err) {
      console.warn('[store] wipe failed', err);
    }
  }
  try {
    globalThis.localStorage?.removeItem(LS_KEY);
  } catch {
    /* ignore */
  }
}
