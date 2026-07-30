# YouTube 2 — Build Prompt

## Role

You are a senior product designer and front-end engineer. Your task is to design and build **YouTube 2**, a full sequel to YouTube — not a re-skin, but a platform whose core gimmick fundamentally changes how people use it.

## Attached Reference Material

**Example screenshots from the app will be attached to this conversation.** These screenshots are the visual source of truth. Before producing anything:

1. Study every screenshot carefully — layout, spacing, component shapes, iconography, typography, color usage, and navigation structure.
2. Match the visual language of the screenshots exactly. Where this document and the screenshots disagree, **the screenshots win**.
3. Use the screenshots to infer anything not written here (hover states, empty states, card sizing, sidebar behavior).
4. If a screen described below has no matching screenshot, design it so it is visually indistinguishable from the ones that do.

**In the working directory you will also find a video explaining the whole concept, plus its subtitle/transcript file.** Read the subtitle file in full before you start — it is the original source this document was written from, and it carries tone, intent, and details that a spec can flatten. Use the video itself for any visual reference the screenshots don't cover.

Priority order when sources conflict: **screenshots → video → subtitles/transcript → this document.**

---

## Scope: Local Demo Now, Online Later

**This build is a local, self-contained demo. It does not connect to the internet.**

- No real network calls, no real backend, no real YouTube API.
- All videos, users, friends, chats, watch parties, clubs, and achievements run on **local mock data**.
- Anything that would normally be a server response should be a local fixture that returns instantly (or with a small fake delay, where that makes the UI feel honest).
- Real-time features (friend presence, watch parties, live chat, reactions appearing) must be **simulated locally** — fake other users, scripted activity, timers — so the experience can be demonstrated end to end without a server.

**But it must be built ready to go online later.** Architect it so that connecting it to a real backend is a swap, not a rewrite:

- Put every data access behind a clean service/API layer. The UI never touches mock data directly.
- Mock implementations and future real implementations should satisfy the same interface, so switching is a matter of changing one provider/config flag.
- Model everything asynchronously (promises/async) even when the local answer is instant, so real latency doesn't break anything later.
- Design the data shapes as if they came from a real API — proper IDs, timestamps, pagination-ready lists.
- Isolate real-time behavior (presence, sync, chat) behind an abstraction that a WebSocket implementation can drop into later.
- Keep loading, empty, and error states real, even though nothing can currently fail.

## The Core Gimmick: Friendship

A true sequel needs one big idea. YouTube 2's is **friendship**.

The premise: one of the best YouTube experiences is getting together with friends to watch videos (e.g. car crash compilations). YouTube 2 is built around that idea:

- See what your friends are watching, in real time
- Join them instantly
- Watch videos together from across the world
- See their reactions while you watch

Every feature below should feel like it serves this thesis.

---

## Feature Specification

### 1. Friends

- A dedicated **Friends tab**.
- Add friends two ways: (a) from your contacts, (b) by searching directly on the site.
- Once added, you can see **when a friend is online**.
- Friends can **opt in** to share what they're currently watching — sharing is a choice, not forced.
- If a friend is watching a video, you can **jump right in** and watch alongside them.

### 2. Friend-Based Recommendations

- A dedicated section recommending videos **based on what your friends enjoy**.
- Design note (from the source material's joke): this surfaces your friends' actual taste, for better or worse. The UI should be honest about *why* a video is recommended — e.g. "Because 3 friends watched this."

### 3. Messaging

- A chat system built into the platform.
- Send messages, **share videos** inline, and create **group chats of up to 30 people**.
- (Raised above 30 with YouTube VIP — see §11.)

### 4. Watch Parties

- **Up to 30 people** watch a video together in real time.
- Think Discord screen sharing, except natively built into the platform.
- Critically: each participant controls their **own** viewing experience without affecting anyone else's. Individually adjustable:
  - Captions
  - Video quality
  - Other personal viewing settings
- Playback position stays synced; personal settings do not.

### 5. Channel Clubs

- **Distinct from channel memberships** — this is not a paid tier.
- A large **public group chat** for the fans of a channel.
- Every creator can have their own club.
- Fans can hang out, share fan art, discuss videos, and more.
- Positioned as the successor to the current Community tab — "1,000 times better."

### 6. Bounty Board (inside Channel Clubs)

- Fans post **video ideas** to the board.
- Other fans **vote** on ideas.
- The best ideas rise to the top, where creators can actually see them.
- Rationale: many creators already get their best ideas from comments — this streamlines that process.

### 7. Reactions

- Leave **notes and emoticons directly on specific moments** in a video.
- Flow: hit the **React** button → pick a timestamp → leave your mark.
- Friends discover your reactions later, **at the exact point in the timeline** where you left them.
- Reactions should be visible on the scrubber/timeline as you watch, so you see exactly where friends reacted.
- Examples: a laughing emoji on an inside joke, or a friend leaving 30 profanities.

### 8. Visual Identity — Electric Teal

- YouTube 1's red is **gone**. This is not YouTube 1 anymore.
- The new brand color is **electric teal** — bright, high-contrast, and it should visibly *pop off the screen*.
- Teal is used throughout the entire site.
- The overall aesthetic goal: cool and technologically impressive; futuristic.
- Match the exact teal from the attached screenshots.

### 9. Categories (now viewer-facing)

- On YouTube 1, categories are selected on the creator page to tell the platform what kind of video was made — and viewers never see them.
- In YouTube 2, categories are **visible to viewers**.
- There are **more categories than ever**.
- Each category has a small **icon**, shown on the video to indicate which category it belongs to.

### 10. Customization

- **Home page backgrounds**: choose from a variety of designs, or **upload your own image**.
- **Video filters**: apply visual filters to any video during playback — e.g. **monochrome**, **negative colors**, and more.

### 11. Achievements

Designed to keep viewers engaged on the site.

**Viewer achievements**, unlocked for things like:
- Watching hundreds of videos
- Exploring different categories
- Joining watch parties
- Making friends
- Staying in a watch party for hours on end

**Creator achievements** — a completely separate system, for things like:
- Hitting subscriber milestones
- Uploading consistently
- Getting a lot of views

Achievements are **publicly visible on your account page**, so anyone can see them.

### 12. Profile vs. Channel (now separate)

YouTube 2 splits the two:

- **Channel** — still where you upload videos and pretend to be famous.
- **Profile** — all about you as a *viewer*. It contains:
  - A bio
  - Your public playlists
  - Optionally, the channels you're subscribed to (a way to meet people with similar interests)
  - All of your achievements, displayed for the entire world to see

### 13. YouTube VIP (replaces Premium)

Same core idea as Premium, but it makes you feel special.

- Removes all ads from **both YouTube and YouTube 2**
- Changes **all teal branding to shiny gold** — and this can be **toggled off** if the user prefers teal
- Group chats **beyond 30 people**
- More customization options
- More video filters
- **Classic YouTube style** (a legacy/retro theme)
- **Profile borders**

**Pricing — current state:** VIP is **free to activate right now**. Any user can turn it on with a single click, with no payment, no paywall, and no checkout flow. Do not build or mock a payment screen.

**Pricing — future state:** VIP **may become paid later**, so build for that:

- Keep VIP behind a single feature/entitlement flag (e.g. `isVIP`), checked in one place — never scattered checks across the UI.
- The activation screen should be structured so a payment step can be inserted into the flow later without redesigning the page.
- Every VIP-only capability must be gated through that same entitlement, so revoking it cleanly reverts a user to the standard experience (including branding snapping back from gold to teal).

### 14. Content Migration

- **Every video on YouTube 1 is automatically ported to YouTube 2.**
- In addition, many videos are **YouTube 2 exclusives** — these need a clear visual marker.

---

## Visual Fidelity — Highest Priority

Visual precision is the single most important quality bar on this project. A build that has every feature working but looks approximate is a failure. Treat this the way a design studio treats a pixel-accurate handoff.

### Step 0 — Extract a written design system before building anything

Before any screen is built, derive a `DESIGN-SYSTEM.md` from the screenshots and commit it to the working directory. It is the contract every screen and every subagent follows. It must contain:

- **Color:** every value as an exact hex, named by role — electric teal primary plus its hover/active/disabled variants, the full surface ramp (page, card, elevated, overlay), border colors, text primary/secondary/tertiary, semantic colors, and the complete gold VIP palette as a parallel set.
- **Typography:** the typefaces, and a full scale — every size with its paired weight, line-height, and letter-spacing, named by role (display, section heading, video title, channel name, metadata, label, caption).
- **Spacing:** one base unit and the full step scale. Every margin and padding in the build comes from it. No arbitrary pixel values.
- **Radii, borders, shadows, blurs:** exact values per elevation level.
- **Component inventory:** every repeated element in the screenshots — video card, sidebar item, friend row, chat bubble, button variants, badge, avatar, tab, modal, tooltip, scrubber — with its exact dimensions, internal spacing, and every state (default, hover, active, focus, disabled, loading, selected).
- **Layout:** grid, breakpoints, sidebar and header dimensions, content max-width, gutters.
- **Motion:** durations and easing curves per interaction type.

Implement these as CSS custom properties / design tokens. **No hard-coded colors, sizes, or spacing anywhere in the screens** — every value resolves to a token. This is what makes the gold VIP swap a one-line change instead of a rewrite.

### Reading the screenshots

- Measure, don't estimate. Compare elements against each other to derive the real scale.
- Sample colors directly from the pixels rather than guessing a close teal.
- Reproduce alignment and optical spacing exactly — if items are flush to a grid line in the screenshot, they are flush in the build.
- Note what is *absent* as carefully as what is present: no border is a decision, and so is no shadow.

### Subagents and consistency

Subagents cannot see the screenshots — they only receive text. So:

- `DESIGN-SYSTEM.md` must be complete enough that a subagent building a screen it has never seen produces something visually identical in language to the rest.
- The design system and the service-layer interface stay owned by the lead agent. Subagents consume them; they never redefine them.
- Every subagent brief must include: read `DESIGN-SYSTEM.md` first, use only tokens from it, and invent no new colors, sizes, or spacing values. If a subagent needs a value the system doesn't have, it escalates instead of inventing.

### Self-critique loop

Do not consider a screen done on first render. For each screen: build it, screenshot it, put it next to the reference, and list the differences — spacing, weight, alignment, color, proportion. Fix them. Repeat until the difference list is empty. A picture is worth a thousand tokens; look at your own work rather than assuming it matches.

### Quality floor, unannounced

Responsive down to mobile. Visible keyboard focus states. `prefers-reduced-motion` respected. Real hover, empty, loading, and error states — the customizable home background must never compromise legibility of anything layered on it.

### Where the screenshots are silent

The brief pins the visual direction, so follow it exactly wherever it speaks. For anything it doesn't cover, extrapolate from the established language rather than reaching for a generic default. The stated aesthetic goal is cool and technologically impressive — spend boldness in one place, keep everything around it disciplined, and cut decoration that doesn't serve the product.

---

## Deliverables

Unless told otherwise, produce:

1. A working, interactive front-end prototype of YouTube 2.
2. These screens at minimum:
   - Home (with customizable background, category icons, friend-based recommendations row)
   - Watch page (reactions on the timeline, filters, category badge)
   - Friends tab (online status, "currently watching," join button)
   - Chat / group chat
   - Watch party (synced playback, per-user captions & quality)
   - Channel Club, including the Bounty Board
   - Profile page (bio, public playlists, subscriptions, achievements)
   - Channel page
   - Achievements page (viewer + creator systems)
   - YouTube VIP upsell / settings, with the gold toggle

## Rules

- **Do not omit any feature listed above.** Every one is part of the spec.
- Match the attached screenshots for all visual decisions.
- Keep the tone of the product itself straight and professional — the humor in the source material is commentary, not UI copy.
- If something is genuinely ambiguous, make a decision, build it, and note the assumption at the end rather than stopping to ask.

## Open Question to Answer at the End

After building: what would *you* add to YouTube 2 that isn't on this list, and why does it serve the friendship thesis?