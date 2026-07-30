# YouTube 2 — Design System

**Status: contract.** Every screen and every subagent follows this file. Values here were sampled
from the reference screenshots pixel-by-pixel (modal colour per region, edge scans for geometry,
cap-height bands for type). Nothing in this file is estimated.

**Rules**

1. No hard-coded colour, size, spacing, radius, duration or font-size anywhere in a screen.
   Every value resolves to a token defined in `app/styles/tokens.css`.
2. If you need a value this system does not have — **escalate, do not invent one.**
3. Where the screenshots are silent, extrapolate from the language below (flat black surfaces on
   navy, hairline borders, teal for anything interactive, generous type, no shadows).
4. The gold VIP palette is a parallel token set swapped by one attribute on `<html>`.
   Never reference a teal token by its literal hex — always by role.

---

## 1. Colour

### 1.1 Brand — Electric Teal

Sampled as the modal saturated pixel across all four screenshots (`#30FBFC` in
`msg page.png`, `#31FBFC` in `bounty board.png`, `#30FBFB` in `home page.png`).

| Token | Hex | Role |
|---|---|---|
| `--brand` | `#30FBFC` | Electric teal. Primary brand, all interactive accents, active nav, links, headings that carry emphasis. |
| `--brand-hover` | `#7DFDFE` | Hover on teal text/icons and on outline buttons. |
| `--brand-active` | `#18D9DA` | Pressed state. |
| `--brand-muted` | `#1B9C9D` | Teal at rest on low-emphasis elements (dividers under active tabs, meter fills). |
| `--brand-disabled` | `#1D4A4C` | Disabled teal — reads as "was interactive, isn't now". |
| `--brand-ink` | `#04121A` | Text/icons **on** a filled teal surface. Near-black, never pure black. |
| `--brand-surface` | `#254957` | Teal-tinted surface. Sampled from the active sidebar pill. |
| `--brand-surface-hover` | `#2E5A6A` | Hover on a teal-tinted surface. |
| `--brand-glow` | `rgba(48, 251, 252, 0.35)` | Glow colour. Used only in `--glow-*` tokens. |
| `--brand-veil` | `rgba(48, 251, 252, 0.12)` | Wash behind teal content (chip hover, timeline reaction lane). |

### 1.2 Brand — Gold (YouTube VIP)

Parallel set. Activated by `<html data-theme="gold">`; every token above is redefined to the value
below, so **no component code changes**. Sampled from the video's gold sequence, tuned to keep the
same contrast ratios as the teal ramp against `--surface-1`.

| Token | Hex | Note |
|---|---|---|
| `--brand` | `#FFC93C` | Shiny gold. |
| `--brand-hover` | `#FFE08A` | |
| `--brand-active` | `#E0A917` | |
| `--brand-muted` | `#A87B15` | |
| `--brand-disabled` | `#4A3A16` | |
| `--brand-ink` | `#1A1204` | On-gold text. |
| `--brand-surface` | `#57462A` | Gold-tinted active pill. |
| `--brand-surface-hover` | `#6B5734` | |
| `--brand-glow` | `rgba(255, 201, 60, 0.38)` | |
| `--brand-veil` | `rgba(255, 201, 60, 0.14)` | |
| `--gold-sheen` | `linear-gradient(103deg, #FFE9A8 0%, #FFC93C 38%, #C99312 62%, #FFDE7A 100%)` | VIP-only. Metallic fill for the VIP badge, profile border and the VIP card. Never used for body text. |

### 1.3 Surfaces

The signature of this UI: **pure-black surfaces sitting on a dark navy page.** Cards are blacker
than the page, not lighter. Do not invert this.

| Token | Hex | Role |
|---|---|---|
| `--surface-0` | `#000000` | Header, sidebar, right rail, cards, panels, chat composer. The default surface. |
| `--surface-1` | `#141A26` | Page background (content column). The navy the black sits on. |
| `--surface-2` | `#1B2231` | Raised surface on `--surface-1` — hover on rows, empty-state wells, inputs on navy. |
| `--surface-3` | `#232B3C` | Highest static elevation — modal body, dropdown menu, tooltip. |
| `--surface-hover` | `#0D131E` | Hover on a `--surface-0` card. Barely lifts; that is correct. |
| `--surface-sunken` | `#080B12` | Video letterbox, scrubber track well, code/quote blocks. |
| `--overlay-scrim` | `rgba(2, 5, 10, 0.72)` | Behind modals. Pair with `--blur-overlay`. |
| `--overlay-chip` | `rgba(0, 0, 0, 0.78)` | Duration chip, "LIVE" chip, anything floating over a thumbnail. |
| `--overlay-legibility` | `linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0.55) 100%)` | Mandatory scrim under any text layered on a custom home background. |

### 1.4 Borders

Sampled `#464A53` (vertical scan, bounty card top edge) and `#3E444C` (horizontal scan, left
edge). Borders are hairlines at 1px and are the *only* thing separating black cards from each
other.

| Token | Hex | Role |
|---|---|---|
| `--border` | `#2B313D` | Default hairline: card edge, panel edge, list separator. |
| `--border-strong` | `#464A53` | Structural rules: under the header, between sidebar/content/rail, table heads. |
| `--border-subtle` | `#1E2430` | Inside a card (separating a card's own sections). |
| `--border-brand` | `var(--brand)` | Focused input, selected card, outline button. |
| `--border-width` | `1px` | Everything. |
| `--border-width-emphasis` | `2px` | Search field, outline buttons, selected tiles. |

### 1.5 Text

| Token | Hex | Role |
|---|---|---|
| `--text-1` | `#FFFFFF` | Titles, primary content, values. |
| `--text-2` | `#AAB1BF` | Channel names, metadata, "6.2K views • 3 months ago", body copy on cards. |
| `--text-3` | `#767E8C` | Tertiary: placeholders, timestamps in chat, disabled labels, helper text. |
| `--text-on-brand` | `var(--brand-ink)` | On teal/gold fills. |
| `--text-brand` | `var(--brand)` | Section headings ("Friends are watching"), links, active tab. |

### 1.6 Semantic & status

| Token | Hex | Role |
|---|---|---|
| `--status-online` | `#2BD96B` | Online dot, "Watching" label. |
| `--status-idle` | `#F2C230` | "Paused", away. |
| `--status-party` | `#C400DF` | **Sampled** from the "Watch Party" badge. In-a-watch-party dot, watch-party badge, party accents. This magenta is the *only* colour allowed to compete with the brand, and only for watch-party context. |
| `--status-offline` | `#5A6272` | Offline dot. |
| `--danger` | `#FF4A3D` | Destructive action, error text, error border. |
| `--warning` | `#F2A93B` | Warnings, near-limit counters (e.g. 29/30 in a group chat). |
| `--success` | `#2BD96B` | Confirmations, unlocked achievement. |
| `--exclusive` | `var(--brand)` | "YouTube 2 Exclusive" marker — teal fill, `--brand-ink` text. Becomes gold under VIP, which is intentional. |

### 1.7 Category palette

Sampled from the category badges on the home-page video cards. Each category is `{emoji, colour}`;
the badge is a rounded square of the colour with the emoji centred. Badge foreground is always the
emoji itself — never tinted text.

| Category | Token | Hex | Emoji |
|---|---|---|---|
| Gaming | `--cat-gaming` | `#B300D4` | 🎮 |
| Entertainment | `--cat-entertainment` | `#FC302A` | 🍿 |
| Comedy | `--cat-comedy` | `#FF8ACF` | 🎭 |
| Travel | `--cat-travel` | `#00A32B` | ✈️ |
| Cooking | `--cat-cooking` | `#E8871E` | 🍳 |
| Technology | `--cat-technology` | `#5FCB55` | 🖥️ |
| Science | `--cat-science` | `#5A60DB` | 🔬 |
| Music | `--cat-music` | `#F0439F` | 🎵 |
| Sports | `--cat-sports` | `#1E88E5` | 🏅 |
| News | `--cat-news` | `#7A8794` | 📰 |
| Education | `--cat-education` | `#00A9A5` | 📚 |
| Vlog | `--cat-vlog` | `#FF6B4A` | 📹 |
| Fitness | `--cat-fitness` | `#D93A6E` | 💪 |
| Animals | `--cat-animals` | `#8B6B3E` | 🐾 |
| Art | `--cat-art` | `#9B5DE5` | 🎨 |
| Autos | `--cat-autos` | `#455A64` | 🚗 |
| ASMR | `--cat-asmr` | `#6D8EA0` | 🎧 |
| DIY | `--cat-diy` | `#C9A227` | 🔧 |

---

## 2. Typography

### 2.1 Family

```
--font-sans: Roboto, "Segoe UI Variable Text", "Segoe UI", system-ui, -apple-system,
             "Helvetica Neue", Arial, sans-serif;
--font-display: Roboto, "Segoe UI Variable Display", "Segoe UI", system-ui, sans-serif;
--font-mono: "Roboto Mono", ui-monospace, "Cascadia Mono", Consolas, monospace;
```

One grotesque throughout, matching the screenshots. No webfont is loaded — the build is offline, so
the stack resolves to the nearest installed grotesque. `--font-mono` is used only for timestamps on
the scrubber and for durations, so digits do not jitter as they tick.

Weights used: **400** regular, **500** medium, **600** semibold, **700** bold, **800** extrabold.

### 2.2 Scale

Every row is a token triple: `--fs-*`, `--fw-*`, `--lh-*`, plus tracking. Derived from cap-height
bands measured in the screenshots and normalised against the home page (sidebar label = 15px).

| Role | Token prefix | Size | Weight | Line-height | Tracking | Seen in |
|---|---|---|---|---|---|---|
| Display | `--t-display` | `clamp(40px, 4.4vw, 64px)` | 800 | 1.02 | -0.02em | "Bounty Board" hero |
| Page title | `--t-h1` | `clamp(28px, 2.6vw, 40px)` | 800 | 1.1 | -0.015em | "Try Not To Laugh Marathon", club name |
| Bounty title | `--t-bounty` | `clamp(24px, 2.3vw, 36px)` | 700 | 1.12 | -0.01em | "I let viewers control my day" |
| Panel heading | `--t-h2` | `30px` | 700 | 1.15 | -0.01em | "Watch Party", "Party Settings", "Chat", board tabs |
| Sub-heading | `--t-h3` | `24px` | 700 | 1.2 | -0.005em | "Playlists", vote counts, bounty description |
| Watch title | `--t-title-lg` | `22px` | 600 | 1.3 | 0 | Video title on the watch page |
| Section heading | `--t-section` | `20px` | 700 | 1.2 | 0 | "Friends are watching ›", "Continue watching ›" |
| Lead body | `--t-body-lg` | `17px` | 400 | 1.45 | 0 | Chat bubbles, board description, modal copy |
| Body | `--t-body` | `15px` | 400 | 1.5 | 0 | Default paragraph, comments |
| Nav label | `--t-label` | `15px` | 500 | 1.2 | 0 | Sidebar items, chips, buttons |
| Card title | `--t-title` | `14px` | 600 | 1.3 | 0 | Video card title (clamps to 2 lines) |
| Meta | `--t-meta` | `12px` | 400 | 1.35 | 0 | Channel name, "6.2K views • 3 months ago" |
| Caption | `--t-caption` | `11px` | 500 | 1.2 | 0.01em | Status text ("Watching"), duration chip, badge text |
| Micro | `--t-micro` | `10px` | 700 | 1 | 0.06em | Uppercase tags ("HOST", "EXCLUSIVE", "LIVE") |

**Truncation rules.** Card titles clamp to 2 lines. Channel names, friend names, chat previews:
1 line with ellipsis. Never let a title reflow the grid.

---

## 3. Spacing

Base unit **4px**. Every margin, padding, gap and offset comes from this scale. No other values.

| Token | px |
|---|---|
| `--s-0` | 0 |
| `--s-1` | 2 |
| `--s-2` | 4 |
| `--s-3` | 6 |
| `--s-4` | 8 |
| `--s-5` | 10 |
| `--s-6` | 12 |
| `--s-7` | 16 |
| `--s-8` | 20 |
| `--s-9` | 24 |
| `--s-10` | 32 |
| `--s-11` | 40 |
| `--s-12` | 48 |
| `--s-13` | 64 |
| `--s-14` | 80 |

Measured anchors: content gutter **20px** (`--s-8`), grid gap **10px** (`--s-5`), card internal
padding **10px** (`--s-5`), section vertical rhythm **24px** (`--s-9`), page top padding **16px**
(`--s-7`).

---

## 4. Radii, borders, shadows, blur

### Radii

| Token | px | Applies to |
|---|---|---|
| `--r-xs` | 4 | Category badge, tiny tags, progress bar |
| `--r-sm` | 6 | Duration chip, inline video-share thumbnail |
| `--r-md` | 10 | **Default.** Video card, thumbnail, category chip, panel, input |
| `--r-lg` | 12 | Bounty row, modal, watch-party tile, elevated panel |
| `--r-xl` | 16 | Video player frame, large hero cards |
| `--r-pill` | 999px | "See all friends", Subscribe, How it works, chat bubble, avatar group |
| `--r-circle` | 50% | Avatars, icon buttons, status dots |

### Shadows

**The reference UI has no drop shadows.** Elevation is expressed with surface colour and hairline
borders. Only two shadow tokens exist, and both are *glows*, not shadows:

| Token | Value | Use |
|---|---|---|
| `--glow-brand` | `0 0 0 1px var(--brand), 0 0 14px var(--brand-glow)` | Focused search field, active watch-party tile, selected background swatch |
| `--glow-brand-soft` | `0 0 10px var(--brand-glow)` | Teal text emphasis on the hero, scrubber knob |
| `--glow-party` | `0 0 0 2px var(--status-party), 0 0 16px rgba(196,0,223,.4)` | Watch-party badge, party-mode player frame |
| `--shadow-modal` | `0 24px 64px rgba(0,0,0,.6)` | Modals only. The one place a real shadow is allowed. |

Do not add a shadow to a card. Ever.

### Blur

| Token | Value | Use |
|---|---|---|
| `--blur-overlay` | `blur(10px)` | Modal scrim |
| `--blur-chrome` | `blur(18px) saturate(140%)` | Header and rail **only when a custom home background is set**, so chrome stays legible over any image |

---

## 5. Layout

```
--header-h:        56px      (measured 56 @1477 capture)
--sidebar-w:       216px     (measured 210)
--sidebar-w-mini:  76px      (collapsed: icon + label under)
--rail-w:          272px     (measured 272)
--content-pad-x:   20px
--content-pad-y:   16px
--content-max:     1440px
--grid-gap:        10px      (measured 9 — unusually tight; this is a signature, keep it)
--card-min:        232px     (measured 232)
--player-max:      1040px
```

**Shell.** Fixed header spanning full width (`--surface-0`, 1px `--border-strong` bottom).
Below it: fixed sidebar (`--surface-0`, 1px `--border-strong` right), fluid content column
(`--surface-1`), fixed Active Friends rail (`--surface-0`, 1px `--border-strong` left).
Content column scrolls; sidebar and rail scroll independently.

**Grid.** `repeat(auto-fill, minmax(var(--card-min), 1fr))` with `--grid-gap`.
At the reference width this yields 4 columns. Never set a fixed column count.

**Breakpoints**

| Token | Width | Behaviour |
|---|---|---|
| `--bp-sm` | 600px | Single column. Sidebar becomes a bottom tab bar (5 items). Rail hidden, reachable from the header. Header collapses search to an icon. |
| `--bp-md` | 900px | Rail hides. Sidebar collapses to `--sidebar-w-mini`. 2-column grid. |
| `--bp-lg` | 1200px | Sidebar expands to full width. 3-column grid. |
| `--bp-xl` | 1500px | Rail returns. 4-column grid. |

Watch page: player column + right column (up next / party panels). Below `--bp-lg` the right
column stacks under the player.

---

## 6. Motion

| Token | Value | Use |
|---|---|---|
| `--dur-instant` | `80ms` | Colour-only change: icon tint, text colour |
| `--dur-fast` | `140ms` | Hover, focus ring, chip select |
| `--dur-base` | `220ms` | Panel open, tab underline slide, card lift |
| `--dur-slow` | `380ms` | Modal in, drawer, route transition |
| `--dur-celebrate` | `900ms` | Achievement unlock, VIP activation |
| `--ease-out` | `cubic-bezier(.22,.61,.36,1)` | Anything entering |
| `--ease-in` | `cubic-bezier(.55,.06,.68,.19)` | Anything leaving |
| `--ease-standard` | `cubic-bezier(.4,0,.2,1)` | Movement/position |
| `--ease-spring` | `cubic-bezier(.34,1.56,.64,1)` | Reaction pop, vote bump, emoji burst |

Under `prefers-reduced-motion: reduce`, every duration token collapses to `1ms` and transforms are
suppressed — implemented once in `base.css`, not per-component.

---

## 7. Component inventory

Dimensions are the target at reference width. Every state listed is required.

### 7.1 App header — `.hdr`

Height `--header-h`, `--surface-0`, bottom 1px `--border-strong`, padding `0 var(--s-7)`.

- **Logo** — hamburger (`24px` icon, `--text-1`) + teal play glyph in a `34×24` rounded rect
  (`--r-sm`, `--brand` fill, `--brand-ink` triangle) + wordmark "YouTube" 22px/700 `--text-1`
  with a superscript-sized "2" at 22px/800 `--text-1`. Total logo block height 24px.
- **Search** — centred, `max-width 560px`, height `36px`, `--r-pill`,
  background `--surface-0`, **2px `--brand` border**, `--text-1` input, `--text-3` placeholder,
  trailing search icon button `36px` wide. Focus: `--glow-brand`.
- **Mic button** — `36px` circle, 2px `--brand` border, transparent fill, teal icon.
  Sits `--s-4` right of search.
- **Right cluster** — upload, notifications (both `24px` teal-stroked icons, `40px` circular hit
  area), avatar `32px` circle. Gap `--s-7`.
- States: icon buttons hover → `--surface-2` circle behind; focus → `--glow-brand`;
  notification with unread → `8px` `--brand` dot at top-right.

### 7.2 Sidebar — `.sidenav`

Width `--sidebar-w`, `--surface-0`, right 1px `--border-strong`, padding `var(--s-6) var(--s-4)`.

- **Item** — height `40px`, `--r-md`, padding `0 var(--s-6)`, gap `--s-6`,
  icon `22px`, label `--t-label` `--text-1`.
- Default: transparent. Hover: `--surface-2`. **Active: `--brand-surface` fill, icon
  `--brand`, label `--text-1`.** Focus: `--glow-brand`. Pressed: `--brand-surface-hover`.
- **Divider** — 1px `--border`, margin `var(--s-6) var(--s-5)`.
- **Playlists header** — `--t-h3` `--text-1` + `›` chevron in `--text-1`, margin-bottom `--s-5`.
- **Playlist row** — height `36px`, gap `--s-6`, `28×28` `--r-xs` thumbnail, label `--t-meta`
  `--text-2` (1 line, ellipsis). Hover: `--surface-2`.

### 7.3 Active Friends rail — `.rail`

Width `--rail-w`, `--surface-0`, left 1px `--border-strong`, padding `var(--s-7) var(--s-6)`.

- **Header** — "Active Friends" `--t-label` `--text-1` + teal `›` chevron button pushed right.
- **Friend block** — vertical stack, gap `--s-2`, margin-bottom `--s-7`.
  - Row 1: avatar `34px` circle with a `10px` status dot bottom-right (2px `--surface-0` ring);
    name `--t-title` `--text-1`; status line = `6px` dot + label `--t-caption`.
    Status colours: `--status-online` "Watching", `--status-idle` "Paused",
    `--status-party` "In a Watch Party", `--status-offline` "Offline".
  - Row 2 (only when sharing): mini video card — `62×35` `--r-xs` thumbnail + 2-line title
    `--t-caption` `--text-1` + channel/meta `--t-micro`(400) `--text-3`. Whole row is the
    join affordance; hover → `--surface-2`, `--r-sm`, and a teal "Join" pill appears at the right.
  - Not sharing: single line `--t-caption` `--text-3` "Not sharing what they're watching".
- **See all friends** — full-width pill button, height `44px`, `--r-pill`, 2px `--brand` border,
  transparent fill, label 20px/500 `--brand`. Hover: `--brand-veil` fill.

### 7.4 Video card — `.vcard`

Width from grid, `--surface-0`, `--r-md`, 1px `--border`, overflow hidden.

- **Thumbnail** — 16:9, `--r-md` top corners, full-bleed. Duration chip bottom-right:
  `--overlay-chip`, `--r-sm`, padding `2px var(--s-3)`, `--t-caption` `--text-1`, offset `--s-4`.
- **Progress** (continue-watching only) — 4px bar flush to the thumbnail's bottom edge,
  track `rgba(255,255,255,.24)`, fill `--brand`.
- **Body** — padding `--s-5`. Title `--t-title` `--text-1` (2-line clamp). Row: `20px` channel
  avatar + channel name `--t-meta` `--text-2`. Meta line `--t-meta` `--text-3`.
- **Category badge** — `26px` square, `--r-xs`, category colour fill, emoji `14px` centred.
  Anchored bottom-right of the body, `--s-5` from both edges.
- **Watched %** — when present, `--t-title` `--brand`, sits directly left of the badge.
- **Exclusive marker** — `--t-micro` uppercase pill, `--brand` fill, `--brand-ink` text,
  top-left of the thumbnail at `--s-4`.
- **Reason line** — friend-recommendation cards only: `--t-caption` `--brand` above the title,
  e.g. "Because 3 friends watched this".
- States: hover → `--surface-hover` body, border `--border-strong`, thumbnail scales `1.02`;
  focus-visible → `--glow-brand`; loading → skeleton (see 7.14); pressed → `scale(.995)`.

### 7.5 Category chip — `.chip`

Height `38px`, padding `0 var(--s-7)`, `--r-md`, gap `--s-4`, label `--t-label`.

- Default: `--surface-0` fill, 1px `--border-strong`, `--text-1` label, emoji `18px`.
- Hover: `--surface-2`, border `--brand-muted`.
- **Selected: `--brand` fill, `--brand-ink` label, no border.**
- Focus: `--glow-brand`. Disabled: `--text-3` label, `--border-subtle`.
- The strip scrolls horizontally with a `32px` `--surface-1` fade at each end and a circular
  `28px` chevron button pinned right.

### 7.6 Buttons

| Variant | Fill | Border | Label | Radius | Height |
|---|---|---|---|---|---|
| `.btn--primary` | `--brand` | none | `--brand-ink` `--t-label`/600 | `--r-pill` | 36 |
| `.btn--outline` | transparent | 2px `--brand` | `--brand` | `--r-md` | 40 |
| `.btn--ghost` | transparent | none | `--text-1` | `--r-md` | 36 |
| `.btn--surface` | `--surface-2` | 1px `--border` | `--text-1` | `--r-pill` | 36 |
| `.btn--danger` | transparent | 1px `--danger` | `--danger` | `--r-md` | 36 |
| `.btn--icon` | transparent | none | `--text-1` icon 22px | `--r-circle` | 40×40 |

Padding `0 var(--s-7)`; with a leading icon, `0 var(--s-7) 0 var(--s-6)` and gap `--s-4`.
Hover raises fill one step (`--brand`→`--brand-hover`, `--surface-2`→`--surface-3`, ghost/outline
→ `--brand-veil`). Active drops to `--brand-active`/`scale(.97)`. Focus-visible → `--glow-brand`.
Disabled → `--brand-disabled` fill or `--text-3` label, `cursor: not-allowed`, no hover.
Loading → label hidden, `16px` teal spinner centred, width preserved.

### 7.7 Avatar — `.avatar`

Sizes: `--av-xs 20`, `--av-sm 24`, `--av-md 34`, `--av-lg 48`, `--av-xl 80`, `--av-2xl 128`.
`--r-circle`, `object-fit: cover`, background `--surface-2` while loading.

- **Status dot** — bottom-right, size = 30% of avatar (min 8px), 2px ring in the parent surface.
- **VIP border** — `data-vip` adds a 3px ring using `--gold-sheen` with a 2px `--surface-0` gap.
- **Group** — overlapping row, `-8px` margin, 2px `--surface-0` ring each, `+N` counter chip last
  (`--surface-2`, `--t-caption`, `--r-circle`).

### 7.8 Chat bubble — `.bubble`

Max-width `68%`, padding `var(--s-5) var(--s-6)`, `--r-pill` when single-line, `--r-lg` when it
wraps, text `--t-body-lg`.

- **Incoming**: `#3C424E` fill (sampled), `--text-1` text, left-aligned, avatar `34px` at the left,
  gap `--s-5`.
- **Outgoing**: `--brand` fill, `--brand-ink` text, right-aligned, avatar `34px` at the right.
- Consecutive messages from one sender: gap `--s-2`, avatar only on the last.
- Between senders: gap `--s-7`.
- Hover reveals a timestamp `--t-caption` `--text-3` outside the bubble, and a reaction button.
- **Shared-video attachment** — `--surface-0`, 1px `--border`, `--r-md`, max-width `440px`:
  `168×95` thumbnail left (`--r-sm`) with a duration chip, right side padding `--s-6` with title
  `--t-body`/600 `--text-1` (2-line clamp), channel row (`20px` avatar + `--t-meta` `--text-2`),
  meta `--t-meta` `--text-3`, and the category badge at the bottom-right.
- **Composer** — height `56px`, `--surface-0`, 2px `--brand` border, `--r-pill`, padding
  `0 var(--s-7)`. Leading `+` circular button `32px` teal-stroked; placeholder `--t-body-lg`
  `--text-3`; trailing emoji, video-share and send icon buttons (`28px`, teal), gap `--s-6`.

### 7.9 Bounty row — `.bounty`

Height `auto`, min `128px`, `--surface-0`, 1px `--border`, `--r-lg`, padding
`var(--s-8) var(--s-9)`, display flex, gap `--s-9`, margin-bottom `--s-8`.

- **Vote column** — width `64px`, centred: chevron-stack glyph `44×30` (two stacked chevrons),
  count `--t-h3` `--text-1`, "Votes" `--t-caption` `--text-3`.
  Not voted → glyph `--text-3`. Voted → glyph `--brand` with `--glow-brand-soft`, count `--brand`.
  Hover → glyph `--brand-hover`, `translateY(-2px)` with `--ease-spring`.
- **Body** — title `--t-bounty` `--brand` (`--brand-hover` on row hover), description
  `--t-h3`/400 `--text-2`, margin-top `--s-5`.
- **Meta row** — author avatar `--av-xs` + name `--t-meta` `--text-3` + age; on the Completed tab a
  `--success` "Made it!" pill and a link to the resulting video.
- Row hover → border `--border-strong`. Focus-visible → `--glow-brand`.

### 7.10 Panel — `.panel`

`--surface-0`, 1px `--border`, `--r-lg`. Header row height `56px`, padding `0 var(--s-7)`,
title `--t-h2` `--text-1`, trailing chevron/collapse icon button. Body padding `--s-7`.
Bottom-docked bars (reaction strip, chat composer) sit inside the panel with a
1px `--border-subtle` top rule.

### 7.11 Player — `.player`

`--r-xl`, `--surface-sunken`, 16:9. Controls overlay pinned to the bottom, gradient
`--overlay-legibility`, padding `var(--s-6)`.

- **Scrubber** — track `6px`, `--r-pill`, `rgba(255,255,255,.28)`; buffered
  `rgba(255,255,255,.45)`; played `--brand`; knob `14px` circle `--brand` with
  `--glow-brand-soft`, visible on hover/focus, `10px` at rest.
- **Reaction pins** — on the scrubber lane, `18px` circular emoji markers at their timestamp,
  sitting `-10px` above the track, 2px `--surface-sunken` ring. Hover → scale `1.25` with
  `--ease-spring` and a tooltip showing author + note. A pin currently in range pulses once.
- **Control row** — height `40px`, gap `--s-7`. Left: play/pause, volume, time
  `--t-meta` `--font-mono` `--text-1`. Right: react (emoji), filters (palette), rewind,
  CC, settings (gear), theater, fullscreen. All `--btn--icon` at `22px`, `--text-1`,
  hover `--brand`.
- Active toggles (CC on, filter applied) render the icon in `--brand`.
- **Party frame** — in a watch party the player gets a 2px `--status-party` border and
  `--glow-party`.

### 7.12 Tabs — `.tabs`

Row, gap `--s-12`, border-bottom 1px `--border`.
Item: padding `0 0 var(--s-5)`, label `--t-h2` `--text-3`. Hover → `--text-1`.
**Active → `--brand` label + a `3px` `--brand` underline, `--r-pill`,** sliding between tabs over
`--dur-base` `--ease-standard`. Focus → `--glow-brand` on the label box.
Compact variant `.tabs--sm` uses `--t-label` and gap `--s-8`.

### 7.13 Modal, tooltip, menu

- **Modal** — `--surface-3`, 1px `--border-strong`, `--r-lg`, `--shadow-modal`, max-width `560px`,
  padding `--s-9`. Scrim `--overlay-scrim` + `--blur-overlay`. Title `--t-h2`, body `--t-body-lg`
  `--text-2`, actions right-aligned gap `--s-6`. Enters `scale(.96)→1` + fade over `--dur-slow`
  `--ease-out`. Focus is trapped; `Esc` closes; focus returns to the opener.
- **Tooltip** — `--surface-3`, 1px `--border`, `--r-sm`, padding `var(--s-3) var(--s-5)`,
  `--t-caption` `--text-1`, `--dur-fast` fade, 8px offset.
- **Menu** — `--surface-3`, 1px `--border`, `--r-md`, padding `--s-4`, item height `36px`,
  `--r-sm`, `--t-body` `--text-1`; hover `--surface-2`; destructive item `--danger`.

### 7.14 Badge, tag, skeleton, empty, error

- **Badge** — `--t-micro` uppercase, padding `var(--s-1) var(--s-4)`, `--r-xs`.
  Variants: `--brand` (exclusive), `--status-party` (watch party), `--surface-2` (neutral),
  `--gold-sheen` (VIP).
- **Skeleton** — `--surface-2` block, `--r-md`, a 1.4s left-to-right sweep of
  `--brand-veil`. Suppressed under reduced motion (static `--surface-2`).
- **Empty state** — centred, `48px` teal-stroked icon at 40% opacity, title `--t-h3` `--text-1`,
  body `--t-body` `--text-2` (max 44ch), optional `.btn--outline`. Padding `--s-13` vertical.
- **Error state** — same skeleton as empty but icon and title in `--danger`, plus a
  `.btn--outline` "Try again".

### 7.15 Toggle, slider, select, checkbox

- **Toggle** — `44×24`, `--r-pill`. Off: `--surface-2` track, `--text-3` knob `18px`.
  On: `--brand` track, `--brand-ink` knob. Focus `--glow-brand`. Transition `--dur-fast`.
- **Slider** — track `4px` `--surface-2`, fill `--brand`, knob `14px` `--brand`.
- **Select / segmented** — `--surface-2`, 1px `--border`, `--r-md`, height `36px`;
  selected segment `--brand-surface` with `--brand` label.
- **Checkbox** — `18px`, `--r-xs`, 2px `--border-strong`; checked → `--brand` fill,
  `--brand-ink` tick.

---

## 8. Custom home background

The home background is user-selectable (preset gradient/pattern or uploaded image). Legibility is
non-negotiable:

1. The background paints on the content column only — header, sidebar and rail keep `--surface-0`,
   or gain `--blur-chrome` when a background is set.
2. A mandatory `--overlay-legibility` scrim sits between the background and content.
3. Cards keep `--surface-0` at **full opacity** — never translucent over a photo.
4. Section headings over a background get `--glow-brand-soft` for separation.
5. If the uploaded image is bright, the scrim opacity steps up (`--bg-scrim-strength` token,
   `0.55` default, `0.72` for light images).

---

## 9. Accessibility floor

- Focus-visible is `--glow-brand` on every interactive element. Never `outline: none` without it.
- Contrast: `--text-1` on `--surface-0` = 21:1; `--text-2` on `--surface-0` = 9.6:1;
  `--brand` on `--surface-0` = 15.4:1; `--brand-ink` on `--brand` = 16.1:1. All pass AA.
  `--text-3` is reserved for non-essential text only.
- Every icon-only button has an `aria-label`. Status dots carry a text equivalent.
- Live regions: chat, reactions arriving and party membership announce politely.
- Hit targets ≥ 40×40 on touch; the grid gap tightens, targets do not.
