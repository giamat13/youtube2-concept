/**
 * Upload.
 *
 * A real upload: the chosen file is read in the browser, probed for its actual
 * duration and dimensions, a poster frame is captured off the decoded video,
 * and the file is stored so it plays back and survives a reload. There is no
 * server and nothing is faked — what you pick is what plays.
 */

import { api, on } from '../services/index.js';
import { h, raw, mount as fill, $, $$, duration, compact, timeAgo } from '../core/dom.js';
import { icon } from '../core/icons.js';
import {
  button,
  iconButton,
  emptyState,
  errorState,
  categoryBadge,
  thumbArt,
  toggle,
} from '../core/ui.js';
import { allCategories } from '../core/catalog.js';
import { navigate } from '../core/router.js';
import { toast, openModal, closeModal } from '../core/overlay.js';

/** Draft state for the file currently being prepared. */
let draft = null; // { file, probe, posterUrl }
let disposers = [];
let mine = [];
let storage = null;
let busy = false;

export function title() {
  return 'Upload';
}

/* ------------------------------------------------------------------ */
/* Render                                                              */
/* ------------------------------------------------------------------ */

export async function render() {
  try {
    const [me, usage] = await Promise.all([api.users.me(), api.storage.usage()]);
    const videos = await api.channels.videos(me.channelId, { limit: 60 });
    mine = videos.items;
    storage = usage;
    return page();
  } catch (err) {
    return errorState(err, { retryAct: 'reload-upload' });
  }
}

function page() {
  return h`<div class="page up">
    <div class="page__head">
      <div class="page__heading">
        <span class="page__icon">${icon('upload')}</span>
        <div>
          <h1 class="page__title">Upload</h1>
          <p class="page__lede">
            Your file is stored on this device and plays back from it. Nothing is sent anywhere.
          </p>
        </div>
      </div>
    </div>

    ${
      storage && !storage.persistent
        ? h`<p class="up-warn" role="alert">${icon('alert')}
            This browser will not keep uploaded files between visits, so anything you add now is
            lost on reload. Uploading still works for trying it out.</p>`
        : ''
    }

    <div id="up-stage">${draft ? draftForm() : dropzone()}</div>

    <section class="section up-mine">
      <div class="section__head">
        <h2 class="section__title section__title--plain">Your videos</h2>
        <span class="section__aside">
          ${mine.length} video${mine.length === 1 ? '' : 's'}${
            storage?.usedLabel ? ` • ${storage.usedLabel} stored` : ''
          }
        </span>
      </div>
      <div id="up-list">${mineList()}</div>
    </section>
  </div>`;
}

function dropzone() {
  return h`<div class="up-drop" id="up-drop" data-act="pick-file" role="button" tabindex="0"
       aria-label="Choose a video file to upload">
    <span class="up-drop__icon">${icon('video')}</span>
    <p class="up-drop__title">Drag a video here, or click to choose a file</p>
    <p class="up-drop__hint">MP4 or WebM play in every browser. The file stays on this device.</p>
    <input type="file" id="up-input" accept="video/*" hidden>
  </div>`;
}

function draftForm() {
  const { file, probe, posterUrl } = draft;
  const cats = allCategories();
  return h`<form class="up-form" id="up-form" data-act="publish">
    <div class="up-form__preview">
      <div class="up-poster">
        ${
          posterUrl
            ? h`<img src="${posterUrl}" alt="Poster frame from your video">`
            : h`<div class="up-poster__none">${icon('image')}<span>No poster frame</span></div>`
        }
        <span class="vcard__dur">${duration(probe.durationSec)}</span>
      </div>
      <dl class="up-facts">
        <div><dt>File</dt><dd class="ellipsis" title="${file.name}">${file.name}</dd></div>
        <div><dt>Size</dt><dd>${storageLabel(file.size)}</dd></div>
        <div><dt>Length</dt><dd>${
          probe.durationSec ? duration(probe.durationSec) : 'Unknown'
        }</dd></div>
        <div><dt>Resolution</dt><dd>${
          probe.width ? `${probe.width}×${probe.height}` : 'Unknown'
        }</dd></div>
      </dl>
      <div class="up-form__replace">
        ${button('Choose a different file', { variant: 'ghost', act: 'pick-file', iconName: 'refresh' })}
      </div>
    </div>

    <div class="up-form__fields">
      <label class="up-field">
        <span class="up-field__label">Title</span>
        <input class="field" name="title" id="up-title" maxlength="120" required
               placeholder="What is this video called?" value="${defaultTitle(file.name)}">
      </label>

      <label class="up-field">
        <span class="up-field__label">Description</span>
        <textarea class="field" name="description" id="up-desc" rows="4"
                  placeholder="Tell people what this is about."></textarea>
      </label>

      <div class="up-field">
        <span class="up-field__label">Category</span>
        <p class="up-field__hint">
          Viewers see this on the video, so pick the one that actually fits.
        </p>
        <div class="up-cats" role="radiogroup" aria-label="Category">
          ${cats.map(
            (c, i) => h`<button type="button" class="chip" role="radio"
              aria-checked="${i === 0 ? 'true' : 'false'}"
              data-act="pick-cat" data-id="${c.id}">
              <span class="chip__emoji" aria-hidden="true">${c.emoji}</span>${c.name}
            </button>`
          )}
        </div>
      </div>

      <div class="setting">
        <div>
          <span class="setting__label">YouTube 2 exclusive</span>
          <p class="setting__hint">
            Marks the video as made for YouTube 2 rather than ported from YouTube 1.
          </p>
        </div>
        ${toggle(false, { label: 'YouTube 2 exclusive', act: 'toggle-exclusive' })}
      </div>

      <div class="up-form__actions">
        ${button('Publish', { variant: 'primary', size: 'lg', act: 'publish', extra: 'id="up-publish"' })}
        ${button('Discard', { variant: 'ghost', act: 'discard' })}
      </div>
      <div class="up-progress" id="up-progress" hidden>
        <div class="meter" style="--fill:0" id="up-meter"><i></i></div>
        <p class="up-progress__label" id="up-progress-label" aria-live="polite"></p>
      </div>
    </div>
  </form>`;
}

function mineList() {
  if (!mine.length) {
    return emptyState({
      icon: 'video',
      title: 'No videos yet',
      body: 'Anything you upload shows up here, on your channel, and on the home page.',
    });
  }
  return h`<ul class="up-list">
    ${mine.map(
      (v) => h`<li class="up-item">
        <a class="up-item__thumb" href="#/watch/${v.id}" data-act="nav" data-href="#/watch/${v.id}">
          ${thumbArt(v.thumb, { fontSize: 14 })}
          <span class="vcard__dur">${duration(v.durationSec)}</span>
        </a>
        <div class="up-item__body">
          <a class="up-item__title clamp-2" href="#/watch/${v.id}" data-act="nav" data-href="#/watch/${v.id}">${v.title}</a>
          <p class="up-item__meta">
            ${compact(v.viewCount)} view${v.viewCount === 1 ? '' : 's'} • ${timeAgo(v.publishedAt)}
            ${v.fileSize ? ` • ${storageLabel(v.fileSize)}` : ''}
          </p>
          <div class="up-item__tags">
            ${categoryBadgeInline(v.categoryId)}
            ${v.isExclusive ? h`<span class="badge badge--brand">Exclusive</span>` : ''}
            ${v._demo ? h`<span class="badge">Demo content</span>` : ''}
          </div>
        </div>
        <div class="up-item__actions">
          ${iconButton('edit', { label: `Edit ${v.title}`, act: 'edit-video', id: v.id })}
          ${iconButton('trash', { label: `Delete ${v.title}`, act: 'delete-video', id: v.id })}
        </div>
      </li>`
    )}
  </ul>`;
}

/** The badge partial positions itself absolutely inside a card; inline lists
 *  need it in flow, so it gets its own wrapper here. */
function categoryBadgeInline(categoryId) {
  return h`<span class="up-item__cat">${categoryBadge(categoryId)}</span>`;
}

const defaultTitle = (name) => name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').slice(0, 120);

function storageLabel(bytes) {
  if (!bytes) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  const v = bytes / 1024 ** i;
  return `${v >= 100 || i === 0 ? Math.round(v) : v.toFixed(1)} ${units[i]}`;
}

/* ------------------------------------------------------------------ */
/* File handling                                                       */
/* ------------------------------------------------------------------ */

async function acceptFile(file) {
  if (!file) return;
  const stage = $('#up-stage');
  fill(
    stage,
    h`<div class="up-drop up-drop--busy" aria-busy="true">
      <span class="up-drop__icon">${icon('video')}</span>
      <p class="up-drop__title">Reading ${file.name}…</p>
      <p class="up-drop__hint">Checking length and grabbing a poster frame.</p>
    </div>`
  );

  try {
    const { probeVideo, isProbablyPlayable } = await import('../services/local/media.js');
    if (!isProbablyPlayable(file)) {
      throw new Error('That is not a video this browser can play. Try an MP4 or WebM file.');
    }
    const probe = await probeVideo(file);
    if (draft?.posterUrl) URL.revokeObjectURL(draft.posterUrl);
    draft = {
      file,
      probe,
      posterUrl: probe.poster ? URL.createObjectURL(probe.poster) : null,
      categoryId: allCategories()[0]?.id,
      isExclusive: false,
    };
    fill($('#up-stage'), draftForm());
    $('#up-title')?.focus();
  } catch (err) {
    draft = null;
    fill($('#up-stage'), dropzone());
    toast(err.message, { kind: 'error', duration: 5000 });
  }
}

function openPicker() {
  let input = $('#up-input');
  if (!input) {
    input = document.createElement('input');
    input.type = 'file';
    input.accept = 'video/*';
    input.hidden = true;
    input.id = 'up-input';
    document.body.appendChild(input);
  }
  input.value = '';
  input.onchange = () => acceptFile(input.files?.[0]);
  input.click();
}

/* ------------------------------------------------------------------ */
/* Actions                                                             */
/* ------------------------------------------------------------------ */

export const actions = {
  'reload-upload': () => navigate('#/upload'),
  'pick-file': () => openPicker(),

  'pick-cat': ({ id }) => {
    if (!draft) return;
    draft.categoryId = id;
    $$('.up-cats .chip').forEach((el) =>
      el.setAttribute('aria-checked', el.dataset.id === id ? 'true' : 'false')
    );
  },

  'toggle-exclusive': (_p, _e, el) => {
    if (!draft) return;
    draft.isExclusive = el.getAttribute('aria-checked') !== 'true';
    el.setAttribute('aria-checked', String(draft.isExclusive));
  },

  discard: () => {
    if (draft?.posterUrl) URL.revokeObjectURL(draft.posterUrl);
    draft = null;
    fill($('#up-stage'), dropzone());
  },

  publish: async (_p, e) => {
    e?.preventDefault?.();
    if (!draft || busy) return;
    const titleInput = $('#up-title');
    const titleValue = titleInput?.value.trim() || '';
    if (!titleValue) {
      titleInput?.focus();
      toast('Give your video a title.', { kind: 'error' });
      return;
    }

    busy = true;
    const btn = $('#up-publish');
    const progress = $('#up-progress');
    const meter = $('#up-meter');
    const label = $('#up-progress-label');
    btn?.classList.add('is-loading');
    progress?.removeAttribute('hidden');

    const STAGES = {
      reading: 'Reading the file…',
      storing: 'Saving to this device…',
      publishing: 'Publishing to your channel…',
      done: 'Published.',
    };

    try {
      const video = await api.videos.upload({
        file: draft.file,
        title: titleValue,
        description: $('#up-desc')?.value || '',
        categoryId: draft.categoryId,
        isExclusive: draft.isExclusive,
        onProgress: (stage, pct) => {
          if (meter) meter.style.setProperty('--fill', String(pct / 100));
          if (label) label.textContent = STAGES[stage] || stage;
        },
      });

      if (draft.posterUrl) URL.revokeObjectURL(draft.posterUrl);
      draft = null;
      busy = false;
      toast('Your video is live.', {
        kind: 'success',
        action: { label: 'Watch it', act: 'goto-new', id: video.id },
      });
      navigate(`#/watch/${video.id}`);
    } catch (err) {
      busy = false;
      btn?.classList.remove('is-loading');
      progress?.setAttribute('hidden', '');
      toast(err.message, { kind: 'error', duration: 6000 });
    }
  },

  'goto-new': ({ id }) => navigate(`#/watch/${id}`),

  'edit-video': async ({ id }) => {
    const v = mine.find((x) => x.id === id);
    if (!v) return;
    openModal({
      title: 'Edit video',
      body: h`<label class="up-field">
          <span class="up-field__label">Title</span>
          <input class="field" id="ed-title" value="${v.title}" maxlength="120">
        </label>
        <label class="up-field">
          <span class="up-field__label">Description</span>
          <textarea class="field" id="ed-desc" rows="4">${v.description || ''}</textarea>
        </label>`,
      actions: h`${button('Cancel', { variant: 'ghost', act: 'close-modal' })}
        ${button('Save', { variant: 'primary', act: 'save-video', id })}`,
    });
  },

  'save-video': async ({ id }) => {
    try {
      await api.videos.update(id, {
        title: $('#ed-title')?.value.trim(),
        description: $('#ed-desc')?.value || '',
      });
      closeModal();
      toast('Saved.', { kind: 'success' });
      await refreshList();
    } catch (err) {
      toast(err.message, { kind: 'error' });
    }
  },

  'delete-video': async ({ id }) => {
    const v = mine.find((x) => x.id === id);
    if (!v) return;
    openModal({
      title: 'Delete this video?',
      body: h`<p>“${v.title}” and its stored file will be removed from this device.
        This cannot be undone.</p>`,
      actions: h`${button('Cancel', { variant: 'ghost', act: 'close-modal' })}
        ${button('Delete', { variant: 'danger', act: 'confirm-delete', id })}`,
    });
  },

  'confirm-delete': async ({ id }) => {
    try {
      await api.videos.remove(id);
      closeModal();
      toast('Deleted.', { kind: 'success' });
      await refreshList();
    } catch (err) {
      closeModal();
      toast(err.message, { kind: 'error', duration: 5000 });
    }
  },
};

async function refreshList() {
  try {
    const me = await api.users.me();
    const [videos, usage] = await Promise.all([
      api.channels.videos(me.channelId, { limit: 60 }),
      api.storage.usage(),
    ]);
    mine = videos.items;
    storage = usage;
    const host = $('#up-list');
    if (host) fill(host, mineList());
  } catch (err) {
    console.error('[upload] refresh failed', err);
  }
}

/* ------------------------------------------------------------------ */
/* Mount                                                               */
/* ------------------------------------------------------------------ */

export async function mount(root) {
  const zone = root.querySelector('#up-stage');
  if (!zone) return;

  const stop = (e) => {
    e.preventDefault();
    e.stopPropagation();
  };
  const onEnter = (e) => {
    stop(e);
    root.querySelector('.up-drop')?.classList.add('is-over');
  };
  const onLeave = (e) => {
    stop(e);
    root.querySelector('.up-drop')?.classList.remove('is-over');
  };
  const onDrop = (e) => {
    stop(e);
    root.querySelector('.up-drop')?.classList.remove('is-over');
    const file = [...(e.dataTransfer?.files || [])].find((f) => f.type.startsWith('video/'));
    if (file) acceptFile(file);
    else toast('Drop a video file.', { kind: 'error' });
  };

  zone.addEventListener('dragenter', onEnter);
  zone.addEventListener('dragover', onEnter);
  zone.addEventListener('dragleave', onLeave);
  zone.addEventListener('drop', onDrop);
  disposers.push(() => {
    zone.removeEventListener('dragenter', onEnter);
    zone.removeEventListener('dragover', onEnter);
    zone.removeEventListener('dragleave', onLeave);
    zone.removeEventListener('drop', onDrop);
  });

  disposers.push(on('videos', refreshList));
}

export function unmount() {
  disposers.forEach((d) => d());
  disposers = [];
  if (draft?.posterUrl) URL.revokeObjectURL(draft.posterUrl);
  draft = null;
  busy = false;
  $('#up-input')?.remove();
}
