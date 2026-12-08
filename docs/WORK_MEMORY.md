# Work Memory — Public Website

Updated: 2026-11-24

## Current scope

Match the public marketing site to the final visual reference at
`docs/design/final/Juris_USA_Website_Final_Design.html`, including Theme 11
colors, text contrast, hero copy, and selected animation scenes. This work does
not include login, dashboard, admin, email, or payment features.

## Current branch and PR

- Branch: `fix/web-marketing-final-design`
- Existing PR: [#5](https://github.com/amitjurislpo/juris-consultants-usa/pull/5)
- Color follow-up committed and pushed as `97a8238`; PR #5 summary is updated.
- Hero, folder, and departures-board follow-up committed and pushed as `9b8c931`.
- Handoff note committed and pushed as `6a64fb6`.
- Preserve unrelated existing worktree items; do not stage them.

## Reference findings

- Main palette tokens already match: page `#05070D`, surfaces `#0A0E1A` and
  `#0D1324`, blue `#3B82F6`, cyan/Theme 11 amber `#22D3EE`, heading `#F1F5F9`,
  body `#CBD5E1`, and muted text `#94A3B8`.
- The final reference renders the hero heading white and lead copy `#CBD5E1`.
- The story milestone accent resolves `--amber` to cyan (`#22D3EE`); the globe
  route markers must use that token color rather than hard-coded gold.
- The departures board surface is `#0B0F17` with a `#1F2937` border. Gold is
  intentionally retained for the board's flight/status details.
- Remaining gold warning/illustrative treatments should only be changed when
  the reference confirms they are not intentional status colors.
- The documents animation selection is d6: five document cards descend behind
  the cyan folder front according to scroll progress; the count advances from
  0 to 5.

## Implemented and checked

- Matched the global dark glows/grid, hero background, title/body colors, and
  primary CTA to the final HTML's computed styles.
- Matched the story background/route/milestones, take-off scene, departures
  board, and documents-scene background; globe routes now use Theme 11 cyan.
- Preserved intentional gold flight-board header/status colors.
- Updated the hero headline to "Go global from anywhere. Launch in the US.",
  applied the reference blue-to-cyan gradient and CTA labels, and reduced the
  menu-to-hero gap to 20px on desktop and mobile. Removed the top preview notice.
- Rebuilt the documents scene as the selected d6 folder animation, including
  five sequential cards, the 0–5 counter, mobile scaling, and a static final
  arrangement for reduced-motion users. Offset its sticky stage below the
  persistent header.
- Removed the "Formation fees to be confirmed" title from the sticky launch
  button while retaining its small illustrative-fee note.
- Completed the departures board with a live IST clock, five desktop columns,
  six illustrative rows, status colors, and an explanatory footer. The company
  column is hidden on mobile as in the reference.
- Added no service integrations, environment requirements, or database access.
- Browser-checked the hero spacing and documents scene on mobile, the folder
  count at each scroll milestone, and the five-column board on desktop. On
  mobile, verified all six rows fit without horizontal overflow.
- Web lint, typecheck, Prettier, and `git diff --check` pass. The web package
  has no test files. Localhost remains responsive. Build was not rerun to avoid
  disrupting the active Next dev server; the existing PR's build passed before
  this visual follow-up.

## Current uncommitted continuation

- Removed the top "Preview site · Copy and prices are illustrative placeholders"
  banner and its CSS.
- Reduced the desktop hero top spacing to 20px, matching the existing mobile
  spacing; aligned the copy to the top of its grid cell.
- Removed the bold "Formation fees to be confirmed" text from the sticky launch
  CTA. The small illustrative-fee note and Start now button remain.
- Browser verified desktop and mobile header-to-badge gaps of 20px, no preview
  banner, and no sticky-CTA title.
- Lint, typecheck, Prettier, and `git diff --check` pass; the web package has no
  test files. Build was not rerun because localhost was active during validation.
- These changes are **uncommitted and unpushed** on
  `fix/web-marketing-final-design`. Continue from the existing worktree in
  Claude Code; preserve the unrelated untracked files. Do not stage or commit
  anything unless Amit asks.
- The detached `pnpm --filter @juris/web dev` process on port 3000 has since
  exited. Restart it from the repo when continuing if localhost is needed.

## Pending

- Amit still needs to review the final visuals and content; open business and
  launch items remain tracked in `docs/PENDING.md`.

## Later discussion

- Confirm final prices, service copy, legal-page text, analytics/tracking, and
  custom domains when ready; none should be invented for this visual pass.
- Keep any unconfirmed prices clearly marked as placeholders.

## 2026-11-24 — Exact port of the final design (supersedes the notes above)

Amit asked for a 100% match with `docs/design/final/Juris_USA_Final_Design_All_Screens.pdf`
(colors, fonts, copy, animations, all screens). The earlier hand-built marketing components were
replaced by a faithful port of `Juris_USA_Website_Final_Design.html`:

- `apps/web/public/final.css` — the HTML's CSS verbatim + Theme 11 variables. Served as a static
  file on purpose: Next's CSS pipeline (lightningcss) silently dropped `backdrop-filter`.
- `apps/web/public/final-runtime.js` — the HTML's own JS (globe, story, take-off, departures
  board, documents folder, quiz, calculator, order flow...) minus demo/gallery code; loaded with
  `next/script`. Real URLs replace `#/` hashes (click + hashchange translator at the end of file).
- `apps/web/components/marketing/final/generated.ts` — server-rendered markup of every page,
  generated from the HTML's `PAGES.*` templates. `Shell.tsx` = announce bar, header, footer,
  WhatsApp button, sticky CTA. Routes: `/`, `/services`, `/services/[slug]`, `/pricing`,
  `/how-it-works`, `/blog`, `/blog/[slug]`, `/about`, `/contact`, `/start`, `/track-order`.
- Regenerate with `tools/port-final-design/` (`dump.mjs` then `gen.mjs`; `cmp.mjs` pixel-compares
  app vs. HTML; `func.mjs` smoke-tests interactions). FAQ/legal/coming-soon are not in the PDF;
  they use `subpages.css` with the same tokens.
- Verified at 1280px and 390px: page heights equal the HTML's, pixel diff ≈0% on every page except
  the live-animated globe; quiz, tabs, filters, calculator, start flow, contact validation, mega
  and mobile menus work. Lint/typecheck pass.

**Conflicts with CLAUDE.md, accepted because Amit asked for an exact match (confirm later):**
prices/states/copy are hard-coded in the generated markup (rule: from DB); `[bracket]` placeholders
and "from India" wording are kept as in the design. `final-runtime.js` still contains unused
gallery/hero-variant code (could be pruned). Page links are plain `<a>` (full page loads).
Nothing committed.

## 2026-12-09 — Home: "Already have a US company?" banner, design #10 (live updates feed)

Source of truth: `docs/design/final/Existing_Company_CTA_Design10_FINAL.html`. Branch `feat/existing-company-design10` (created from `feat/home-br-v1`, which carries uncommitted work).

- New files in `apps/web/components/marketing/existing-company/`:
  - `markup.ts`: `EC_MARKER = "<!--existing-company-->"`, `UPDATES` (the 4 toast texts) and `existingCompanyMarkup()`. It server-renders the first 3 toasts at their stacked positions.
  - `ExistingCompanyEnhancer.tsx`: adds a toast every 2.2 s. Toasts are built with `createElement` and `textContent`. At most 4 stay in the DOM; the oldest is removed 700 ms after it fades. The interval runs only while the banner is at least 30% visible. Nothing runs under reduced motion. Cleanup on unmount.
  - `existing-company.css`: the reference CSS with the `ec-` prefix, scoped under `.ec-bn`.
- **The toast texts are illustrations, not real client data.** They are kept in `UPDATES`.
- `generated.ts` (home): the old `.onboard` card is replaced by the marker inside `<section class="sec" id="onboard"><div class="container">`. The `#onboard` id, its `order:7` and the `/start` link stay. The button had no `data-*` attributes or click handler. `Shell.tsx` wires the marker and the enhancer. The old `.onboard*` rules are removed from `final.css`.
- The "Ready to launch your US company?" banner (`#final`) was removed earlier the same day (Amit).
- Differences from the reference:
  - **Compact (Amit, 2026-12-09: "height bahut badi hai", then "abhi bhi bada lag raha hai")**:
    - banner padding 28px 44px, icon 84px
    - heading 38px (32px at 1100px and below), body text 17px, chips 15px
    - feed 190px tall, toast step 64px (78px when the feed is under 400px wide)
    - toasts: padding 10px 14px, 34px icon box, 15px / 13px text
    - button: padding 14px 28px, 17px text
    - resulting height: 316px at desktop (440px with the reference sizes)
  - **The button is centred under the toast stack** (Amit). On tablet the toast column is 420px wide and left-aligned; on mobile the button is full width.
  - The site container is 1152px wide; the reference page is about 1440px.
  - The heading is an `h2` (the reference uses `h3`), to keep the page outline.
  - Below 380px the toast text is cut with an ellipsis. Otherwise the toasts wrap and overlap at 320px, as they also do in the reference.
- Screenshots: `docs/design/screenshots/existing-company/home_{1920x1000,1600x900,1100x900,390x844}.png`. They were taken with the sticky header and the sticky CTA bar hidden.

## 2026-12-08 — Journey: growing 3D building replaces the LLC container

Reference: design #1 "3D Glass Office Tower" in `docs/design/final/Journey_Traveller_3D_10_Options.html`. Branch `feat/journey-building` (made from `feat/stats-flip`). Committed locally, **not pushed**.

- Only the traveller changed. The route, stars, trail, cards, mobile list, day counter, progress bar, skyline, "Your US company is ready" and the pin/scroll logic are as before.
- `journey/markup.ts`: `#jyCont > #jyBody > #jyBld` holds an isometric building with `FLOORS = STEPS.length + 1` floors (`.jy-fl[data-f]`, windows `.jy-bw` / `.jy-bwr`). New defs `jyTTop`, `jyTL`, `jyTR`, `jyBlur`.
- `JourneyEnhancer.tsx`: shows 1 base floor + 1 per reached step (floor DOM updated only when the count changes); lower floors get warm windows, the top floor stays cyan. The body no longer rotates with the route: `translate(0,-24) scale(1 - arr*0.5)`. On arrival it fades and shrinks into the skyline exactly like the container did. Scrolling back removes floors.
- `journey.css`: floors drop in (opacity + translateY with a small bounce); no transition under reduced motion.
- Screenshots: `docs/design/screenshots/journey-building/` (p10, p50, p80, p100 at 1920, 1440, 390).

## 2026-12-08 — Home stats: border trace + 3D flip

Source of truth: `docs/design/final/Stats_Section_FINAL_BorderTrace_Flip.html`. Branch `feat/stats-flip` (stacked on `feat/hero-gemini-photo`). Committed and pushed 2026-12-08; its PR targets `feat/hero-gemini-photo`, so merge the hero PR first.

- New files in `apps/web/components/marketing/stats/`:
  - `markup.ts`: `STATS_MARKER = "<!--stats-flip-->"`, the `STATS` array (numbers, labels, back-face text, icons) and `statsMarkup()`. The server HTML carries the final numbers (SEO, no JS, reduced motion).
  - `StatsFlipEnhancer.tsx`: arms the cards (adds `armed`, so without JS they stay visible), then on first view (IntersectionObserver 0.35) adds `go` and counts each number up after its flip (900 + i×150 ms, 1600 ms, ease-out cubic), with a one-time cyan glow. Plays once; cleans up observer, rAFs and timeouts.
  - `stats.css`: all rules under `.js-stats` with `js-` classes, so `/final.css` `.stat` theme rules don't touch them.
- `generated.ts` (home only): the `grid g4` of four `.stat` cards in `#trust` is replaced by `<!--stats-flip-->`. `.guarantee` unchanged. `Shell.tsx` wires the marker and the enhancer.
- **TODO(content):** the stat numbers live in `stats/markup.ts` and still need approval from Vansh/Ritu (the Google rating must match the real profile).
- Differences from the reference:
  - The back faces use line SVG icons, not emoji (Amit said emoji chip icons look machine-made).
  - Cards are 224px tall at 4 columns (200px in the reference), because two labels wrap to 3 lines and the reference clips them.
  - The hidden start state only applies after the script runs (`armed` class), so the numbers are visible without JS.
- Screenshots: `docs/design/screenshots/stats-flip/` (mid-flip, after-count, hover-back).

## 2026-12-08 — Home hero: Gemini night photo (v6) replaces the copyrighted photo

Source of truth: `docs/design/final/Hero_Gemini_Photo_v6_Night.html`. Branch `feat/hero-gemini-photo` (from `feat/pricing-onboarding-checkout`, now in dev). Committed and pushed 2026-12-08; PR into `dev`.

- The photo is now **AI-generated (Google Gemini, text prompt only)**: `apps/web/public/hero/brooklyn-night-gemini-v6.jpg` (1199 x 736, 224 KB, extracted from the reference base64).
- The old NYC Tourism photo `brooklyn-night.jpg` is **deleted** (copyrighted, must not ship). The only remaining mentions are historical notes in docs.
- All overlay data lives in `apps/web/components/marketing/hero/photo-data.ts` (twinkles, glints, deck paths, beacon, water polygons, framing, Gemini-mark clip). `photo-markup.ts` only renders it.
- New in the markup: `hpVbClip` (hides the Gemini mark at bottom-right), four edge fades inside `.kb`, stronger ripple (scale 11, dx 220, dy 9), 40 light glints on the river. The beacon is drawn after the edge fades, as in the reference.
- `HeroPhoto.tsx` switches the SVG viewBox: desktop `0 -110 1060 960` (xMaxYMid meet), below 1000px `60 50 992 680` (slice). rAF-throttled resize listener, cleaned up on unmount.
- CSS: photo 66% wide (74% at <=1700px), left mask 0/9%/20%, Ken Burns origin 62% 50%, mobile strip 240px.
- Kept from Amit's earlier decisions (different from the v6 brief): **no mouse parallax**, **no credit line** under the photo.
- **TODO:** before launch, regenerate the photo in 4K from a paid Gemini account. Same composition: replace only the jpg. New composition: regenerate `photo-data.ts`.
- Screenshots: `docs/design/screenshots/hero-gemini-v6/home-{1920x1000,1440x900,390x844}.png`.

## 2026-12-08 — Home hero: real New York photo (replaces the SVG bridge)

Source of truth: `docs/design/final/Hero_Real_Photo_Brooklyn_Night.html` (Amit's latest version).

- New files in `apps/web/components/marketing/hero/`:
  - `photo-markup.ts`: server markup (`<!--hero-photo-->` marker), 90 twinkles copied verbatim, deck paths, water ripple filter and mask, beacon. All SVG ids are prefixed `hp`.
  - `HeroPhoto.tsx`: client script for the cars and the one-at-a-time chips (mouse parallax removed on Amit's request). It runs one rAF loop with a seeded RNG, pauses off-screen (it also pauses SMIL and CSS animations), and is static under reduced motion.
  - `hero-photo.css`: the reference CSS, scoped to `.hero-photo`.
- `business-types.ts` gains `HERO_PHOTO_CHIPS` (E-commerce, SaaS / Tech, Consulting, Agency, Import / Export).
- The photo was extracted from the reference's base64 to `apps/web/public/hero/brooklyn-night.jpg` (187 KB).
  - No webp: the repo has no image tool (sharp) for it.
  - The home page preloads the photo via `react-dom` `preload`.
- `generated.ts`: the home hero section is restructured to the reference layout. Copy and CTA hrefs are unchanged.
- `Shell.tsx` handles `HERO_PHOTO_MARKER`. **`HeroBridge` files are kept (unused) for rollback**: put `<!--hero-bridge-->` back in the home markup.
- **TODO(licence):** the photo is a placeholder for approval. It must be licensed for commercial use before launch. If the photo changes, the twinkle, deck, beacon and water coordinates must be re-measured.
- Known difference from the reference: the site renders `#app` at `zoom: .9`, so the headline is slightly smaller and wraps after "Launch in".
- Screenshots: `docs/design/screenshots/hero-photo/home-{1440x900,1280x800,390x844}.png`.
- Not committed: `generated.ts` and `Shell.tsx` also carry uncommitted pricing work on `feat/pricing-onboarding-checkout`.
