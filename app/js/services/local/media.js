/**
 * Real media handling for uploads.
 *
 * Probes a chosen file for its actual duration and dimensions, and grabs a
 * poster frame off the decoded video. No server, no transcode — the file the
 * user picked is the file that plays.
 */

const POSTER_WIDTH = 640;

/** Human-readable byte size. */
export function formatBytes(bytes) {
  if (!bytes) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  const v = bytes / 1024 ** i;
  return `${v >= 100 || i === 0 ? Math.round(v) : v.toFixed(1)} ${units[i]}`;
}

export const ACCEPTED_VIDEO = 'video/mp4,video/webm,video/ogg,video/quicktime,video/x-matroska';

export function isProbablyPlayable(file) {
  if (!file?.type) return false;
  if (!file.type.startsWith('video/')) return false;
  const probe = document.createElement('video');
  // '' = no, 'maybe'/'probably' = worth trying.
  return probe.canPlayType(file.type) !== '';
}

/**
 * Decode enough of the file to read its real metadata and capture a frame.
 * @param {File|Blob} file
 * @param {{seekTo?: number}} [opts]
 * @returns {Promise<{durationSec:number, width:number, height:number, poster:Blob|null}>}
 */
export function probeVideo(file, opts = {}) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    let settled = false;

    const done = (result, err) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      video.removeAttribute('src');
      video.load();
      URL.revokeObjectURL(url);
      err ? reject(err) : resolve(result);
    };

    const timer = setTimeout(
      () => done(null, new Error('That file took too long to read. It may be corrupt or unsupported.')),
      20000
    );

    video.preload = 'metadata';
    video.muted = true;
    video.playsInline = true;
    video.crossOrigin = 'anonymous';

    video.onerror = () =>
      done(null, new Error('This browser cannot decode that file. Try an MP4 or WebM.'));

    video.onloadedmetadata = () => {
      const durationSec =
        Number.isFinite(video.duration) && video.duration > 0 ? Math.round(video.duration) : 0;
      const width = video.videoWidth || 0;
      const height = video.videoHeight || 0;

      // Seek a little way in — frame zero is very often a black frame.
      const target = opts.seekTo ?? Math.min(Math.max(durationSec * 0.1, 0.5), 3);
      const finish = (poster) => done({ durationSec, width, height, poster });

      video.onseeked = () => {
        capture(video, width, height)
          .then(finish)
          .catch(() => finish(null));
      };

      try {
        video.currentTime = target;
      } catch {
        finish(null);
      }
    };

    video.src = url;
  });
}

/** Draw the current frame to a canvas and hand back a PNG/JPEG blob. */
function capture(video, width, height) {
  return new Promise((resolve, reject) => {
    if (!width || !height) {
      reject(new Error('no dimensions'));
      return;
    }
    const w = Math.min(POSTER_WIDTH, width);
    const h = Math.round((w / width) * height);
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      reject(new Error('no 2d context'));
      return;
    }
    ctx.drawImage(video, 0, 0, w, h);
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('toBlob failed'))), 'image/jpeg', 0.82);
  });
}

/** Poster frame from an arbitrary timestamp — used by "choose thumbnail". */
export async function posterAt(file, seconds) {
  const { poster } = await probeVideo(file, { seekTo: seconds });
  return poster;
}
