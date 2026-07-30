/**
 * YouTube VIP.
 *
 * Free to activate right now: one click, no payment, no checkout. The page is
 * laid out so a payment step can be dropped between "Activate" and the call to
 * `api.entitlements.setVIP()` later without redesigning anything — the summary
 * block above the action is where a price and a card form would go.
 *
 * Every perk listed here is gated through the same entitlement, so revoking it
 * reverts the standard experience, branding included.
 */

import { api, on } from '../services/index.js';
import { h, raw, mount as fill, $, $$, timeAgo } from '../core/dom.js';
import { icon } from '../core/icons.js';
import { button, toggle, errorState } from '../core/ui.js';
import { state, setVIP, setTheme, isVIP, can } from '../core/state.js';
import { navigate } from '../core/router.js';
import { toast } from '../core/overlay.js';

let ent = null;
let disposers = [];

const PERKS = [
  {
    icon: 'sparkle',
    title: 'No ads, on both YouTubes',
    body: 'Ads are removed from YouTube 2 and from YouTube 1 as well.',
    feature: 'ads.none',
  },
  {
    icon: 'crown',
    title: 'Gold branding',
    body: 'Every teal accent in the product becomes shiny gold. You can switch back to teal whenever you like — plenty of people prefer it.',
    feature: 'branding.gold',
  },
  {
    icon: 'people',
    title: 'Group chats past 30 people',
    body: 'The standard cap is 30. VIP raises it well beyond that.',
    feature: 'chat.largeGroups',
  },
  {
    icon: 'image',
    title: 'More customization',
    body: 'Extra home page backgrounds on top of the standard set, and your own uploads.',
    feature: 'customization.extra',
  },
  {
    icon: 'palette',
    title: 'More video filters',
    body: 'Additional filters in the player alongside monochrome and negative.',
    feature: 'filters.extra',
  },
  {
    icon: 'history',
    title: 'Classic YouTube style',
    body: 'A legacy theme, for when you would rather it looked like it used to.',
    feature: 'theme.classic',
  },
  {
    icon: 'channel',
    title: 'Profile borders',
    body: 'A metallic border around your avatar everywhere it appears.',
    feature: 'profile.borders',
  },
];

export function title() {
  return 'YouTube VIP';
}

export async function render() {
  try {
    ent = await api.entitlements.get();
  } catch (err) {
    return errorState(err, { retryAct: 'reload-vip' });
  }
  return h`<div class="page vip">
    <header class="vip__hero">
      <span class="vip__badge">${icon('crown')}</span>
      <h1 class="vip__title">YouTube VIP</h1>
      <p class="vip__lede">
        The same idea as Premium, except it makes you feel special.
      </p>
      <div id="vip-action">${actionBlock()}</div>
    </header>

    <ul class="vip__perks">
      ${PERKS.map(
        (p) => h`<li class="vip__perk ${can(p.feature) ? 'is-on' : ''}">
          <span class="vip__perkicon">${icon(p.icon)}</span>
          <div>
            <h2 class="vip__perktitle">
              ${p.title}
              ${can(p.feature) ? h`<span class="badge badge--vip">Active</span>` : ''}
            </h2>
            <p class="vip__perkbody">${p.body}</p>
          </div>
        </li>`
      )}
    </ul>

    <section class="vip__settings" id="vip-settings">${settingsBlock()}</section>
  </div>`;
}

/**
 * The activation block. A future paid tier inserts its price summary and payment
 * step here — the button below it stays the last step either way.
 */
function actionBlock() {
  if (ent.isVIP) {
    return h`<div class="vip__state">
      <p class="vip__on">${icon('check')} VIP is active${
        ent.vipSince ? ` — since ${timeAgo(ent.vipSince)}` : ''
      }</p>
      ${button('Turn VIP off', { variant: 'danger', act: 'deactivate' })}
      <p class="vip__note">
        Turning it off puts you straight back on the standard experience, teal branding included.
        Nothing you made is affected.
      </p>
    </div>`;
  }
  return h`<div class="vip__state">
    <p class="vip__price">Free to activate right now</p>
    <p class="vip__note">No payment, no card, no checkout. One click.</p>
    ${button('Activate YouTube VIP', { variant: 'primary', size: 'lg', act: 'activate' })}
  </div>`;
}

function settingsBlock() {
  if (!ent.isVIP) {
    return h`<p class="vip__locked">
      ${icon('lock')} VIP settings appear here once it is active.
    </p>`;
  }
  const theme = state.prefs?.theme || 'teal';
  return h`<h2 class="set-card__title">VIP settings</h2>
    <div class="setting">
      <div>
        <span class="setting__label">Branding</span>
        <p class="setting__hint">
          Gold is the VIP look. Classic is the legacy YouTube style. Teal is the standard.
        </p>
      </div>
      <div class="segmented" role="group" aria-label="Branding">
        ${[
          { id: 'gold', label: 'Gold' },
          { id: 'teal', label: 'Teal' },
          { id: 'classic', label: 'Classic' },
        ].map(
          (t) => h`<button type="button" class="segmented__item"
            aria-pressed="${theme === t.id ? 'true' : 'false'}"
            data-act="pick-theme" data-id="${t.id}">${t.label}</button>`
        )}
      </div>
    </div>
    <div class="setting">
      <div>
        <span class="setting__label">Group chat limit</span>
        <p class="setting__hint">Your current cap.</p>
      </div>
      <span class="stat__value">${ent.groupChatLimit} people</span>
    </div>
    <div class="setting">
      <div>
        <span class="setting__label">More options</span>
        <p class="setting__hint">Backgrounds and filters live in Settings.</p>
      </div>
      ${button('Open Settings', { variant: 'ghost', act: 'nav', extra: 'data-href="#/settings"' })}
    </div>`;
}

async function refresh() {
  ent = await api.entitlements.get();
  fill($('#vip-action'), actionBlock());
  fill($('#vip-settings'), settingsBlock());
  // Perk "Active" chips follow the same entitlement.
  $$('.vip__perk').forEach((el, i) => {
    const on_ = can(PERKS[i].feature);
    el.classList.toggle('is-on', on_);
  });
  navigate('#/vip');
}

export const actions = {
  'reload-vip': () => location.reload(),

  activate: async (_p, _e, el) => {
    el.classList.add('is-loading');
    try {
      // A paid tier would await a payment step here. The entitlement call is
      // unchanged by that — which is the point of keeping it in one place.
      await setVIP(true);
      await refresh();
      toast('YouTube VIP is on. Branding switched to gold — you can set it back to teal.', {
        kind: 'success',
        duration: 5200,
      });
    } catch (err) {
      el.classList.remove('is-loading');
      toast(err.message, { kind: 'error' });
    }
  },

  deactivate: async () => {
    try {
      await setVIP(false);
      await refresh();
      toast('VIP is off. You are back on the standard teal experience.', { kind: 'success' });
    } catch (err) {
      toast(err.message, { kind: 'error' });
    }
  },

  'pick-theme': async ({ id }) => {
    await setTheme(id);
    $$('.segmented__item[data-act="pick-theme"]').forEach((el) =>
      el.setAttribute('aria-pressed', String(el.dataset.id === id))
    );
  },
};

export async function mount() {
  disposers.push(on('entitlements', refresh));
}

export function unmount() {
  disposers.forEach((d) => d());
  disposers = [];
}
