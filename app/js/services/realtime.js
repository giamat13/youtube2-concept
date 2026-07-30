/**
 * Realtime transport abstraction.
 *
 * Everything live in YouTube 2 — friend presence, party playback sync, chat,
 * reactions arriving — goes through this one interface. The mock implementation
 * drives it with timers and an in-memory bus. A WebSocket implementation drops
 * in by satisfying the same three methods; no screen changes.
 *
 * @typedef {object} Realtime
 * @property {(topic: string, handler: (payload: any) => void) => () => void} subscribe
 *   Returns an unsubscribe function. Always call it on unmount.
 * @property {(topic: string, payload: any) => void} publish
 *   Local-echo publish. A socket implementation sends and lets the server echo.
 * @property {() => Promise<void>} close
 *
 * Topic naming is `<entity>:<id>` or `<entity>` for global streams:
 *   presence                  friend presence changes
 *   chat:<chatId>             new messages
 *   party:<partyId>           playback sync, membership, party chat, emotes
 *   club:<clubId>             club messages and bounty vote changes
 *   reactions:<videoId>       reactions landing on a timeline
 *   notifications             notification stream
 */

/** In-memory pub/sub. Shared by the mock realtime and the mock API so that a
 *  write through the API surfaces on the socket, exactly like a real server. */
export function createBus() {
  /** @type {Map<string, Set<Function>>} */
  const topics = new Map();

  return {
    subscribe(topic, handler) {
      if (!topics.has(topic)) topics.set(topic, new Set());
      const set = topics.get(topic);
      set.add(handler);
      return () => {
        set.delete(handler);
        if (set.size === 0) topics.delete(topic);
      };
    },
    publish(topic, payload) {
      const set = topics.get(topic);
      if (!set) return;
      // Async so a publish during render never re-enters synchronously.
      for (const handler of [...set]) {
        queueMicrotask(() => {
          try {
            handler(payload);
          } catch (err) {
            console.error(`[realtime] handler failed on "${topic}"`, err);
          }
        });
      }
    },
    hasSubscribers(topic) {
      return topics.has(topic);
    },
  };
}

/**
 * Mock realtime: the bus, plus scripted background activity so the demo feels
 * alive without a server. `scripts` is a list of {every, jitter, run} timers the
 * caller (the mock API) supplies — it owns the data, this owns the clock.
 *
 * @param {ReturnType<typeof createBus>} bus
 * @returns {Realtime & { addScript: (s: {every:number, jitter?:number, run:Function}) => void, pause: () => void, resume: () => void }}
 */
export function createMockRealtime(bus) {
  /** @type {number[]} */
  let timers = [];
  let running = true;
  /** @type {{every:number, jitter:number, run:Function}[]} */
  const scripts = [];

  function schedule(script) {
    const delay = script.every + Math.random() * (script.jitter || 0);
    const id = setTimeout(() => {
      if (running) {
        try {
          script.run();
        } catch (err) {
          console.error('[realtime] script failed', err);
        }
      }
      timers = timers.filter((t) => t !== id);
      if (running) schedule(script);
    }, delay);
    timers.push(id);
  }

  return {
    subscribe: bus.subscribe,
    publish: bus.publish,
    async close() {
      running = false;
      timers.forEach(clearTimeout);
      timers = [];
    },
    addScript(script) {
      scripts.push(script);
      if (running) schedule(script);
    },
    pause() {
      running = false;
      timers.forEach(clearTimeout);
      timers = [];
    },
    resume() {
      if (running) return;
      running = true;
      scripts.forEach(schedule);
    },
  };
}
