/**
 * Home.
 *
 * Category strip, then the friendship rows the product is built around, then
 * recommendations. With a fresh real account most of this is empty — so the
 * screen leads with a short set-up panel instead of pretending to have content.
 */

import { api, on } from '../services/index.js';
import { h, raw, mount as fill, $, $$ } from '../core/dom.js';
import { icon } from '../core/icons.js';
import {
  videoCard,
  sectionHead,
  categoryChip,
  emptyState,
  errorState,
  skeletonCards,
  button,
} from '../core/ui.js';
import { allCategories } from '../core/catalog.js';
import { navigate } from '../core/router.js';

let activeCategory = 'all';
let disposers = [];
let cache = null;

export function title() {
  return 'Home';
}

/* ------------------------------------------------------------------ */

function chipStrip() {
  const cats = [{ id: 'all', name: 'All', emoji: '' }, ...allCategories()];
  return h`<div class="chipstrip">
    <div class="chipstrip__scroll no-scrollbar" role="tablist" aria-label="Categories" id="chipscroll">
      ${cats.map((c) => categoryChip(c, c.id === activeCategory))}
    </div>
    <button type="button" class="chipstrip__nav" data-act="scroll-chips" data-dir="1"
            aria-label="More categories">${icon('chevronRight')}</button>
  </div>`;
}

/** The set-up panel a real, empty account sees. Not an error — a starting point. */
function getStarted(demoEnabled) {
  return h`<section class="home-start">
    <div class="home-start__main">
      <h2 class="t-h2">Welcome to YouTube 2</h2>
      <p class="home-start__lede">
        This is your account. Nothing here is placeholder content — upload a video and it
        appears on your channel and on this page straight away.
      </p>
      <div class="home-start__actions">
        ${button('Upload a video', { variant: 'primary', act: 'nav', iconName: 'upload', extra: 'data-href="#/upload"' })}
        ${button('Find friends', { variant: 'outline', act: 'nav', iconName: 'friends', extra: 'data-href="#/friends"' })}
      </div>
    </div>
    ${
      demoEnabled
        ? ''
        : h`<div class="home-start__demo">
            <p class="home-start__demoTitle">${icon('sparkle')} Want to see it full?</p>
            <p class="home-start__demoBody">
              Demo content adds a sample set of friends, videos, clubs and watch parties so the
              social features have something to work with. It is off by default and removing it
              never touches anything you made.
            </p>
            ${button('Turn on demo content', { variant: 'outline', act: 'enable-demo' })}
          </div>`
    }
  </section>`;
}

function row(titleText, items, { href, showProgress, reasons, plain } = {}) {
  if (!items.length) return raw('');
  return h`<section class="section">
    ${sectionHead(titleText, plain ? {} : { href })}
    <div class="vgrid">
      ${items.map((it, i) =>
        videoCard(reasons ? it.video : it, {
          showProgress,
          reason: reasons ? it.reason : undefined,
        })
      )}
    </div>
  </section>`;
}

/* ------------------------------------------------------------------ */

export async function render() {
  let data;
  try {
    data = await load();
  } catch (err) {
    return errorState(err, { retryAct: 'reload-home' });
  }
  cache = data;
  return body(data);
}

async function load() {
  const [demo, watching, continueW, recs, all] = await Promise.all([
    api.demo.status(),
    api.videos.friendsWatching({ limit: 4 }),
    api.videos.continueWatching({ limit: 4 }),
    api.videos.friendRecommendations({ limit: 4 }),
    api.videos.list({ categoryId: activeCategory, limit: 24 }),
  ]);
  return {
    demo,
    watching: watching.items,
    continueW: continueW.items,
    recs: recs.items,
    all: all.items,
    total: all.total,
  };
}

function body(d) {
  const filtered = activeCategory !== 'all';
  const nothingAtAll =
    !d.watching.length && !d.continueW.length && !d.recs.length && !d.all.length && !filtered;

  return h`${chipStrip()}
  <div id="home-rows">
    ${nothingAtAll ? getStarted(d.demo.enabled) : ''}
    ${
      filtered
        ? d.all.length
          ? row(categoryName(), d.all, { plain: true })
          : emptyState({
              icon: 'compass',
              title: 'Nothing in this category yet',
              body: 'Upload something in this category, or pick another one above.',
              action: { label: 'Show all', act: 'clear-category' },
            })
        : h`${row('Friends are watching', d.watching.map((w) => w.video), { href: '#/friends' })}
           ${row('Continue watching', d.continueW, { href: '#/history', showProgress: true })}
           ${row('From your friends', d.recs, { href: '#/friends', reasons: true })}
           ${row('Recommended for you', d.all, { plain: true })}`
    }
  </div>`;
}

const categoryName = () =>
  allCategories().find((c) => c.id === activeCategory)?.name || 'Videos';

/* ------------------------------------------------------------------ */

async function rerenderRows() {
  const host = $('#home-rows');
  if (!host) return;
  host.setAttribute('aria-busy', 'true');
  try {
    cache = await load();
    fill(host, body(cache));
  } catch (err) {
    fill(host, errorState(err, { retryAct: 'reload-home' }));
  }
}

/** Only the rows change when a chip is picked — the strip keeps its scroll. */
async function selectCategory(id) {
  activeCategory = id;
  $$('#chipscroll .chip').forEach((el) => {
    el.setAttribute('aria-selected', el.dataset.id === id ? 'true' : 'false');
  });
  const host = $('#home-rows');
  if (host) fill(host, skeletonCards(8));
  try {
    cache = await load();
    fill($('#home-rows'), body(cache));
  } catch (err) {
    fill($('#home-rows'), errorState(err, { retryAct: 'reload-home' }));
  }
}

export const actions = {
  'select-category': ({ id }) => selectCategory(id),
  'clear-category': () => selectCategory('all'),
  'reload-home': () => rerenderRows(),

  'scroll-chips': ({ dir }) => {
    const strip = $('#chipscroll');
    strip?.scrollBy({ left: Number(dir) * strip.clientWidth * 0.8, behavior: 'smooth' });
  },

  'enable-demo': async (_p, _e, el) => {
    el.classList.add('is-loading');
    try {
      await api.demo.enable();
      const { syncActivitySimulation } = await import('../services/index.js');
      syncActivitySimulation();
      navigate('#/');
      location.reload();
    } catch (err) {
      el.classList.remove('is-loading');
      const { toast } = await import('../core/overlay.js');
      toast(err.message, { kind: 'error' });
    }
  },
};

export async function mount(root) {
  // A new upload, or demo content switching, changes what belongs on this page.
  // Presence is deliberately NOT wired here: the rail already reflects it live,
  // and re-flowing the grid every few seconds would fight the reader.
  disposers.push(on('videos', rerenderRows));
  disposers.push(on('demo', rerenderRows));
  void root;
}

export function unmount() {
  disposers.forEach((d) => d());
  disposers = [];
}
