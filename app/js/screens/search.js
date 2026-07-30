/**
 * Search — videos, channels and people in one place.
 *
 * People are a first-class result here, not an afterthought: adding friends by
 * searching the site is one of the two documented ways to do it.
 */

import { api } from '../services/index.js';
import { h, mount as fill, $, compact } from '../core/dom.js';
import { icon } from '../core/icons.js';
import {
  videoCard,
  avatar,
  button,
  sectionHead,
  emptyState,
  errorState,
} from '../core/ui.js';
import { navigate } from '../core/router.js';
import { toast } from '../core/overlay.js';

let query = '';
let results = { videos: [], channels: [], users: [] };

export function title() {
  return query ? `${query}` : 'Search';
}

export async function render(params) {
  query = params.query?.q || '';
  if (!query) {
    return h`<div class="page">
      ${emptyState({
        icon: 'search',
        title: 'Search YouTube 2',
        body: 'Look for videos, channels, or people to add as friends.',
      })}
    </div>`;
  }

  try {
    results = await api.search(query);
  } catch (err) {
    return errorState(err, { retryAct: 'reload-search' });
  }

  const total = results.videos.length + results.channels.length + results.users.length;

  return h`<div class="page">
    <div class="page__head">
      <div class="page__heading">
        <span class="page__icon">${icon('search')}</span>
        <div>
          <h1 class="page__title">${query}</h1>
          <p class="page__lede">
            ${total} result${total === 1 ? '' : 's'} across videos, channels and people.
          </p>
        </div>
      </div>
    </div>

    ${
      total === 0
        ? emptyState({
            icon: 'search',
            title: 'No results',
            body: 'Nothing matched that. Try a shorter phrase, or turn on demo content in Settings if this is a fresh account.',
            action: { label: 'Open Settings', act: 'nav', id: '#/settings' },
          })
        : h`${
            results.users.length
              ? h`<section class="section">
                  ${sectionHead('People')}
                  <ul class="fr-list" id="sr-users">
                    ${results.users.map(
                      (u) => h`<li class="fr-row fr-row--compact">
                        <div class="fr-row__id">
                          ${avatar(u, { size: 'lg' })}
                          <div class="fr-row__name">
                            <a class="fr-row__display" href="#/profile/${u.id}" data-act="nav"
                               data-href="#/profile/${u.id}">${u.displayName}</a>
                            <span class="fr-row__handle">${u.handle}</span>
                          </div>
                        </div>
                        <div class="fr-row__actions">
                          ${button('Add friend', {
                            variant: 'primary',
                            act: 'add-friend',
                            id: u.id,
                          })}
                        </div>
                      </li>`
                    )}
                  </ul>
                </section>`
              : ''
          }
          ${
            results.channels.length
              ? h`<section class="section">
                  ${sectionHead('Channels')}
                  <ul class="pr__subs">
                    ${results.channels.map(
                      (c) => h`<li>
                        <a class="pr__sub" href="#/channel/${c.id}" data-act="nav"
                           data-href="#/channel/${c.id}">
                          ${avatar(c, { size: 'lg' })}
                          <span class="pr__subname ellipsis">${c.name}</span>
                          <span class="pr__submeta">
                            ${compact(c.subscriberCount)} subscribers
                          </span>
                        </a>
                      </li>`
                    )}
                  </ul>
                </section>`
              : ''
          }
          ${
            results.videos.length
              ? h`<section class="section">
                  ${sectionHead('Videos')}
                  <div class="vgrid">${results.videos.map((v) => videoCard(v))}</div>
                </section>`
              : ''
          }`
    }
  </div>`;
}

export const actions = {
  'reload-search': () => location.reload(),
  'add-friend': async ({ id }, _e, el) => {
    try {
      await api.friends.add(id, 'search');
      el.textContent = 'Friends';
      el.className = 'btn btn--surface';
      el.setAttribute('disabled', '');
      toast('Friend added.', { kind: 'success' });
    } catch (err) {
      toast(err.message, { kind: 'error' });
    }
  },
};
