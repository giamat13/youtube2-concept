/**
 * Session state: who I am, my entitlements, my prefs, and the theme they imply.
 *
 * This is the only module that touches `<html data-theme>`. VIP branding is
 * therefore a single write in a single place — §13's requirement that revoking
 * the entitlement cleanly reverts the standard experience.
 */

import { api } from '../services/index.js';

const listeners = new Set();

export const state = {
  /** @type {import('../services/types.js').User|null} */ me: null,
  /** @type {import('../services/types.js').Entitlements|null} */ entitlements: null,
  /** @type {import('../services/types.js').Prefs|null} */ prefs: null,
  navCollapsed: false,
  railOpen: false,
  unreadChats: 0,
};

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function emit() {
  for (const fn of [...listeners]) {
    try {
      fn(state);
    } catch (err) {
      console.error('[state] listener failed', err);
    }
  }
}

export async function initState() {
  const [me, entitlements, prefs] = await Promise.all([
    api.users.me(),
    api.entitlements.get(),
    api.prefs.get(),
  ]);
  Object.assign(state, { me, entitlements, prefs });
  applyTheme();
  emit();
}

/** Single capability gate. Nothing else in the build reads `isVIP`. */
export function can(feature) {
  if (!VIP_FEATURES.includes(feature)) return true;
  return !!state.entitlements?.isVIP;
}
export const isVIP = () => !!state.entitlements?.isVIP;

const VIP_FEATURES = [
  'branding.gold',
  'theme.classic',
  'chat.largeGroups',
  'customization.extra',
  'filters.extra',
  'profile.borders',
  'ads.none',
];

/**
 * The gold swap. One attribute; every token cascades.
 * A non-VIP user can never land on a VIP theme, even via stale prefs.
 */
export function applyTheme() {
  const wanted = state.prefs?.theme || 'teal';
  const allowed = wanted === 'teal' || can(wanted === 'gold' ? 'branding.gold' : 'theme.classic');
  const theme = allowed ? wanted : 'teal';
  if (theme === 'teal') document.documentElement.removeAttribute('data-theme');
  else document.documentElement.setAttribute('data-theme', theme);
}

export async function setTheme(theme) {
  state.prefs = await api.prefs.set({ theme });
  applyTheme();
  emit();
  return state.prefs;
}

export async function setVIP(enabled) {
  state.entitlements = await api.entitlements.setVIP(enabled);
  // Turning VIP on adopts gold; turning it off snaps back to teal.
  state.prefs = await api.prefs.set({ theme: enabled ? 'gold' : 'teal' });
  applyTheme();
  emit();
  return state.entitlements;
}

export async function setPrefs(patch) {
  state.prefs = await api.prefs.set(patch);
  applyTheme();
  emit();
  return state.prefs;
}

export async function refreshMe() {
  state.me = await api.users.me();
  emit();
  return state.me;
}

export function setUI(patch) {
  Object.assign(state, patch);
  emit();
}
