/**
 * Service provider — the swap point.
 *
 * Screens import `api` and `realtime` from here and nothing else. They never
 * import from `local/` or `demo/`. Going online is this file changing which
 * factory it calls; every screen keeps working because the interface is
 * identical.
 *
 *   import { createHttpApi } from './http/api.js';
 *   import { createSocketRealtime } from './http/realtime.js';
 *   config.provider = 'http';
 *
 * An HTTP implementation must satisfy `services/types.js` shapes and the same
 * method surface as `local/api.js`, including `subscribe()` returning an
 * unsubscribe function.
 *
 * The default provider is `local`: a real, browser-persisted backend. Uploads
 * are real files in IndexedDB and survive reloads. It is not a mock.
 *
 * Demo content — the sample friends, videos and clubs that make the social
 * features demonstrable — is opt-in and off by default. `api.demo.enable()`
 * turns it on; only then does the scripted activity simulator start.
 */

import { createBus, createMockRealtime } from './realtime.js';
import { createLocalApi } from './local/api.js';
import { initDb, isDemoEnabled } from './local/db.js';
import { startMockActivity } from './demo/activity.js';

export const config = {
  /** 'local' today. 'http' when there is a server. */
  provider: 'local',
};

const bus = createBus();

/** @type {import('./realtime.js').Realtime} */
export const realtime = createMockRealtime(bus);

/** The service layer. Every data access in the UI goes through this object. */
export const api = createLocalApi(bus);

let activityStarted = false;

/**
 * Scripted background activity only exists to animate demo content — real
 * friends would push real events over a socket. Starting and stopping it is
 * therefore tied to the demo flag, not to the provider.
 */
export function syncActivitySimulation() {
  if (isDemoEnabled() && !activityStarted) {
    startMockActivity(realtime, bus);
    activityStarted = true;
  } else if (!isDemoEnabled() && activityStarted) {
    realtime.pause();
    activityStarted = false;
  } else if (isDemoEnabled() && activityStarted) {
    realtime.resume();
  }
}

/** Called once at boot, before anything reads data. */
export async function initServices() {
  await initDb();
  syncActivitySimulation();
}

/**
 * Convenience for screens: subscribe to a topic and get back a disposer that is
 * safe to call twice. Screens should collect these and call them on unmount.
 * @param {string} topic
 * @param {(payload:any)=>void} handler
 */
export function on(topic, handler) {
  let off = realtime.subscribe(topic, handler);
  return () => {
    if (off) off();
    off = null;
  };
}
