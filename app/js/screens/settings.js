/**
 * Settings.
 *
 * Where the demo switch lives. YouTube 2 runs on your own content by default;
 * this screen is also home to home-page backgrounds, default playback filter,
 * sharing, and the local storage this build actually uses.
 */

import { api, on, syncActivitySimulation } from '../services/index.js';
import { h, raw, mount as fill, $, $$, sx } from '../core/dom.js';
import { icon } from '../core/icons.js';
import { button, toggle, errorState, emptyState } from '../core/ui.js';
import { allBackgrounds, allFilters } from '../core/catalog.js';
import { state, setPrefs, isVIP, can, refreshMe } from '../core/state.js';
import { applyBackground } from '../core/shell.js';
import { toast, openModal, closeModal } from '../core/overlay.js';
import { navigate } from '../core/router.js';

let disposers = [];
let demo = null;
let storage = null;
let me = null;

export function title() {
  return 'Settings';
}

export async function render() {
  try {
    [demo, storage, me] = await Promise.all([
      api.demo.status(),
      api.storage.usage(),
      api.users.me(),
    ]);
    return page();
  } catch (err) {
    return errorState(err, { retryAct: 'reload-settings' });
  }
}

/* ------------------------------------------------------------------ */

function page() {
  return h`<div class="page set">
    <div class="page__head">
      <div class="page__heading">
        <span class="page__icon">${icon('settings')}</span>
        <div>
          <h1 class="page__title">Settings</h1>
          <p class="page__lede">Everything here applies to this device.</p>
        </div>
      </div>
    </div>

    <div id="set-demo">${demoSection()}</div>
    ${appearanceSection()}
    ${playbackSection()}
    ${privacySection()}
    <div id="set-storage">${storageSection()}</div>
  </div>`;
}

/* --- Demo content ------------------------------------------------------- */

function demoSection() {
  const on_ = demo.enabled;
  const c = demo.counts;
  return h`<section class="set-card ${on_ ? 'set-card--active' : ''}">
    <div class="set-card__head">
      <h2 class="set-card__title">Demo content</h2>
      ${toggle(on_, { label: 'Demo content', act: 'toggle-demo' })}
    </div>
    <p class="set-card__body">
      YouTube 2 normally runs on your account only — your uploads, your friends, your playlists.
      Turning demo content on adds a sample world so the social features have something to work
      with: friends who are watching things, group chats, watch parties, creator clubs and a
      populated bounty board.
    </p>
    <p class="set-card__note">
      ${icon('info')}
      Demo records are tracked separately. Turning this off removes exactly them and never touches
      anything you created.
    </p>
    ${
      on_
        ? h`<dl class="set-counts">
            <div><dt>Sample videos</dt><dd>${c.videos}</dd></div>
            <div><dt>Sample friends</dt><dd>${c.friends}</dd></div>
            <div><dt>Sample clubs</dt><dd>${c.clubs}</dd></div>
            <div><dt>Sample chats</dt><dd>${c.chats}</dd></div>
          </dl>`
        : ''
    }
  </section>`;
}

/* --- Appearance --------------------------------------------------------- */

function appearanceSection() {
  const prefs = state.prefs || {};
  const bgs = allBackgrounds();
  return h`<section class="set-card">
    <h2 class="set-card__title">Appearance</h2>

    <div class="set-field">
      <span class="set-field__label">Home page background</span>
      <p class="set-field__hint">
        Backgrounds paint behind the content column only, so the header, sidebar and friends rail
        stay readable. A legibility scrim is always applied on top.
      </p>
      <div class="set-bgs" role="radiogroup" aria-label="Home page background">
        ${bgs.map((b) => {
          const locked = b.isVIP && !can('customization.extra');
          const selected = prefs.backgroundId === b.id && !prefs.backgroundUrl;
          return h`<button type="button" class="set-bg ${selected ? 'is-on' : ''}"
            role="radio" aria-checked="${selected ? 'true' : 'false'}"
            ${locked ? raw('data-act="vip-needed"') : raw('data-act="pick-bg"')}
            data-id="${b.id}" title="${b.name}">
            <span class="set-bg__swatch" style="${sx({ background: b.css === 'none' ? 'var(--surface-1)' : b.css })}">
              ${locked ? h`<span class="set-bg__lock">${icon('lock')}</span>` : ''}
            </span>
            <span class="set-bg__name ellipsis">${b.name}</span>
            ${b.isVIP ? h`<span class="badge badge--vip">VIP</span>` : ''}
          </button>`;
        })}
        <button type="button" class="set-bg set-bg--upload ${prefs.backgroundUrl ? 'is-on' : ''}"
                data-act="upload-bg">
          <span class="set-bg__swatch set-bg__swatch--upload">
            ${prefs.backgroundUrl
              ? h`<img src="${prefs.backgroundUrl}" alt="">`
              : h`<span class="set-bg__lock">${icon('image')}</span>`}
          </span>
          <span class="set-bg__name">Upload your own</span>
        </button>
      </div>
      ${
        prefs.backgroundUrl
          ? h`<div class="set-field__row">
              ${button('Remove uploaded background', { variant: 'ghost', act: 'clear-bg', iconName: 'trash' })}
            </div>`
          : ''
      }
    </div>

    <div class="set-field">
      <label class="set-field__label" for="set-scrim">Background dimming</label>
      <p class="set-field__hint">
        Raise this if a bright image makes anything layered on top harder to read.
      </p>
      <input type="range" class="slider" id="set-scrim" min="0.3" max="0.9" step="0.05"
             value="${prefs.backgroundScrim ?? 0.55}" data-act="set-scrim" data-on="input"
             aria-label="Background dimming">
    </div>

    <div class="setting">
      <div>
        <span class="setting__label">Brand colour</span>
        <p class="setting__hint">
          ${isVIP()
            ? 'YouTube VIP unlocks gold branding and the classic YouTube style.'
            : 'Electric teal is the standard look. Gold and classic styles come with YouTube VIP.'}
        </p>
      </div>
      <div class="segmented" role="group" aria-label="Brand colour">
        ${[
          { id: 'teal', label: 'Teal' },
          { id: 'gold', label: 'Gold', vip: 'branding.gold' },
          { id: 'classic', label: 'Classic', vip: 'theme.classic' },
        ].map(
          (t) => h`<button type="button" class="segmented__item"
            aria-pressed="${(state.prefs?.theme || 'teal') === t.id ? 'true' : 'false'}"
            data-act="${t.vip && !can(t.vip) ? 'vip-needed' : 'set-theme'}" data-id="${t.id}">
            ${t.label}${t.vip && !can(t.vip) ? raw(' 🔒') : ''}
          </button>`
        )}
      </div>
    </div>
  </section>`;
}

/* --- Playback ----------------------------------------------------------- */

function playbackSection() {
  const prefs = state.prefs || {};
  const filters = allFilters();
  return h`<section class="set-card">
    <h2 class="set-card__title">Playback</h2>

    <div class="set-field">
      <span class="set-field__label">Default video filter</span>
      <p class="set-field__hint">
        Applied to every video as it starts. You can always change it per video from the player.
      </p>
      <div class="set-filters" role="radiogroup" aria-label="Default video filter">
        ${filters.map((f) => {
          const locked = f.isVIP && !can('filters.extra');
          const selected = (prefs.defaultFilter || 'none') === f.id;
          return h`<button type="button" class="chip ${locked ? 'is-locked' : ''}"
            role="radio" aria-checked="${selected ? 'true' : 'false'}"
            ${locked ? raw('data-act="vip-needed"') : raw('data-act="set-filter"')}
            data-id="${f.id}">
            ${f.name}${locked ? raw(' 🔒') : ''}
          </button>`;
        })}
      </div>
    </div>

    <div class="setting">
      <div>
        <span class="setting__label">Captions on by default</span>
        <p class="setting__hint">
          In a watch party this is yours alone — it never changes anyone else's captions.
        </p>
      </div>
      ${toggle(!!prefs.captionsOn, { label: 'Captions on by default', act: 'toggle-captions' })}
    </div>

    <div class="setting">
      <div>
        <span class="setting__label">Preferred quality</span>
        <p class="setting__hint">Also per-person inside a watch party.</p>
      </div>
      <div class="segmented" role="group" aria-label="Preferred quality">
        ${['auto', '480p', '720p', '1080p'].map(
          (q) => h`<button type="button" class="segmented__item"
            aria-pressed="${(prefs.quality || 'auto') === q ? 'true' : 'false'}"
            data-act="set-quality" data-id="${q}">${q}</button>`
        )}
      </div>
    </div>
  </section>`;
}

/* --- Privacy ------------------------------------------------------------ */

function privacySection() {
  return h`<section class="set-card">
    <h2 class="set-card__title">Friends and privacy</h2>

    <div class="setting">
      <div>
        <span class="setting__label">Share what I'm watching</span>
        <p class="setting__hint">
          When this is on, friends can see your current video and join you. Turning it off keeps
          you visible as online without revealing what you are watching.
        </p>
      </div>
      ${toggle(!!me?.shareWatchActivity, { label: "Share what I'm watching", act: 'toggle-sharing' })}
    </div>

    <div class="setting">
      <div>
        <span class="setting__label">Show my subscriptions on my profile</span>
        <p class="setting__hint">A way for people with similar interests to find each other.</p>
      </div>
      ${toggle(!!me?.showSubscriptions, { label: 'Show my subscriptions', act: 'toggle-subs' })}
    </div>
  </section>`;
}

/* --- Storage ------------------------------------------------------------ */

function storageSection() {
  const s = storage || {};
  const pct = s.quota ? Math.min(1, s.used / s.quota) : null;
  return h`<section class="set-card">
    <h2 class="set-card__title">Storage on this device</h2>
    <p class="set-card__body">
      Uploaded videos are real files kept in this browser's storage. Nothing is sent to a server.
    </p>
    ${
      s.persistent
        ? h`<dl class="set-counts">
            <div><dt>Videos stored</dt><dd>${s.videoCount}</dd></div>
            <div><dt>Space used</dt><dd>${s.usedLabel}</dd></div>
            ${s.quotaLabel ? h`<div><dt>Available to this site</dt><dd>${s.quotaLabel}</dd></div>` : ''}
          </dl>
          ${
            pct != null
              ? h`<div class="meter" style="${sx({ '--fill': pct })}"
                     role="progressbar" aria-valuenow="${Math.round(pct * 100)}"
                     aria-valuemin="0" aria-valuemax="100"
                     aria-label="Storage used"><i></i></div>`
              : ''
          }`
        : h`<p class="set-card__note">${icon('alert')}
            This browser is not letting the app store files, so uploads will not survive a reload.</p>`
    }
    <div class="set-field__row">
      ${button('Reset this device', { variant: 'danger', act: 'reset-all', iconName: 'trash' })}
    </div>
    <p class="set-field__hint">
      Removes every video, chat, reaction and setting on this device, demo content included.
    </p>
  </section>`;
}

/* ------------------------------------------------------------------ */
/* Actions                                                             */
/* ------------------------------------------------------------------ */

async function refreshDemo() {
  demo = await api.demo.status();
  storage = await api.storage.usage();
  fill($('#set-demo'), demoSection());
  fill($('#set-storage'), storageSection());
}

export const actions = {
  'reload-settings': () => navigate('#/settings'),

  'toggle-demo': async (_p, _e, el) => {
    const turningOn = el.getAttribute('aria-checked') !== 'true';
    el.setAttribute('aria-checked', String(turningOn));
    try {
      if (turningOn) await api.demo.enable();
      else await api.demo.disable();
      syncActivitySimulation();
      await refreshDemo();
      toast(
        turningOn
          ? 'Demo content added. Home, Friends and Creator Clubs are populated.'
          : 'Demo content removed. Everything you made is still here.',
        { kind: 'success', duration: 4200 }
      );
      // The shell's friends rail and sidebar counts both change.
      const { refreshRail, refreshSidebar } = await import('../core/shell.js');
      await refreshRail();
      await refreshSidebar();
    } catch (err) {
      el.setAttribute('aria-checked', String(!turningOn));
      toast(err.message, { kind: 'error' });
    }
  },

  'pick-bg': async ({ id }) => {
    const bg = allBackgrounds().find((b) => b.id === id);
    if (!bg) return;
    await setPrefs({ backgroundId: id, backgroundCss: bg.css, backgroundUrl: null });
    applyBackground();
    $$('.set-bgs .set-bg').forEach((el) => {
      const on_ = el.dataset.id === id;
      el.classList.toggle('is-on', on_);
      el.setAttribute('aria-checked', String(on_));
    });
  },

  'upload-bg': () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      if (file.size > 8 * 1024 * 1024) {
        toast('Pick an image under 8 MB.', { kind: 'error' });
        return;
      }
      const reader = new FileReader();
      reader.onload = async () => {
        await setPrefs({
          backgroundId: 'custom',
          backgroundCss: 'none',
          backgroundUrl: String(reader.result),
        });
        applyBackground();
        navigate('#/settings');
        toast('Background updated.', { kind: 'success' });
      };
      reader.onerror = () => toast('That image could not be read.', { kind: 'error' });
      reader.readAsDataURL(file);
    };
    input.click();
  },

  'clear-bg': async () => {
    await setPrefs({ backgroundId: 'bg_none', backgroundCss: 'none', backgroundUrl: null });
    applyBackground();
    navigate('#/settings');
  },

  'set-scrim': async (_p, e) => {
    const v = Number(e.target.value);
    document.documentElement.style.setProperty('--bg-scrim-strength', String(v));
    await setPrefs({ backgroundScrim: v });
  },

  'set-theme': async ({ id }) => {
    await setPrefs({ theme: id });
    $$('.segmented__item[data-act="set-theme"]').forEach((el) =>
      el.setAttribute('aria-pressed', String(el.dataset.id === id))
    );
  },

  'set-filter': async ({ id }) => {
    await setPrefs({ defaultFilter: id });
    $$('.set-filters .chip').forEach((el) =>
      el.setAttribute('aria-checked', String(el.dataset.id === id))
    );
  },

  'set-quality': async ({ id }) => {
    await setPrefs({ quality: id });
    $$('.segmented__item[data-act="set-quality"]').forEach((el) =>
      el.setAttribute('aria-pressed', String(el.dataset.id === id))
    );
  },

  'toggle-captions': async (_p, _e, el) => {
    const next = el.getAttribute('aria-checked') !== 'true';
    el.setAttribute('aria-checked', String(next));
    await setPrefs({ captionsOn: next });
  },

  'toggle-sharing': async (_p, _e, el) => {
    const next = el.getAttribute('aria-checked') !== 'true';
    el.setAttribute('aria-checked', String(next));
    await api.presence.setSharing(next);
    me = await refreshMe();
  },

  'toggle-subs': async (_p, _e, el) => {
    const next = el.getAttribute('aria-checked') !== 'true';
    el.setAttribute('aria-checked', String(next));
    await api.users.update({ showSubscriptions: next });
    me = await refreshMe();
  },

  'vip-needed': () => {
    openModal({
      title: 'This is a YouTube VIP feature',
      body: h`<p>Gold branding, the classic YouTube style, extra backgrounds and extra video
        filters all come with YouTube VIP. It is free to turn on right now.</p>`,
      actions: h`${button('Not now', { variant: 'ghost', act: 'close-modal' })}
        ${button('See YouTube VIP', { variant: 'primary', act: 'goto-vip' })}`,
    });
  },

  'goto-vip': () => {
    closeModal();
    navigate('#/vip');
  },

  'reset-all': () => {
    openModal({
      title: 'Reset this device?',
      body: h`<p>Every video you uploaded, plus all chats, reactions, playlists and settings on
        this device will be deleted. This cannot be undone.</p>`,
      actions: h`${button('Cancel', { variant: 'ghost', act: 'close-modal' })}
        ${button('Delete everything', { variant: 'danger', act: 'confirm-reset' })}`,
    });
  },

  'confirm-reset': async () => {
    try {
      await api.storage.reset();
      closeModal();
      location.hash = '#/';
      location.reload();
    } catch (err) {
      toast(err.message, { kind: 'error' });
    }
  },
};

export async function mount() {
  disposers.push(on('demo', refreshDemo));
  disposers.push(on('videos', refreshDemo));
}

export function unmount() {
  disposers.forEach((d) => d());
  disposers = [];
}
