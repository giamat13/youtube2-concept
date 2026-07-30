# YouTube 2

A video platform built around friendship. Electric teal, not red.

This is a **real, working front end**, not a slideshow. You upload a video and it plays. It is
stored on your device and it is still there after a reload.

---

## Run it

It needs a static server (ES modules do not load from `file://`):

```bash
npx serve .
# or
python -m http.server 5500
```

Then open the printed URL. No build step, no dependencies, no npm install.

## What it does by default

Nothing is placeholder. A fresh visit gives you **your own empty account**: one user, one channel,
no videos, no friends. Then:

- **Upload → `#/upload`.** Pick or drop a video file. The browser reads its real duration and
  dimensions, grabs a poster frame off the decoded video, and stores the file in IndexedDB. It
  appears immediately on Home, on your channel, in search, and in Downloads — and it plays.
- Delete a video and its bytes are reclaimed. Storage usage is shown in Settings.

**Demo content is opt-in and off by default** (Settings → Demo content). Turning it on merges a
sample world — 87 videos, 32 people, watch parties, group chats, creator clubs, a populated bounty
board — so the social features have something to work with. Every demo record is tagged, so turning
it off removes exactly those and leaves everything you made untouched.

---

## Architecture

```
index.html
DESIGN-SYSTEM.md            the visual contract — read this before touching CSS
app/
  styles/
    tokens.css              the ONLY file with literal colour/size/duration values
    base.css                reset, type roles, focus, reduced motion
    layout.css              app shell: header, sidebar, content, friends rail
    components.css          component inventory (§7 of the design system)
    screens.css             @imports one stylesheet per screen
    screen-*.css            per-screen styles
  js/
    app.js                  routes, global actions, boot
    core/
      dom.js                `h` tagged template (auto-escaping), event delegation, formatters
      ui.js                 shared partials — videoCard, avatar, tabs, empty/error states…
      icons.js              inline SVG set
      player.js             the player, shared by Watch and Watch Party
      router.js             hash router + screen lifecycle
      state.js              session, entitlements, prefs, the single theme switch
      shell.js              persistent chrome
      overlay.js            modal, toast, menu, tooltip
      catalog.js            synchronous category/filter/background lookups
    screens/                one module per screen
    services/
      index.js              THE SWAP POINT — provider selection
      types.js              wire shapes (JSDoc)
      realtime.js           realtime abstraction + in-memory bus
      local/                the real default backend
        api.js              full service surface
        db.js               live document, demo merge/unmerge
        store.js            IndexedDB (state document + media blobs)
        media.js            duration probe + poster capture
      demo/
        fixtures.js         the optional sample world
        activity.js         scripted activity — only runs when demo is on
```

### Going online is one line

Screens import `api` and `realtime` from `services/index.js` and nothing else. They never touch
`local/` or `demo/`. To point at a real backend:

```js
// services/index.js
import { createHttpApi } from './http/api.js';
import { createSocketRealtime } from './http/realtime.js';
config.provider = 'http';
```

The HTTP implementation has to satisfy the same method surface and the shapes in `types.js`. That is
why every method is `async` even when the answer is local, every list returns
`{ items, nextCursor, total }`, IDs are opaque strings, and timestamps are ISO-8601.

Everything live — presence, party sync, chat, reactions landing, bounty votes — goes through
`realtime.subscribe(topic, handler)`. A WebSocket implementation drops in behind it; no screen
changes.

### VIP is one flag in one place

`state.can(feature)` is the only gate. `<html data-theme="gold">` redefines the `--brand-*` token set
and nothing else, which is why the entire product turns gold — and back to teal — without a single
component knowing the feature exists. Revoking the entitlement reverts the standard experience
automatically, branding included.

VIP is **free to activate**: one click, no payment, no checkout. `screens/vip.js` marks where a
payment step slots in later without redesigning the page.

---

## Feature map

| Spec | Where |
|---|---|
| Friends, online status, currently watching, join | `#/friends`, the Active Friends rail |
| Add from contacts / by searching the site | `#/friends` → Add friends |
| Friend-based recommendations with a stated reason | Home → "From your friends" |
| Messaging, inline video shares, groups to 30 | `#/messages` |
| Watch parties, synced position, per-person captions/quality/filters | `#/party/:id` |
| Channel Clubs | `#/clubs`, `#/club/:id` |
| Bounty Board | `#/club/:id/bounties` |
| Reactions pinned to a timestamp | `#/watch/:id` — the scrubber lane and the reactions list |
| Electric teal identity | `tokens.css` |
| Viewer-facing categories with icons | every video card, the Home chip strip |
| Home backgrounds + video filters | `#/settings`, the player's palette button |
| Achievements (viewer + creator) | `#/achievements` |
| Profile vs Channel, split | `#/profile` vs `#/channel/:id` |
| YouTube VIP with the gold toggle | `#/vip` |
| Ported vs YouTube 2 exclusive | the Exclusive marker; Channel → Exclusives tab |

---

## Assumptions and decisions

Where the brief or the screenshots were silent, these are the calls made.

**Scope**

1. **Real by default, demo opt-in.** The original brief described a mock demo; the follow-up asked
   for a real app with demo behind a setting. "Real" here means a genuine local-first backend —
   IndexedDB, real files, real persistence — because there is no server to talk to. It is a swap,
   not a rewrite, when one appears.
2. **The signed-in account is created locally on first run**, named "You" / `@you`, editable from
   the Profile. There is no sign-in, because there is nothing to sign in to.
3. **Enabling demo content keeps your real account** as the signed-in user and rewrites the fixture
   world's own "you" onto it, so your demo messages, votes and playlists are genuinely yours.

**Visual**

4. **Fonts.** The screenshots use a Roboto-class grotesque. Loading a webfont would be a network
   call in an offline build, so the stack leads with Roboto and falls back to the nearest installed
   grotesque (Segoe UI on Windows). Metrics are close; letterforms differ slightly.
5. **`--card-min` is 224px, not the measured 232px.** At the reference width a 232px minimum falls
   9px short of four columns and silently drops to three. 224 preserves the reference's
   four-across grid.
6. **Card grid gap is 10px.** Measured at 9px — unusually tight, and kept, because that density is
   part of the look.
7. **Watch and Watch Party hide the Active Friends rail**, and Watch Party also collapses the
   sidebar, because the reference party screenshot shows neither. Both are one click away.
8. **No image assets ship.** Thumbnails, avatars and banners are procedural recipes (CSS gradient +
   caption text) rather than files. Uploaded videos get a real captured poster frame. The one real
   media file is `vid.mp4`, wired to "Funniest Surfing Fails 2026" so the player has something to
   actually decode in demo mode.
9. **Achievement tiers are conveyed with border weight and existing tokens**, not four new colours,
   so the gold swap keeps working. Bronze/silver/gold/platinum are therefore less differentiated
   than a dedicated palette would make them.
10. **Category colours and emoji** were sampled from the badges on the reference home page; the
    categories beyond the eight visible there were extrapolated in the same register (18 total).

**Behaviour**

11. **"Invite to a watch party" adds the person directly**, because in a local build there is no one
    to deliver an invitation to. The UI says what happened instead of showing a fake pending state.
12. **Camera, microphone, voice search and calls are declined honestly** with a line explaining the
    build has no device or server access, rather than mimed. Party tiles show avatars.
13. **Group chat cap is 30, raised to 300 with VIP.** The brief says "beyond 30" without a number.
14. **Bounty vote counts drift live but the board does not re-sort under you** — re-ordering rows
    while someone is reading them makes the board unusable.
15. **Presence is deliberately not wired to Home's grid.** The rail reflects it live; re-flowing the
    video grid every few seconds fights the reader.
16. **Downloads** lists locally-stored videos, since uploaded files are already on the device — the
    concept only has separate meaning for videos you did not upload.

**Known limits**

17. Search is substring matching over titles, channel names and handles. No ranking.
18. Watch history is derived from resume positions rather than a separate event log.
19. Playlist editing (add/remove/reorder) is not built; playlists are readable and seedable.
20. `prefers-reduced-motion` collapses every duration token centrally in `base.css`; the floating
    party emotes are suppressed outright.

---

## What I would add

**Shared reaction threads that become a second timeline.**

Reactions today are individual marks. The obvious next move is letting a reaction be *replied to* —
so a moment in a video accumulates a small conversation pinned to that second, and the scrubber
shows where the conversation is dense rather than only where marks exist.

It serves the friendship thesis better than any of the individual features do, because it fixes the
one thing watch parties cannot: **being in the same video at different times.** A watch party needs
everyone free at once. A reaction thread lets the group experience accrete asynchronously — you
watch on Tuesday, laugh at 4:12, and on Thursday your friend arrives at 4:12 and finds you already
there, and answers. The best part of watching with friends is the commentary, and commentary is
currently the only part the product throws away the moment the party ends.

It also compounds with what already exists: the bounty board proves fans will collectively rank
things, and reaction density is the same signal applied to a timeline — which is exactly the data a
creator would want, and exactly what a "jump to the best bit" affordance would run on.
