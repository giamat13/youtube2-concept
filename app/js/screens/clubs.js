/**
 * Creator Clubs — the directory.
 */

import { api } from '../services/index.js';
import { h, compact } from '../core/dom.js';
import { icon } from '../core/icons.js';
import { avatar, button, emptyState, errorState } from '../core/ui.js';
import { navigate } from '../core/router.js';

let clubs = [];

export function title() {
  return 'Creator Clubs';
}

export async function render() {
  try {
    clubs = (await api.clubs.list({ limit: 40 })).items;
  } catch (err) {
    return errorState(err, { retryAct: 'reload-clubs' });
  }

  return h`<div class="page">
    <div class="page__head">
      <div class="page__heading">
        <span class="page__icon">${icon('clubs')}</span>
        <div>
          <h1 class="page__title">Creator Clubs</h1>
          <p class="page__lede">
            A public group chat for the fans of a channel, plus a bounty board where video ideas get
            voted to the top. Free to join — this is not a channel membership.
          </p>
        </div>
      </div>
    </div>

    ${
      clubs.length
        ? h`<ul class="cl-grid">
            ${clubs.map(
              (c) => h`<li class="cl-card">
                <a class="cl-card__main" href="#/club/${c.id}" data-act="nav" data-href="#/club/${c.id}">
                  ${avatar(c.channel, { size: 'lg' })}
                  <div class="cl-card__meta">
                    <h2 class="cl-card__name">${c.name}</h2>
                    <p class="cl-card__stats">
                      ${compact(c.memberCount)} members • ${compact(c.onlineCount)} online
                    </p>
                    <p class="cl-card__desc clamp-2">${c.description}</p>
                  </div>
                </a>
                <div class="cl-card__foot">
                  ${button('Bounty Board', {
                    variant: 'ghost',
                    act: 'nav',
                    iconName: 'target',
                    extra: `data-href="#/club/${c.id}/bounties"`,
                  })}
                  ${
                    c.isMember
                      ? h`<span class="badge">Joined</span>`
                      : button('Join', { variant: 'primary', act: 'join', id: c.id })
                  }
                </div>
              </li>`
            )}
          </ul>`
        : emptyState({
            icon: 'clubs',
            title: 'No clubs yet',
            body: 'Clubs belong to channels. Turn on demo content in Settings to explore some, or create a club from your own channel.',
            action: { label: 'Open Settings', act: 'nav', id: '#/settings' },
          })
    }
  </div>`;
}

export const actions = {
  'reload-clubs': () => navigate('#/clubs'),
  join: async ({ id }, _e, el) => {
    await api.clubs.join(id);
    el.outerHTML = '<span class="badge">Joined</span>';
  },
};
