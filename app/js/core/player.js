/**
 * The player, shared by the watch page and watch parties.
 *
 * Two things matter about its design:
 *  - Personal settings (captions, quality, filter, volume) are LOCAL. In a party
 *    they are never broadcast; only position and play/pause are shared.
 *  - Reactions live on the scrubber at their timestamp, so you can see exactly
 *    where friends reacted before you get there.
 *
 * A video with a real `mediaUrl` plays that file. Without one there is nothing to
 * decode, so the frame shows an honest placeholder and the transport still runs
 * off a clock — the reactions, scrubber and sync are all still demonstrable.
 */

import { h, raw, esc, duration, sx } from './dom.js';
import { icon } from './icons.js';
import { allFilters, getFilter } from './catalog.js';

export function createPlayer({
  video,
  reactions = [],
  settings = {},
  party = false,
  onTime,
  onSeek,
  onPlayState,
}) {
  let el = null;
  let media = null;
  let scrubEl = null;
  let raf = 0;
  let clock = 0;
  let position = 0;
  let playing = false;
  let dragging = false;
  let local = {
    captions: !!settings.captions,
    quality: settings.quality || 'auto',
    filter: settings.filter || 'none',
    volume: settings.volume ?? 1,
    muted: false,
  };
  let list = [...reactions];

  const dur = () => video?.durationSec || 0;
  const pct = () => (dur() ? Math.min(100, (position / dur()) * 100) : 0);

  /* ------------------------------------------------------------------ */
  /* Markup                                                              */
  /* ------------------------------------------------------------------ */

  function markup() {
    const filterClass = getFilter(local.filter)?.className || 'f-none';
    return h`<div class="player" data-party="${party ? 'true' : 'false'}" id="player">
      ${
        video?.mediaUrl
          ? h`<video class="${filterClass}" id="player-media" playsinline preload="metadata"
                 src="${video.mediaUrl}" ${local.captions ? raw('data-captions="on"') : ''}></video>`
          : h`<div class="player__fallback ${filterClass}" id="player-media">
              <div class="player__fallbackInner">
                ${icon('video')}
                <p class="player__fallbackTitle">${video?.title || ''}</p>
                <p class="player__fallbackNote">
                  No media file is attached to this video, so there is nothing to decode.
                  Playback position, reactions and party sync all still work.
                </p>
              </div>
            </div>`
      }

      ${
        local.captions
          ? h`<div class="player__captions" id="player-captions" aria-live="off">
              <span>Captions are on for you only.</span>
            </div>`
          : ''
      }

      <div class="player__controls">
        <div class="scrub" id="scrub" role="slider" tabindex="0"
             aria-label="Seek" aria-valuemin="0" aria-valuemax="${dur()}"
             aria-valuenow="${Math.round(position)}"
             aria-valuetext="${duration(position)} of ${duration(dur())}">
          <div class="scrub__track">
            <div class="scrub__buffer" style="width:0%"></div>
            <div class="scrub__played" id="scrub-played" style="${sx({ width: pct() + '%' })}"></div>
            <div class="scrub__knob" id="scrub-knob" style="${sx({ left: pct() + '%' })}"></div>
            <div id="scrub-pins">${pins()}</div>
          </div>
        </div>

        <div class="player__row">
          <button type="button" class="pbtn" id="player-play" data-act="player-toggle"
                  aria-label="${playing ? 'Pause' : 'Play'}">
            ${playing ? icon('pause') : icon('play')}
          </button>
          <button type="button" class="pbtn" data-act="player-mute"
                  aria-label="${local.muted ? 'Unmute' : 'Mute'}">
            ${local.muted ? icon('volumeOff') : icon('volume')}
          </button>
          <span class="player__time" id="player-time">
            ${duration(position)} / ${duration(dur())}
          </span>
          <span class="spacer"></span>

          <button type="button" class="pbtn" data-act="open-react" aria-label="Leave a reaction">
            ${icon('emoji')}
          </button>
          <button type="button" class="pbtn" data-act="open-filters" aria-label="Video filters"
                  data-active="${local.filter !== 'none' ? 'true' : 'false'}">
            ${icon('palette')}
          </button>
          <button type="button" class="pbtn" data-act="player-back10" aria-label="Back 10 seconds">
            ${icon('rewind')}
          </button>
          <button type="button" class="pbtn" data-act="player-cc" aria-label="Subtitles"
                  aria-pressed="${local.captions ? 'true' : 'false'}">
            ${icon('cc')}
          </button>
          <button type="button" class="pbtn" data-act="open-quality" aria-label="Quality">
            ${icon('settings')}
          </button>
          <button type="button" class="pbtn" data-act="player-theater" aria-label="Theater mode">
            ${icon('theater')}
          </button>
          <button type="button" class="pbtn" data-act="player-full" aria-label="Full screen">
            ${icon('fullscreen')}
          </button>
        </div>
      </div>
    </div>`;
  }

  /** §7 — reaction pins sit on the scrubber lane at their timestamp. */
  function pins() {
    if (!dur()) return raw('');
    return h`${list.map(
      (r) => h`<button type="button" class="reaction-pin"
        style="${sx({ left: `${Math.min(100, (r.atSec / dur()) * 100)}%` })}"
        data-act="seek-reaction" data-at="${r.atSec}" data-id="${r.id}"
        aria-label="${esc(
          `${r.author?.displayName || 'A friend'} reacted ${r.emoji} at ${duration(r.atSec)}${
            r.note ? `: ${r.note}` : ''
          }`
        )}"
        title="${esc(
          `${r.author?.displayName || 'A friend'} • ${duration(r.atSec)}${r.note ? ` — ${r.note}` : ''}`
        )}">${r.emoji}</button>`
    )}`;
  }

  function filterMenu() {
    return h`<div class="player-sheet" id="player-sheet">
      <p class="player-sheet__title">Video filters</p>
      <div class="player-sheet__grid">
        ${allFilters().map(
          (f) => h`<button type="button" class="chip"
            aria-checked="${local.filter === f.id ? 'true' : 'false'}"
            role="radio" data-act="set-player-filter" data-id="${f.id}">${f.name}</button>`
        )}
      </div>
      <p class="player-sheet__note">Filters are yours only — nobody else's picture changes.</p>
    </div>`;
  }

  function qualityMenu() {
    const opts = ['auto', '144p', '360p', '480p', '720p', '1080p', '1440p', '2160p'];
    return h`<div class="player-sheet" id="player-sheet">
      <p class="player-sheet__title">Quality</p>
      <div class="player-sheet__grid">
        ${opts.map(
          (q) => h`<button type="button" class="chip"
            aria-checked="${local.quality === q ? 'true' : 'false'}"
            role="radio" data-act="set-player-quality" data-id="${q}">${q}</button>`
        )}
      </div>
      <p class="player-sheet__note">
        ${party
          ? 'Your quality only. Everyone in the party picks their own.'
          : 'Applies to this device.'}
      </p>
    </div>`;
  }

  /* ------------------------------------------------------------------ */
  /* Runtime                                                             */
  /* ------------------------------------------------------------------ */

  function paint() {
    const played = el?.querySelector('#scrub-played');
    const knob = el?.querySelector('#scrub-knob');
    const time = el?.querySelector('#player-time');
    const scrub = el?.querySelector('#scrub');
    const p = pct();
    if (played) played.style.width = `${p}%`;
    if (knob) knob.style.left = `${p}%`;
    if (time) time.textContent = `${duration(position)} / ${duration(dur())}`;
    if (scrub) {
      scrub.setAttribute('aria-valuenow', String(Math.round(position)));
      scrub.setAttribute('aria-valuetext', `${duration(position)} of ${duration(dur())}`);
    }
    // A pin the playhead just crossed pulses once.
    for (const pin of el?.querySelectorAll('.reaction-pin') || []) {
      const at = Number(pin.dataset.at);
      const live = Math.abs(at - position) < 0.6;
      if (live && pin.dataset.live !== 'true') pin.dataset.live = 'true';
      else if (!live && pin.dataset.live === 'true') delete pin.dataset.live;
    }
  }

  function tick(ts) {
    if (playing && !dragging) {
      if (media?.tagName === 'VIDEO' && !media.paused) {
        position = media.currentTime;
      } else {
        const dt = clock ? (ts - clock) / 1000 : 0;
        position = Math.min(dur(), position + dt);
        if (dur() && position >= dur()) {
          position = dur();
          setPlaying(false);
        }
      }
      clock = ts;
      paint();
      onTime?.(position);
    } else {
      clock = ts;
    }
    raf = requestAnimationFrame(tick);
  }

  function setPlaying(next, { silent = false } = {}) {
    playing = next;
    const btn = el?.querySelector('#player-play');
    if (btn) {
      btn.innerHTML = (next ? icon('pause') : icon('play')).html;
      btn.setAttribute('aria-label', next ? 'Pause' : 'Play');
    }
    if (media?.tagName === 'VIDEO') {
      if (next) media.play().catch(() => {});
      else media.pause();
    }
    if (!silent) onPlayState?.(next);
  }

  function seek(seconds, { silent = false } = {}) {
    position = Math.max(0, Math.min(dur() || seconds, seconds));
    if (media?.tagName === 'VIDEO') {
      try {
        media.currentTime = position;
      } catch {
        /* not seekable yet */
      }
    }
    paint();
    if (!silent) onSeek?.(position);
  }

  function applyFilter(id) {
    local.filter = id;
    const cls = getFilter(id)?.className || 'f-none';
    if (media) {
      media.className = media.tagName === 'VIDEO' ? cls : `player__fallback ${cls}`;
    }
    const btn = el?.querySelector('[data-act="open-filters"]');
    btn?.setAttribute('data-active', id !== 'none' ? 'true' : 'false');
  }

  function pointerSeek(event) {
    const track = el?.querySelector('.scrub__track');
    if (!track || !dur()) return;
    const rect = track.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
    seek(ratio * dur());
  }

  /* ------------------------------------------------------------------ */
  /* Public surface                                                      */
  /* ------------------------------------------------------------------ */

  return {
    html: markup,
    filterMenu,
    qualityMenu,

    attach(root) {
      el = root.querySelector('#player');
      media = root.querySelector('#player-media');
      scrubEl = root.querySelector('#scrub');
      if (media?.tagName === 'VIDEO') {
        media.volume = local.volume;
        media.muted = local.muted;
        media.addEventListener('ended', () => setPlaying(false));
      }

      const down = (e) => {
        dragging = true;
        pointerSeek(e);
        const move = (ev) => dragging && pointerSeek(ev);
        const up = () => {
          dragging = false;
          window.removeEventListener('pointermove', move);
          window.removeEventListener('pointerup', up);
        };
        window.addEventListener('pointermove', move);
        window.addEventListener('pointerup', up);
      };
      const keys = (e) => {
        const step = e.shiftKey ? 30 : 5;
        if (e.key === 'ArrowRight') seek(position + step);
        else if (e.key === 'ArrowLeft') seek(position - step);
        else if (e.key === 'Home') seek(0);
        else if (e.key === 'End') seek(dur());
        else if (e.key === ' ' || e.key === 'Enter') setPlaying(!playing);
        else return;
        e.preventDefault();
      };
      scrubEl?.addEventListener('pointerdown', down);
      scrubEl?.addEventListener('keydown', keys);
      applyFilter(local.filter);
      raf = requestAnimationFrame(tick);
      return () => {
        cancelAnimationFrame(raf);
        scrubEl?.removeEventListener('pointerdown', down);
        scrubEl?.removeEventListener('keydown', keys);
      };
    },

    toggle: () => setPlaying(!playing),
    play: () => setPlaying(true),
    pause: () => setPlaying(false),
    seek,
    back10: () => seek(position - 10),
    get position() {
      return position;
    },
    get playing() {
      return playing;
    },
    get local() {
      return { ...local };
    },

    setFilter: applyFilter,

    setQuality(q) {
      local.quality = q;
    },

    toggleCaptions() {
      local.captions = !local.captions;
      const btn = el?.querySelector('[data-act="player-cc"]');
      btn?.setAttribute('aria-pressed', String(local.captions));
      let box = el?.querySelector('#player-captions');
      if (local.captions && !box) {
        box = document.createElement('div');
        box.className = 'player__captions';
        box.id = 'player-captions';
        box.innerHTML = '<span>Captions are on for you only.</span>';
        el?.insertBefore(box, el.querySelector('.player__controls'));
      } else if (!local.captions && box) {
        box.remove();
      }
      return local.captions;
    },

    toggleMute() {
      local.muted = !local.muted;
      if (media?.tagName === 'VIDEO') media.muted = local.muted;
      const btn = el?.querySelector('[data-act="player-mute"]');
      if (btn) {
        btn.innerHTML = (local.muted ? icon('volumeOff') : icon('volume')).html;
        btn.setAttribute('aria-label', local.muted ? 'Unmute' : 'Mute');
      }
      return local.muted;
    },

    /** Party sync: adopt the shared playhead without echoing it back. */
    syncTo(seconds, isPlaying) {
      if (Math.abs(seconds - position) > 1.5) seek(seconds, { silent: true });
      if (isPlaying !== playing) setPlaying(isPlaying, { silent: true });
    },

    addReaction(reaction) {
      list.push(reaction);
      const host = el?.querySelector('#scrub-pins');
      if (host) host.innerHTML = pins().html;
    },

    setReactions(next) {
      list = [...next];
      const host = el?.querySelector('#scrub-pins');
      if (host) host.innerHTML = pins().html;
    },

    toggleTheater() {
      el?.classList.toggle('player--theater');
    },

    async fullscreen() {
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else await el?.requestFullscreen();
      } catch {
        /* denied — nothing to recover */
      }
    },
  };
}
