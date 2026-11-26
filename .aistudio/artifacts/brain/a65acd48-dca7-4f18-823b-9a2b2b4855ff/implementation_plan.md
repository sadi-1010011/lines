# Lines — Cinematic Quote Feed for Anime & Animation Fans

Lines turns unforgettable dialogue from anime and animation into a tactile vertical feed where every quote is paired with original atmospheric illustration, character-matched editorial typography, optional ambient audio, verified episode sourcing, and one-tap export for Stories and Status.

## User Review & Critical Decisions

> [!IMPORTANT]
> The plan below locks in your Phase 1 preferences and establishes a clean architectural foundation before any code is written. Review the confirmed decisions and defaults, then approve to begin building.

- **Confirmed — Local Browser Storage**: All saves, custom collections, reactions, taste onboarding selections, streak history, weekly streak freeze status, theme choice, and error reports persist in `localStorage` for an instant zero-login first 30 seconds.
- **Confirmed — Cinema Dark Obsidian + Light Toggle**: Defaults to deep obsidian dark mode (`#070709`) with editorial typography and a full light theme toggle (`#F8F7F4` gallery paper) using Tailwind v4 class-based dark mode (`@custom-variant dark`) with paired surface tokens throughout.
- **Confirmed — Core Loop Scope**: Focused on the high-craft core loop—Onboarding, Vertical & Mood Feeds, Daily Drop + Streaks with Forgiveness, Collections, Verified Sourcing + 1-Tap Error Reporting, Community Reactions, and One-Tap Pre-Sized Card Sharing. (Creator studio, weekly recap, and quiz are intentionally deferred so the core feed feels studio-grade.)
- **Confirmed — Original Illustrations & Built-In Ambient Audio**: Pairs freshly generated original anime-inspired vertical illustrations with a built-in Web Audio API ambient soundtrack synthesizer (muted by default, smooth fade-in/out across 5 mood-matched loops) so every visual and audio cue works reliably with zero external broken links.
- **Recommended Default — Curated Launch Library**: Launch with 28 carefully verified quotes spanning beloved anime and animation franchises (*Jujutsu Kaisen, Avatar: The Last Airbender, Haikyuu!!, Attack on Titan, Cowboy Bebop, Violet Evergarden, Vinland Saga, Mob Psycho 100, Fullmetal Alchemist: Brotherhood, Demon Slayer, Arcane,* and *Spider-Man: Into the Spider-Verse*), each tagged with accurate show, season, episode, timestamp, mood, and character typography posture.

---

## 1. Overview & Core Concept

- **What It Does**: Lines delivers a vertical, snap-scrolling cinematic showcase of short, emotionally resonant quotes from anime and animation. Fans pick three favorite shows or moods during a rapid onboarding flow and land straight into a tailored feed where they can immerse themselves with gentle background motion and optional ambient loops, react (`😭`, `🔥`, `💀`), organize quotes into named collections (e.g., *"Gojo energy"*, *"Study motivation"*), claim the Daily Drop to sustain their streak (protected by one weekly streak freeze), report source inaccuracies in one tap, and export pre-sized quote cards for Instagram Stories, WhatsApp Status, TikTok, or square posts.
- **Target Audience / Persona**: Young anime and animation fans (16–25) who already screenshot lines for group chats, captions, and Stories—and want those moments to look as cinematic as they felt when they first heard them.
- **Key Value**: Replaces blurry screenshots and misattributed quote graphics with verified, gallery-grade quote cards that are effortless to save, revisit by mood, and share in one tap.

---

## 2. User Experience & Visual Design

### Key User Flows

1. **First 30 Seconds (Onboarding -> Personalized Feed)**:
   - On first visit, an atmospheric single-screen taste selector invites the user to pick **3 favorite shows or moods** (with a one-tap skip option if they want to dive straight in).
   - Confirming immediately closes onboarding and reveals a personalized vertical feed whose opening card directly matches their top pick, with slow background zoom and staggered word-by-word line reveal.
2. **Vertical Cinema Feed & Mood Switching**:
   - Users swipe, scroll, or use keyboard arrows (`↑` / `↓`) through full-height snap cards.
   - Selecting any mood filter (*For You*, *Motivated*, *Heartbroken*, *Petty*, *Cozy*, *Villain's Confidence*) instantly reshapes the feed without page reload.
   - Tapping the quiet audio toggle unmutes a mood-matched 15-second ambient loop that smoothly fades in and crossfades as moods change; audio remains muted by default until explicitly enabled.
3. **Daily Drop & Forgiving Streaks**:
   - A dedicated **Daily Drop** destination spotlights one curated line per calendar day with a character-voiced drop note (e.g., *"Before you scroll—keep this one close today."*).
   - Opening the Daily Drop automatically logs today's visit, increments the streak counter, and visually tracks the user's **1 Weekly Streak Freeze** (which automatically protects the streak if one day is missed during the week).
4. **Collections & Named Saves**:
   - Tapping **Save** on any card opens a tactile collection sheet where the user toggles membership across existing collections (*"Gojo energy"*, *"Study motivation"*, *"Quiet strength"*) or creates a new named collection inline.
   - In the **Collections** view, users browse their saved shelves in an editorial gallery grid, rename or delete collections, and click any saved card to reopen it directly in full cinema playback.
5. **One-Tap Export & Verified Source Reporting**:
   - Tapping **Share** opens the Export Sheet with live format previews for **Instagram Stories (9:16)**, **WhatsApp Status (9:16)**, **TikTok (9:16)**, and **Square Post (1:1)**. One tap renders a crisp PNG via HTML5 Canvas with a subtle corner `Lines` signature mark and triggers download/native share, or copies the clean attributed quote text.
   - Tapping the quiet verified source line opens a compact **Source Inspector & 1-Tap Report** sheet displaying show, season, episode, and exact timestamp, letting fans submit a correction flag (wrong episode, timestamp, speaker, or wording) with instant confirmation feedback.

### Visual Identity & Theme

- **Aesthetic Direction**: **Cinema Dark Obsidian meets Editorial Monograph**. The app chrome stays whisper-quiet and dark-gallery restrained so each original anime-inspired illustration and line of dialogue commands total visual authority, transitioning seamlessly into warm gallery paper when Light Mode is toggled.
- **Color Palette & 60-30-10 Mood Tokens**:
  - *Dark Mode (Default — 60% Canvas / 30% Surfaces / 10% Accent)*:
    - `--background`: `#070709` (deep obsidian cinema canvas)
    - `--surface`: `#111116` (elevated side rails, drawers, and modals; hairline border `#23232C`)
    - `--foreground`: `#F5F4F0` (high-contrast warm ivory ink with subtle optical tracking compensation)
    - `--muted`: `#9A9AA6` (quiet unboxed metadata, episode codes, secondary labels)
    - `--primary` / `--accent`: `#E11D48` (cinnabar crimson focal accent strictly reserved for primary CTAs, active mood indicator, and daily drop highlight)
  - *Light Mode (Editorial Gallery Toggle)*:
    - `--background`: `#F8F7F4` (warm archival paper canvas)
    - `--surface`: `#FFFFFF` (crisp gallery frames with hairline `#E5E3DC` border)
    - `--foreground`: `#121216` (deep ink black)
    - `--muted`: `#646470` (editorial graphite metadata)
    - `--primary` / `--accent`: `#BE123C` (high-contrast cinnabar meeting WCAG AA 4.5:1 on white)
  - *Adaptive Card Legibility*: Every quote card positions text in a curated focal zone paired with a measured directional gradient scrim (`from-black/75 via-black/30 to-transparent` or soft inverse scrim on bright skies) so quote text achieves ≥ 4.5:1 contrast without heavy dark slabs obscuring the artwork.
- **Typography & Hierarchy (Strict 2+1 Font Rule)**:
  - **Expressive Editorial Serif**: `Fraunces` — used for poetic, melancholic, cozy, and reflective character lines, as well as the `Lines` brand wordmark.
  - **Geometric Display & UI Sans**: `Plus Jakarta Sans` — used for bold, defiant, shonen, and villain-confidence character quotes (varied through weight, scale, and italic posture to give each character a distinct voice while keeping one cohesive brand system), plus all navigation and UI copy.
  - **Monospace Metadata Outlier**: `JetBrains Mono` (`tabular-nums`) — reserved strictly for episode codes (`S01 · E04`), timestamps (`14:22`), streak counts, and export pixel dimensions.
  - **Zero-Pill Metadata Discipline**: Show names, seasons, episodes, timestamps, and verification notes render as clean unboxed inline typography separated by `·`—never boxed candy pills or badge sandwiches. Interactive mood filters and format selectors are styled as crisp segmented `<button>` controls.
- **Responsive Spatial Architecture (Desktop 1440px + Mobile Touch)**:
  - **Top Bar Contract (3 Zones)**: Single-line `Lines` wordmark on the left, 3 concise navigation links (*Feed*, *Daily Drop*, *Collections*) in the center, and a single primary action (*Daily Drop* or *Taste*) cleanly balanced—with secondary utility controls (Theme toggle, Reduce Motion toggle, Audio toggle) placed inside the workspace rail/settings popover rather than crowding the header.
  - **Desktop Studio Layout (`lg:` 1440px baseline)**: Full-width 3-column cinema workspace—never a tiny floating mobile strip:
    - *Left Rail (260px)*: Mood feed selector, Daily Streak & Weekly Freeze status card, and audio atmosphere + motion/theme preferences.
    - *Center Stage (Flexible Focal Anchor)*: Tall cinematic vertical snap-scroll frame (`aspect-[9/16]` capped cleanly to viewport height with generous breathing room), keyboard nav hints, and right-edge tactile reaction/save/share action column.
    - *Right Context Panel (300px)*: Active line's verified source metadata (`Show · Season · Episode · Timestamp`), 1-tap Report Error button, quick collection membership toggles, and an "Up Next" filmstrip preview allowing instant jump-to-card.
  - **Mobile Viewport (<1024px)**: Full-bleed edge-to-edge vertical snap feed with compact top mood selector and a fixed bottom tab bar (*Feed*, *Daily Drop*, *Collections*, *Prefs*) staying strictly under the 15% mobile sticky viewport cap with ≥ 44×44px touch targets.

### Interactive Feedback & Motion

- **Gentle Motion**: Active cards apply a slow, subtle Ken Burns zoom (`scale(1) -> scale(1.06)` over 18s via GPU-composited `transform`) and a crisp word-by-word opacity/translate reveal (`≤ 35ms` stagger per word).
- **Reduce Motion Support**: Respects OS `prefers-reduced-motion` automatically and provides an explicit in-app **Reduce Motion** toggle that freezes background zoom and renders quote text instantaneously.
- **Micro-Interactions & States**: All button presses, mood switches, and reaction toggles settle within 150–200ms; saving, copying, exporting PNGs, or submitting an error report triggers subtle non-intrusive toast confirmations; empty collections display guided editorial empty states with a one-click jump back to the feed.

---

## 3. Key Product Decisions & Trade-Offs

- **Decision 1: Client-Side Canvas Card Exporter vs. Server-Side Image Rendering**
  - *Chosen Approach*: Render shareable PNG images on demand directly in the browser using an offscreen HTML5 `<canvas>` compositor (loading the exact card illustration, applying the adaptive gradient scrim, wrapping character-matched typography, printing the verified source line, and placing the subtle corner `Lines` mark) sized accurately for Instagram Stories (`1080×1920`), WhatsApp Status (`1080×1920`), TikTok (`1080×1920`), and Square (`1080×1080`).
  - *Why*: Instant export with zero backend latency, works completely offline with local storage, and lets users preview the exact cropped composition before tapping Download or Share.
  - *Alternatives Considered*: Server-side headless image generation—unnecessary complexity for a zero-login local-first build.

- **Decision 2: Synthesized Web Audio Ambient Engine vs. External Audio URLs**
  - *Chosen Approach*: Build a clean Web Audio API polyphonic ambient loop synthesizer providing 5 distinct musical atmospheres (*Rain & Rhodes*, *Midnight Piano*, *Cinematic Swell*, *Villain Sub Pulse*, *Cozy Lo-Fi Chords*) with gentle low-pass filtering, warm vinyl/rain texture, and smooth 800ms gain fade-in/fade-out ramps.
  - *Why*: Eliminates copyright takedown risk and broken external audio links while delivering the exact "muted by default, gentle fade in/out loops" experience described in the product plan.
  - *Alternatives Considered*: Linking third-party royalty-free MP3 URLs—prone to CORS blocks, broken links, or licensing ambiguity.

- **Decision 3: Curated Original Illustration Set Paired Across 28 Verified Quotes**
  - *Chosen Approach*: Generate 6 cohesive, gallery-grade original vertical (`9:16`) anime-inspired atmospheric illustrations via `generate_image` (covering rainy Tokyo twilight, sunlit rooftop clouds, crimson eclipse dusk, warm lamp-lit study desk, misty torii nightfall, and golden coastal horizon), each paired with tailored focal lighting and typography treatments across the 28 curated quotes, backed by CSS atmospheric gradient fallbacks.
  - *Why*: Ensures 100% copyright-safe original visuals (directly honoring the plan's Licensing & Trust section) with zero broken images and fast local loading.
  - *Alternatives Considered*: External image URLs or copyrighted anime screenshots—explicitly disallowed for copyright safety and reliability.

- **Decision 4: Deterministic Daily Drop + Streak Freeze Algorithm in `localStorage`**
  - *Chosen Approach*: Compute the Daily Drop deterministically from the local calendar date (`YYYY-MM-DD`) so everyone gets a consistent "today's line" that rotates daily without duplicating recent drops. Store visit dates and the ISO week of the last used Streak Freeze in `localStorage`: if the user misses exactly 1 day and hasn't used this week's freeze, the freeze automatically bridges the gap and notifies them gently.
  - *Why*: Delivers genuine habit retention and forgiveness logic with zero backend infrastructure.

---

## 4. Technical Architecture & Data Strategy *(Technical Reference)*

### Architecture & Component Diagram

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│                        Browser State & Persistence                           │
│  ┌────────────────────┐  ┌────────────────────┐  ┌────────────────────────┐  │
│  │  Curated Catalog   │  │ LocalStorage Store │  │ Web Audio Synth Engine │  │
│  │  (28 Verified      │  │ (Onboarding, Saves,│  │ (5 Mood Ambient Loops, │  │
│  │   Quotes + 6 Art   │  │  Collections, Theme│  │  Muted Default, Smooth │  │
│  │   Assets + Moods)  │  │  Streak + Freeze,  │  │  Fade In / Crossfade)  │  │
│  └─────────┬──────────┘  │  Reactions, Flags) │  └───────────┬────────────┘  │
└────────────┼─────────────┴─────────┬──────────┴──────────────┼───────────────┘
             │                       │                         │
             ▼                       ▼                         ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│                              App Shell & Router                              │
│  ┌────────────────────────────────────────────────────────────────────────┐  │
│  │ Top Bar (3-Zone: Brand Wordmark · Feed / Daily Drop / Collections · CTA│  │
│  └────────────────────────────────────────────────────────────────────────┘  │
│  ┌──────────────────┐  ┌───────────────────────────┐  ┌───────────────────┐  │
│  │ Left Studio Rail │  │    Active View Stage      │  │ Right Context Rail│  │
│  │ • Mood Filters   │  │                           │  │ • Verified Source │  │
│  │ • Streak & Freeze│  │ [Feed] Vertical Snap Deck │  │ • 1-Tap Report    │  │
│  │ • Audio Control  │  │   └─ QuoteCard (Motion +  │  │ • Quick Collect   │  │
│  │ • Theme & Motion │  │      Adaptive Typography) │  │ • Up Next Queue   │  │
│  │   Preferences    │  │ [Daily Drop] Featured Day │  │                   │  │
│  └──────────────────┘  │ [Collections] Shelf Grid  │  └───────────────────┘  │
│                        └─────────────┬─────────────┘                         │
│                                      │                                       │
│  ┌───────────────────────────────────┴────────────────────────────────────┐  │
│  │ Overlays & Modals (Zero-Latency Client Handlers)                       │  │
│  │ • Taste Onboarding Modal (First-Visit 3 Picks)                         │  │
│  │ • Collection Picker Sheet (Toggle / Create Named Collection)           │  │
│  │ • Share & Export Sheet (Canvas PNG Renderer: IG / WhatsApp / TikTok)   │  │
│  │ • Source Report Drawer (1-Tap Inaccuracy Flag + Confirmation)          │  │
│  └────────────────────────────────────────────────────────────────────────┘  │
│  ┌────────────────────────────────────────────────────────────────────────┐  │
│  │ Mobile Bottom Tab Bar (<1024px, <=15% Sticky Cap, >=44px Touch Targets)│  │
│  └────────────────────────────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────────────────────────┘
```

### Data Model & State

- **QuoteCard (Static Curated Record)**: `id`, `text` (concise, punchy), `character`, `show`, `season`, `episode`, `timestamp`, `verified` (boolean), `moods` (array of mood keys), `artworkId` (links to generated original illustration + CSS gradient fallback), `typographyStyle` (`editorial-serif` | `bold-sans` | `italic-whisper` | `sharp-villain`), `textPosition` (`center` | `lower` | `upper`), `audioMood` (ambient loop profile), `baseReactions` (`{ cry, fire, skull }`).
- **Collection (Persisted)**: `id`, `name` (e.g., *"Gojo energy"*, *"Study motivation"*), `description`, `quoteIds` (ordered array), `createdAt`.
- **StreakState (Persisted)**: `currentStreak`, `longestStreak`, `lastVisitDate` (`YYYY-MM-DD`), `dailyDropClaimedDate`, `freezeUsedWeek` (ISO week string, enabling 1 freeze per week), `freezeSavedToday` (boolean notice flag).
- **UserState (Persisted in `localStorage`)**: `hasCompletedOnboarding`, `favoriteShows`, `favoriteMoods`, `collections`, `userReactions` (map of `quoteId -> reaction keys`), `reportedIssues` (array of `{ quoteId, reason, note, timestamp }`), `theme` (`dark` | `light`), `reduceMotion` (boolean).

### Interactive Component & State Mapping

- **Taste Onboarding**: Tracks multi-select up to 3 favorite shows/moods; submitting sets `hasCompletedOnboarding = true`, re-ranks the initial `For You` feed so matching quotes appear first, and focuses card #1.
- **Vertical Snap Deck (`QuoteCard`)**: Uses `IntersectionObserver` to track the centered active card index, triggering that card's word-by-word reveal, Ken Burns zoom, right-rail context update, and smooth ambient audio loop transition (when unmuted). Supports swipe/scroll snap plus `ArrowUp`/`ArrowDown` keyboard shortcuts.
- **Mood Filter Rail / Mobile Strip**: Clicking a mood updates `activeMood`, filters the deck, resets scroll position smoothly to index 0, and displays an instant count of matching lines.
- **Reaction Bar (`😭`, `🔥`, `💀`)**: Optimistically toggles the user's reaction in `userReactions`, updates displayed tabular counts immediately, and triggers a tactile spring scale bounce (`≤ 180ms`).
- **Collection Picker Sheet**: Opens for the active quote; tapping any collection immediately adds/removes `quoteId` and updates the heart/bookmark state; the inline "New collection" form validates non-empty titles, creates the shelf, and auto-adds the quote.
- **Collections View**: Displays user collections with cover artwork from the first saved quote, item counts, rename/delete actions (with inline confirmation, never `window.alert`), and click-to-open playback in a focused cinema modal or feed jump.
- **Daily Drop View**: Resolves today's deterministic quote, presents a character-toned drop header, marks `dailyDropClaimedDate = today`, updates streak/freeze state automatically, and provides direct Save, React, and Share actions.
- **Share & Export Sheet**: Allows choosing between **Instagram Stories (1080×1920)**, **WhatsApp Status (1080×1920)**, **TikTok (1080×1920)**, and **Square Post (1080×1080)**, renders an exact live preview, draws the crisp full-resolution PNG via Canvas with subtle corner `Lines` branding, triggers browser file download (or `navigator.share` where supported), and includes a one-tap "Copy quote & source" button.
- **Source Report Drawer**: Lets users select an inaccuracy category (*Wrong episode or timestamp*, *Misattributed character*, *Typo or wording*, *Missing context*), add an optional note, save the flag locally, and mark the card as "Report submitted" with a toast.
- **Audio & Theme Controls**: Theme toggle flips `.dark` on `document.documentElement` and persists to `localStorage`; Audio toggle initializes/resumes `AudioContext` on user gesture (satisfying browser autoplay policies), fades the matching ambient loop in/out smoothly, and allows manual atmosphere switching.
