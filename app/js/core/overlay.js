/**
 * Modals, menus and toasts. One host element, focus-trapped, Esc to close,
 * focus restored to whatever opened it.
 */

import { h, raw, mount, $, esc } from './dom.js';
import { icon } from './icons.js';

let host = null;
let opener = null;
let onClose = null;

export function initOverlay() {
  host = document.getElementById('overlay');
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && host.firstChild) closeModal();
    if (e.key === 'Tab' && host.firstChild) trap(e);
  });
}

function focusables(root) {
  return [
    ...root.querySelectorAll(
      'a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])'
    ),
  ].filter((el) => el.offsetParent !== null);
}

function trap(e) {
  const list = focusables(host);
  if (!list.length) return;
  const first = list[0];
  const last = list[list.length - 1];
  if (e.shiftKey && document.activeElement === first) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && document.activeElement === last) {
    e.preventDefault();
    first.focus();
  }
}

/**
 * @param {{title: string, body: any, actions?: any, wide?: boolean, onClose?: Function}} opts
 */
export function openModal({ title, body, actions, wide = false, onClose: cb } = {}) {
  opener = document.activeElement;
  onClose = cb || null;
  mount(
    host,
    h`<div class="scrim" data-act="scrim-close">
      <div class="modal ${wide ? 'modal--wide' : ''}" role="dialog" aria-modal="true"
           aria-label="${title}" data-stop>
        <div class="modal__head">
          <h2 class="modal__title">${title}</h2>
          <button type="button" class="btn btn--icon" data-act="close-modal" aria-label="Close">
            ${icon('close')}
          </button>
        </div>
        <div class="modal__body">${body}</div>
        ${actions ? h`<div class="modal__actions">${actions}</div>` : ''}
      </div>
    </div>`
  );
  const list = focusables(host);
  (list.find((el) => !el.dataset.act || el.dataset.act !== 'close-modal') || list[0])?.focus();
}

export function closeModal() {
  if (!host?.firstChild) return;
  mount(host, '');
  if (onClose) {
    try {
      onClose();
    } catch (err) {
      console.error('[overlay] onClose failed', err);
    }
  }
  onClose = null;
  opener?.focus?.();
  opener = null;
}

export const isModalOpen = () => !!host?.firstChild;

/** Replace only the modal body — used by multi-step flows. */
export function setModalBody(body, actions) {
  const b = host?.querySelector('.modal__body');
  if (b) mount(b, body);
  const a = host?.querySelector('.modal__actions');
  if (a && actions !== undefined) mount(a, actions);
}

/* ------------------------------------------------------------------ */
/* Toast                                                               */
/* ------------------------------------------------------------------ */

let toastTimer = null;

export function toast(message, { kind = 'info', duration = 3200, action } = {}) {
  const el = document.getElementById('toast');
  if (!el) return;
  mount(
    el,
    h`<div class="toast toast--${kind}" role="status">
      <span class="toast__msg">${message}</span>
      ${
        action
          ? h`<button type="button" class="toast__act" data-act="${action.act}"
               ${action.id ? raw(`data-id="${esc(action.id)}"`) : ''}>${action.label}</button>`
          : ''
      }
    </div>`
  );
  el.dataset.open = '1';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    delete el.dataset.open;
  }, duration);
}

/* ------------------------------------------------------------------ */
/* Anchored menu                                                       */
/* ------------------------------------------------------------------ */

let menuEl = null;

export function openMenu(anchor, items) {
  closeMenu();
  const rect = anchor.getBoundingClientRect();
  menuEl = document.createElement('div');
  menuEl.className = 'menu';
  menuEl.setAttribute('role', 'menu');
  menuEl.innerHTML = items
    .map(
      (it) =>
        `<button type="button" role="menuitem" class="menu__item${
          it.danger ? ' menu__item--danger' : ''
        }" data-act="${esc(it.act)}"${it.id ? ` data-id="${esc(it.id)}"` : ''}>${
          it.icon ? icon(it.icon).html : ''
        }${esc(it.label)}</button>`
    )
    .join('');
  document.body.appendChild(menuEl);
  const w = menuEl.offsetWidth;
  menuEl.style.top = `${Math.min(rect.bottom + 6, window.innerHeight - menuEl.offsetHeight - 8)}px`;
  menuEl.style.left = `${Math.max(8, Math.min(rect.left, window.innerWidth - w - 8))}px`;
  menuEl.querySelector('button')?.focus();
  setTimeout(() => document.addEventListener('click', closeMenuOnce, { once: true }), 0);
}

function closeMenuOnce() {
  closeMenu();
}
export function closeMenu() {
  menuEl?.remove();
  menuEl = null;
}

/* ------------------------------------------------------------------ */
/* Tooltip                                                             */
/* ------------------------------------------------------------------ */

let tipEl = null;

export function showTooltip(target, content) {
  hideTooltip();
  tipEl = document.createElement('div');
  tipEl.className = 'tooltip';
  tipEl.innerHTML = content;
  document.body.appendChild(tipEl);
  const r = target.getBoundingClientRect();
  const t = tipEl.getBoundingClientRect();
  tipEl.style.left = `${Math.max(8, Math.min(r.left + r.width / 2 - t.width / 2, window.innerWidth - t.width - 8))}px`;
  tipEl.style.top = `${Math.max(8, r.top - t.height - 8)}px`;
}

export function hideTooltip() {
  tipEl?.remove();
  tipEl = null;
}
