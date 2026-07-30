/**
 * Achievements — two separate systems.
 *
 * Viewer achievements are about watching; creator achievements are about making.
 * They are deliberately not merged into one list, and both are public on a
 * profile.
 */

import { api } from '../services/index.js';
import { h, mount as fill, $, $$, compact, timeAgo, sx } from '../core/dom.js';
import { icon } from '../core/icons.js';
import { tabs, sectionHead, emptyState, errorState } from '../core/ui.js';
import { navigate } from '../core/router.js';

const SYSTEMS = [
  { id: 'viewer', label: 'Viewer' },
  { id: 'creator', label: 'Creator' },
];
const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'unlocked', label: 'Unlocked' },
  { id: 'progress', label: 'In progress' },
];

let system = 'viewer';
let filter = 'all';
const cache = {};

export function title() {
  return 'Achievements';
}

async function load(which) {
  if (!cache[which]) {
    cache[which] = which === 'creator' ? await api.achievements.creator() : await api.achievements.viewer();
  }
  return cache[which];
}

export async function render() {
  let data;
  try {
    data = await load(system);
  } catch (err) {
    return errorState(err, { retryAct: 'reload-ach' });
  }

  return h`<div class="page ach">
    <div class="page__head">
      <div class="page__heading">
        <span class="page__icon">${icon('achievements')}</span>
        <div>
          <h1 class="page__title">Achievements</h1>
          <p class="page__lede">
            Everything here is public on your profile. Two systems, kept separate: one for what you
            watch, one for what you make.
          </p>
        </div>
      </div>
      <dl class="ach__summary" id="ach-summary">${summary(data)}</dl>
    </div>

    ${tabs(SYSTEMS, system, { act: 'select-system' })}

    <div class="ach__controls">
      <div class="segmented" role="group" aria-label="Filter achievements">
        ${FILTERS.map(
          (f) => h`<button type="button" class="segmented__item"
            aria-pressed="${filter === f.id ? 'true' : 'false'}"
            data-act="set-filter" data-id="${f.id}">${f.label}</button>`
        )}
      </div>
    </div>

    <div id="ach-panel">${panel(data)}</div>
  </div>`;
}

function summary(data) {
  return h`<div class="stat">
      <span class="stat__value">${data.unlocked}</span>
      <span class="stat__label">Unlocked</span>
    </div>
    <div class="stat">
      <span class="stat__value">${data.total}</span>
      <span class="stat__label">Total</span>
    </div>
    <div class="stat">
      <span class="stat__value">${compact(data.points)}</span>
      <span class="stat__label">Points</span>
    </div>`;
}

function panel(data) {
  let items = data.items;
  if (filter === 'unlocked') items = items.filter((a) => a.unlockedAt);
  else if (filter === 'progress') items = items.filter((a) => !a.unlockedAt);

  if (!items.length) {
    return emptyState({
      icon: 'achievements',
      title: filter === 'unlocked' ? 'Nothing unlocked yet' : 'Nothing left in progress',
      body:
        filter === 'unlocked'
          ? system === 'viewer'
            ? 'Watch videos, try new categories, join a watch party — they start unlocking quickly.'
            : 'Upload a video to get the first creator achievement moving.'
          : 'Every achievement in this system is unlocked.',
    });
  }

  const unlocked = items.filter((a) => a.unlockedAt);
  const inProgress = items.filter((a) => !a.unlockedAt);

  return h`${
    unlocked.length
      ? h`<section class="section">
          ${sectionHead(`Unlocked (${unlocked.length})`)}
          <ul class="ach__grid">${unlocked.map(tile)}</ul>
        </section>`
      : ''
  }
  ${
    inProgress.length
      ? h`<section class="section">
          ${sectionHead(`In progress (${inProgress.length})`)}
          <ul class="ach__grid">${inProgress.map(tile)}</ul>
        </section>`
      : ''
  }`;
}

function tile(a) {
  const done = !!a.unlockedAt;
  const secret = a.isSecret && !done;
  const pct = Math.round((a.progress || 0) * 100);
  return h`<li>
    <button type="button" class="ach__tile ${done ? 'is-done' : ''}" data-tier="${a.tier}"
            data-act="expand-ach" data-id="${a.id}" aria-expanded="false">
      <span class="ach__well">
        ${secret ? icon('lock') : h`<span class="ach__emoji" aria-hidden="true">${a.emoji}</span>`}
      </span>
      <span class="ach__body">
        <span class="ach__name">${secret ? 'Secret achievement' : a.name}</span>
        <span class="ach__desc">
          ${secret ? 'Keep watching to discover this one.' : a.description}
        </span>
        ${
          done
            ? h`<span class="ach__when">Unlocked ${timeAgo(a.unlockedAt)}</span>`
            : h`<span class="ach__prog">
                <span class="meter" style="${sx({ '--fill': a.progress || 0 })}"
                      role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"
                      aria-label="${a.name} progress"><i></i></span>
                <span class="ach__count">${compact(a.current)} / ${compact(a.target)}</span>
              </span>`
        }
      </span>
      <span class="badge ach__tier">${a.tier}</span>
    </button>
    <div class="ach__detail" hidden id="ach-d-${a.id}">
      <p>${secret ? 'This one stays hidden until you unlock it.' : a.description}</p>
      <p class="ach__detailmeta">
        ${done ? `Unlocked ${timeAgo(a.unlockedAt)}.` : `${a.current} of ${a.target} so far.`}
        Tier: ${a.tier}.
      </p>
    </div>
  </li>`;
}

export const actions = {
  'reload-ach': () => location.reload(),

  'select-system': async ({ id }) => {
    system = id;
    $$('.tabs__item').forEach((el) =>
      el.setAttribute('aria-selected', String(el.dataset.id === id))
    );
    const data = await load(system);
    fill($('#ach-summary'), summary(data));
    fill($('#ach-panel'), panel(data));
  },

  'set-filter': async ({ id }) => {
    filter = id;
    $$('.segmented__item').forEach((el) =>
      el.setAttribute('aria-pressed', String(el.dataset.id === id))
    );
    fill($('#ach-panel'), panel(await load(system)));
  },

  'expand-ach': ({ id }, _e, el) => {
    const detail = $(`#ach-d-${id}`);
    if (!detail) return;
    const open = detail.hasAttribute('hidden');
    if (open) detail.removeAttribute('hidden');
    else detail.setAttribute('hidden', '');
    el.setAttribute('aria-expanded', String(open));
  },
};

export function unmount() {
  filter = 'all';
}
