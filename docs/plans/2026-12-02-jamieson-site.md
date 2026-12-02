# Jamieson Street Website Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A one-page, noindex sales site for the 7 homes at 65–67 Jamieson St, Bulimba, where a buyer picks a home on a lit-window diagram and registers interest via Formspree.

**Architecture:** Plain static site (HTML + one CSS + one JS module + a JSON-free data module), built from `build-base/seven-lights-base.html` but rewritten to DA facts. Home data lives in one JS module that both the diagram, list, sheet and form dropdown read. Playwright smoke tests run against the local file and a mocked Formspree endpoint.

**Tech Stack:** HTML/CSS/vanilla JS (ES modules), Google Fonts (Newsreader, Hanken Grotesk), Playwright (preinstalled), Python Pillow + poppler for images, Vercel static deploy.

**Spec:** /mnt/project-files/bulimba-site/design-plan.md (APPROVED). Facts: /mnt/project-files/bulimba-site/da-facts.md.

Working repo: `/home/user/jamieson-site` (git). Final copy mirrored to `/mnt/project-files/bulimba-site/site/` after each task.

## Global Constraints
- 7 homes exactly: G01, 101, 102, 103, 201, 202, 203 with values from the DA schedule (da-facts.md table). 102 = 158 m² internal, 20 m² balcony.
- Internal size range text: "139–231 m²".
- House wording: "identified as potentially pre-1911"; relocated from 24 Hampton Street, East Brisbane.
- Distances: CBD ~4 km; Oxford Street District Centre ~360 m; Bulimba Riverside Park ~465 m; Bulimba ferry ~860 m. Nothing else.
- Never: prices, statuses, finishes schemes, completion dates, river views, "secure parking", "pre-1911" unqualified, "century-old", "luxury"/"oasis"/"nestled", Breathe/Alderley, "Nine".
- Seller: Harbour Street Development Pty Ltd (ACN 140 144 869), as trustee. Builder: GAC / Geocal Constructions. Architect: Loucas Zahos Architects. Landscape: LAUDink.
- Every render captioned "Artist's impression".
- Palette tokens: --green #263121, --green-2 #34402c, --sand #e6d3c2, --sand-2 #dcc6b2, --terracotta #ce825c, --glow #e0a382, --concrete #e3e5e4, --text #2a241e, --muted #6e5f50, --on-dark #f3ede4, --on-dark-muted #b9b6a3. Fonts Newsreader + Hanken Grotesk.
- `<meta name="robots" content="noindex,nofollow">` and robots.txt `Disallow: /`.
- Working title "Jamieson Street".

## Review Focus
1. Phone at 390 px: no horizontal scroll, sticky bar never covers the form submit button.
2. Formspree unreachable or returns 4xx: user sees an error with their input kept, not a silent success.
3. Keyboard-only buyer: each window is focusable, Enter opens the sheet, Esc closes it and returns focus.
4. Filter that matches nothing is impossible (only 3/4 bed, levels) but "4 bed + Level 2" must show "Showing 0 of 7" and an "All homes" reset.
5. Form ID not yet configured: form shows "Test mode: not sent" rather than posting to a dead URL.

---

### Task 1: Assets

**Files:**
- Create: `tools/make_assets.py`, `assets/render-*.jpg|webp`, `assets/plan-<id>.webp`
- Test: `tests/assets.test.mjs`

**Interfaces:** Produces image paths `assets/render-hero.{jpg,webp}` (from da-renders p41), `render-street` (p40), `render-garden` (p42), `render-entry` (p43), `render-massing` (p24), at widths 800 and 1600; `assets/plan-G01.webp` … `plan-203.webp` (right-hand plan area of kit floor-plan pages 1–7, in order G01,101,102,103,201,202,203).

- [ ] Step 1: Test asserts every file above exists, each is < 400 KB, renders are ≥ 1600 px wide at the large size.
- [ ] Step 2: Run `node tests/assets.test.mjs` → FAIL (missing).
- [ ] Step 3: `make_assets.py`: crop render pages to the image area (exclude the report's left caption panel and right dark strip: keep x from ~16.6% to ~94.3% of page width), render kit PDF pages at 150 dpi with `pdftoppm`, crop the plan area (right ~70% of page, exclude caption band), save WebP q80 + JPEG q82.
- [ ] Step 4: Run test → PASS. Visually check one render and one plan crop.
- [ ] Step 5: Commit "assets: renders and floor plans from DA/kit".

### Task 2: Home data module

**Files:** Create `js/homes.js`; Test `tests/homes.test.mjs`

**Interfaces:** Produces `export const HOMES: Array<{id, name, level:'Ground'|'Level 1'|'Level 2', type, beds, baths, cars, aspect, internal, outdoor, outdoorLabel, total, plan, note}>` and `export function filterHomes(homes, {beds, level}) -> Home[]` (null = any).

- [ ] Step 1: Test asserts 7 homes, ids in order, each value equals the da-facts table (e.g. `101: beds 4, baths 2, cars 3, aspect 'E/N/W', internal 231, outdoor 30, total 261`; `G01 outdoorLabel 'Garden + patio'`), sum internal = 1145, `filterHomes(HOMES,{beds:4,level:'Level 2'}).length === 0`, `filterHomes(HOMES,{beds:3}).length === 6`.
- [ ] Step 2: Run → FAIL.
- [ ] Step 3: Write data from da-facts.md; 101 name "The Queenslander home".
- [ ] Step 4: Run → PASS.
- [ ] Step 5: Commit.

### Task 3: Page build (markup + styles)

**Files:** Create `index.html`, `css/site.css`, `robots.txt`, `vercel.json`; Test `tests/page.test.mjs` (Playwright)

**Interfaces:** Consumes Task 1 assets. Produces element ids used by Task 4/5: `#homes-diagram`, `#homes-list`, `#home-sheet`, `#filter-beds`, `#filter-level`, `#homes-count`, `#register-form`, `#home-select`, `#form-status`, `#sticky-register`.

Use frontend-design skill. Start from `build-base/seven-lights-base.html` look; sections in spec order: hero (render-hero + working title + "Seven homes on Jamieson Street, Bulimba."), quick register strip, the Queenslander story, Seven homes (diagram grouped Ground / Level 1 / Level 2, "Diagram, not to scale"), materials swatches (6 DA materials, line "Interior finishes will be announced."), Bulimba map (DA distances only), team (no past projects), full form, footer with disclaimer + collection notice naming Harbour Street Development Pty Ltd and Formspree.

- [ ] Step 1: Tests: page has noindex meta; body text contains "65–67 Jamieson Street", "139–231 m²", "identified as potentially pre-1911", "East Brisbane", "Harbour Street Development Pty Ltd", "Artist's impression"; body text matches none of /nine|river view|secure parking|alderley|breathe|luxur|oasis|nestled|century-old/i and has no "$"; at 390×844 `document.documentElement.scrollWidth <= 390`; all images load (naturalWidth > 0).
- [ ] Step 2: Run `node tests/page.test.mjs` → FAIL.
- [ ] Step 3: Build markup and CSS.
- [ ] Step 4: Run → PASS. Screenshot desktop + phone and look.
- [ ] Step 5: Commit.

### Task 4: Homes interaction

**Files:** Create `js/homes-ui.js`; Test `tests/homes-ui.test.mjs`

**Interfaces:** Consumes `HOMES`, `filterHomes`, ids from Task 3. Produces `openHome(id)` (opens sheet, sets `#home-select` value, updates `#sticky-register` label "Register interest in <id>") and custom event `home:selected` with `detail.id`.

- [ ] Step 1: Tests: 7 windows + 7 list rows render from data; click window 101 opens sheet showing "4", "231 m²", "E/N/W" and plan image `plan-101.webp`; Esc closes and focus returns to window 101; Tab reaches a window and Enter opens it; filter beds=4 leaves 1 lit window and "Showing 1 of 7"; beds=4 + Level 2 shows "Showing 0 of 7" and a reset button that restores 7; "Register interest in this home" scrolls to form with `#home-select` = "101".
- [ ] Step 2: Run → FAIL.
- [ ] Step 3: Implement; windows light up one by one on load (skip if prefers-reduced-motion).
- [ ] Step 4: Run → PASS.
- [ ] Step 5: Commit.

### Task 5: Form

**Files:** Create `js/form.js`, `js/config.js` (`export const FORMSPREE_ID = ''`); Test `tests/form.test.mjs`

**Interfaces:** Consumes `#register-form`, `#form-status`, quick-strip form. POSTs JSON to `https://formspree.io/f/${FORMSPREE_ID}` with fields: first_name, last_name, email, phone, buyer_type, home, bedrooms, call_me, inspect, message, consent, source ("quick-strip" | "full-form"), `_subject` "Jamieson Street enquiry: <home or 'general'>", honeypot `_gotcha`.

- [ ] Step 1: Tests (Playwright `page.route` mocks formspree.io): missing email or consent → inline errors, no request; valid submit → one request with the fields above and success text "Thanks, we've got your details."; mocked 500 → error text with retry, fields keep values; `FORMSPREE_ID=''` → "Test mode: not sent" and no request; quick strip posts with source "quick-strip"; at 390 px the submit button is not covered by `#sticky-register` (elementFromPoint at its centre is the button).
- [ ] Step 2: Run → FAIL.
- [ ] Step 3: Implement with `fetch`, `Accept: application/json`.
- [ ] Step 4: Run → PASS.
- [ ] Step 5: Commit.

### Task 6: Deploy

**Files:** Modify `js/config.js` (Formspree ID from Anthony)

- [ ] Step 1: Get Formspree form ID from Anthony (form set to deliver to anthonyridout77@gmail.com).
- [ ] Step 2: Run all tests: `for t in tests/*.mjs; do node $t || exit 1; done` → all PASS.
- [ ] Step 3: Deploy to Vercel (connected account) as static project "jamieson-street"; confirm URL loads, robots.txt served, noindex header/meta present.
- [ ] Step 4: Submit one real test enquiry; confirm it arrives in Anthony's Gmail (search subject "Jamieson Street enquiry").
- [ ] Step 5: Copy site to `/mnt/project-files/bulimba-site/site/`, commit, record URL in project memory.
