# 09 · Home page: moving columns hero, flip-card stories, reviews, works gallery, FAQ

A prompt for one build phase (call it **R10**). It changes the home page of passionscribbles.com after the redesign v2 (R9, `docs/08`). Written on 6 Dec 2026 from the owner's request and her answers to the clarifying questions; every choice below is hers unless marked *recommended (AI)*.

Read `AGENTS.md`, `PROGRESS.md` and `DECISIONS.md` first. Follow the four working rules: plan first and wait for "go", smallest change, touch only what this asks, prove every step.

---

## 1. Goal

Make the home page feel like a lively studio wall, using two *patterns* seen on funwithdrawing.com, in Passion Scribbles' own look:

1. **Hero:** two slowly moving columns of images on either side of the lettering. On the left (as the visitor sees it), **handwriting**: before/after and neat pages. On the right, **drawings**. Between them, the "Passion Scribbles" lettering keeps **writing itself** (the R9 WebGL effect from Maimoon's video).
2. **Meet our students** becomes **flip cards**: the child's work on the front, the parent's words on the back.
3. **Student works** becomes a gallery with two tabs, **Handwriting** and **Drawing**.
4. A new **Reviews** section: short review cards, with a star summary only when real numbers exist.
5. The **FAQ** is restyled in the new look.

The blog is out of scope (later).

**Borrow the patterns, never the look.** AGENTS.md says "Never copy the reference demos or another brand's look". Use our tokens (night, cream, sun, lilac, blue, mint, blush…), our fonts (Anek), our radii and our wording. Don't copy their layout pixel for pixel, their colours, their copy, their rating text or their imagery.

## 2. The owner's decisions (6 Dec 2026)

| Topic | Decision |
|---|---|
| Hero middle | The lettering that writes itself (keep R9's effect) |
| Phones (< 768 px) | Handwriting images slide sideways in a row **above** the lettering, drawings in a row **below** it |
| Column motion | Left column drifts **up**, right column drifts **down**; slow, endless; pauses on hover; still with Reduce Motion or Lite mode |
| Silk threads | **Remove** them (one heavy effect per screen) |
| Image source | **Admin only.** The founder uploads in admin; placeholders show until real images exist |
| Hero images: whose work | **Mixed, marked per image:** "Maimoon's own" or "a student's". A student's image shows only when linked to a valid consent record |
| Flip cards | Front: the child's handwriting or drawing, first name and class. Back: the parent's words. **No child photos.** Only with consent |
| Sections | Restyle the existing three (work wall, stories, FAQ); **add** a Reviews section; **add** drawing works to the gallery |
| Reviews | Real Google or WhatsApp reviews typed into admin. A star badge ("4.9 from 120 reviews") shows only when real numbers are entered |
| Review permission | **Every review needs a consent record**, the same rule as testimonials (D-042) |

## 3. What exists today (don't rebuild it)

- `src/app/(frontend)/[lang]/page.tsx`: the home section order: HeroLettering, ProofReel, HomePromise, Listing, FeaturedOffer, DrawingBand, StoriesSlab, BeforeAfterWall, TeacherSection, PerfectFor, BrandsBand, FreeSheet, HomeFaq, HomeMotion.
- `src/components/home/hero-lettering.tsx`, `hero-effects.tsx`, `src/components/effects/{hero,lettering,silk,gl}.ts`, `src/lib/effects/*`: the R9 hero (D-047, D-049) and the shared loop and governor.
- `src/globals/Home.ts`: `proofReel` (student handwriting close-ups), `faq`, and the other home fields.
- `src/collections/Testimonials.ts`: `kind` = `quote` | `before-after`, `quote`, first name, area, grade, course/workbook, before/after photos, `consent` → ConsentRecords, `published` (Owner only), the publish rule, unpublishing on withdrawal, and a second consent check at read time (D-042).
- `src/collections/ConsentRecords.ts`: `mayShow` (work only / work + first name / work + first name + face), `where` (website / social / both), `withdrawnOn`.
- `src/components/home/offer-and-stories.tsx` (stories slab), `before-after.tsx` (wall), `lower-sections.tsx` (FAQ and others).
- Admin uploads go to `Media`, but **they don't persist on Vercel until the storage phase** (D-023). Real images will appear on the live site only after that phase; placeholders show until then. Say so in the admin field help.

## 4. What to build

### 4.1 Hero with moving columns

**Desktop and tablet (≥ 768 px):** three columns inside the night hero panel (`data-hero`): left column, centre, right column.
- Side columns: about 22% of the panel each (min 160 px, max 300 px), full panel height, with soft cream-to-transparent fade masks at top and bottom (CSS `mask-image`, no raw colours).
- Centre: the existing `data-stage` lettering (still image first, then it writes itself), the hero line and the two buttons. The lettering gets narrower than today; keep its 1490:923 shape.
- Cards in the columns: rounded (`rounded-card`), 3:4 portrait, soft shadow, 16 px apart. Each card shows a small label chip: "Before", "After" or "Handwriting" on the left; "Drawing" on the right; plus "By Maimoon" when the owner is Maimoon. Chips sentence case, from the message files.

**Phones (< 768 px):** the panel stacks top to bottom: a handwriting row (sliding left), the lettering, a drawings row (sliding right), the hero line, the buttons. Rows are about 120 px tall, cards 3:4.

**Motion:**
- CSS only: one `@keyframes` translate per column on a track that holds the list twice; the copy is `aria-hidden`. No JS animation loop and no new package.
- Slow: one full loop in about 60 s on desktop (tune by eye; never faster than about 30 px a second).
- Left drifts up (phones: left), right drifts down (phones: right).
- Pauses on hover and while any element inside has keyboard focus (`animation-play-state`).
- Pauses when the hero is off screen: an IntersectionObserver toggles a data attribute, so phones don't burn battery.
- `html[data-motion="lite"]` (D-024: reduced motion, Save-Data, weak devices, `?lite=1`) → no animation; the columns are a static, tidy grid of the first few images.

**Silk:** remove `src/components/effects/silk.ts`, `src/lib/effects/silk-math.ts` and its test, and the silk wiring in `hero.ts`. The lettering, the governor and the loop stay. Add a decision entry that the silk is removed (amends D-047/D-049).

**Performance (the R9 problem, don't make it worse):**
- The column images must **not** become the page's LCP and must not delay the lettering still. Use `next/image` with small `sizes` (about 300 px), `loading="lazy"` for all column images except the first two visible per column, and no `priority`/`preload` on them.
- The still lettering keeps `preload` + `fetchPriority="high"` (7a7f91a).
- Measure before and after with the R9 method: clean-worktree `pnpm build`, `pnpm start`, Lighthouse mobile ×3 (/en, /ta, /hi), simulated and devtools throttling. Report the numbers next to R9's (`PROGRESS.md`, R9 entry). The goal is still ≥ 90.

**Data (admin → Home page → "Hero columns"):** two arrays on the Home global, `heroHandwriting` and `heroDrawings` (max 16 each). Each item has:
- `image` (upload → media, required), with field help "3:4 portrait, 900 × 1200 px, WebP or JPG; crop out the child's name unless the consent covers it"
- `label` (select: before / after / handwriting for the left; drawing for the right)
- `owner` (select: `own` = "Maimoon's own work", `student` = "A student's work"; required)
- `consent` (relationship → consent-records; owner only, as in Testimonials; a student's image without it is hidden, see section 8)
- `alt` (text, localized, optional; empty means decorative)

**The read rule (server, tested):** a student item shows only when its consent record exists, isn't withdrawn, has `where` = website or both, and covers what is shown: a first name in the chip needs `work-first-name` or `face`. Reuse D-042's read-time consent check; don't write a second one. Fewer than 4 showable items in a column → that column shows placeholders.

**Placeholders:** 8 per column. Tinted cards: ruled-paper lines for handwriting (cream on dusk), soft brush shapes for drawing (lilac/blush tints). They carry the chip and the words "Handwriting sample" / "Drawing" and `[to confirm]`, all from the message files. No fake student names.

### 4.2 Meet our students: flip cards

Replaces the current stories slab (the "Meet a few of our students" carousel) on the home page and its card on `/student-results`.

- Data: Testimonials `kind = quote`, plus a new optional `work` upload ("The child's work: a page of handwriting or a drawing, 4:5, 1200 × 1500 px. Crop out the child's name unless the consent covers it.") and a `subject` select (handwriting / drawing).
- **Front:** the work image (or a placeholder pattern), then the first name (only if the consent covers a name), grade and course, and a small "Read their words" hint with a turn icon.
- **Back:** the parent's words (localized), the first name or "A parent", and the area.
- **Flip:** a real `<button>` (the whole card) with `aria-pressed`. Desktop flips on hover **and** on click/Enter/Space; touch flips on tap. Use a 3D rotate (`transform-style: preserve-3d`, `backface-visibility: hidden`) of about 500 ms. With Lite or reduced motion, cross-fade instead (no rotation). The back text is in the DOM for screen readers; the hidden face is `aria-hidden`, toggled.
- Layout: desktop a grid of 3 or 4; phones a horizontal snap row with visible next/previous buttons and **no raw scrollbar** (fixes the visible scrollbar in today's carousel).
- No child photos: `showsFace` stays false for these cards; drop face photos from this layout.
- The existing publish rule, withdrawal unpublishing and read-time consent check apply unchanged.
- Placeholders when none are published: 4 cards with `[to confirm]`, as today.

### 4.3 Student works gallery (Handwriting | Drawing)

Replaces the "Look what our students have written" wall.
- Heading from the message files, e.g. "Our students' work" (Tamil and Hindi as AI drafts, marked for native review).
- Two tabs, same style and keyboard behaviour as the listing tabs (R9, `listing-tabs.tsx`):
  - **Handwriting:** the existing before/after pairs (Testimonials `kind = before-after`) with the existing slider, in the new card look.
  - **Drawing:** Testimonials of a new kind, `work`, with `subject = drawing`: one image each, title optional, first name and grade only if consent covers it. A masonry-style grid on desktop, two columns on phones; click opens a simple accessible lightbox (`<dialog>`, Esc closes, focus returns). Our own code, no new package.
- Placeholders per tab when empty (6 tiles, `[to confirm]`).
- Each tab's counts are real numbers (no counts shown when zero).

### 4.4 Reviews (new section)

- Placed after the flip cards (order in 4.6).
- Data: Testimonials gets a new kind, `review`, with:
  - `quote` (required, localized as entered)
  - `source` (select: google / whatsapp / other)
  - `stars` (1–5, optional)
  - `reviewedOn` (date, optional)
  - `sourceLink` (URL, optional, only https://www.google.com/maps… or g.page links, validated)
  - the existing first name / area fields
  - **`consent` required** (owner's rule)
- Cards: the stars (if given) as icons with a text alternative ("5 out of 5"), the words (clamped to about 6 lines with "Read more" that expands in place), the first name or "A parent", the area, and a small source mark ("Google review" / "WhatsApp message"). No logos of Google or WhatsApp; words only.
- Layout: desktop 3 columns (masonry feel through CSS columns), phones 1 column showing 3 with "Show more". **No auto-scrolling here**: the hero already moves.
- **Star summary:** two new fields on the Home global, `reviewSummary.average` (e.g. 4.9, one decimal, 1.0–5.0) and `reviewSummary.count` (whole number), plus `reviewSummary.link`. The badge ("4.9 from 120 reviews", from the message files with number formatting per language) shows **only when both numbers are filled**. Never computed from our own few entries, never invented. Field help: "Copy these from your Google Business profile."
- Placeholders when no published reviews: 3 cards with `[to confirm]`; no stars, no badge.

### 4.5 FAQ restyle

- Same data (Home → `faq`). New look: rounded cream cards on the ground colour, one open at a time, a plus that turns into a minus, Anek headings, generous spacing. Keyboard: native `<details>/<summary>` or a button with `aria-expanded` and `aria-controls`.
- Keep the WhatsApp line under it.
- Add FAQ structured data (`FAQPage` JSON-LD) only with real questions (not placeholders).

### 4.6 Section order (home)

1. Hero with moving columns (4.1)
2. Promise
3. Listing (workbooks / courses / drawing)
4. Featured offer
5. Drawing band (painting board)
6. Meet our students: flip cards (4.2)
7. Student works: Handwriting | Drawing (4.3)
8. Reviews (4.4)
9. The teacher (Maimoon)
10. Perfect for…
11. Three brands
12. Free sheet
13. FAQ (4.5)

The **proof reel** (the strip of handwriting close-ups under the hero) repeats what the left column now shows. *Recommended (AI):* remove it from the home page and point its admin help at the new hero columns. Keep `Home.proofReel` data until the founder has moved her images, then retire it in a later migration. **Ask the owner in the plan step before removing it.**

### 4.7 Small fixes seen in the owner's screenshots (6 Dec 2026)

- While scrolling, the painting board's credit line ("Painting: Wheat Field with Cypresses…") shows in the gap above the floating header. Give the header's outer strip the ground colour (or make the gap non-transparent) so content never shows above it. Check in light and dark.
- The stories carousel shows a raw browser scrollbar; it goes away with 4.2.

## 5. Rules that still apply

- Colours, radii, spacing and fonts only from tokens; the no-raw-colours test must stay green.
- No user-facing strings in components: en/ta/hi message files; Tamil and Hindi are AI drafts, listed for native readers.
- One heavy effect per screen; none on cart, checkout, order or admin pages.
- Respect `prefers-reduced-motion` and Lite mode everywhere (columns static, cards cross-fade, no lightbox animation).
- Children's data: no names, emails or phones in URLs, logs, analytics or Sentry; first names only when the consent covers them; no faces in these sections.
- Budgets: first-load JS under 170 KB on pages that are under it (the home page is already over because of the bag drawer, see PROGRESS; don't add to it: the columns and flip cards are CSS plus a few small client components). Lighthouse mobile ≥ 90 is the goal; report honestly if not met.
- **Zones:** Home global and Testimonials schema changes are 🟡 amber (collections and migrations, access rules for content): plan, wait for "go", **one migration per commit**, tests for the access/read rules. The consent read rule touches children's data: treat it as 🔴 red, with tests first.
- No new npm packages (CSS animation, `<dialog>`, IntersectionObserver are enough). If one seems needed, follow AGENTS.md's package checklist and ask.
- Don't commit `.env.example` (it holds real keys by mistake) or the parked files (`src/app/(tools)/`, `src/app/api/handwriting/save/`, `src/components/handwriting/`, `src/lib/handwriting/save.ts`, `src/instrumentation.ts`, `src/lib/sentry-scrub.ts` and their tests, `docs/mockups/home-v3.html`). Add files by name; never `git add .`.
- Don't push; the human asks for that.

## 6. Suggested steps (one commit each, `pnpm check` before each)

1. **Decisions:** DECISIONS entries for this phase (hero columns, silk removed, flip cards without photos, reviews with consent, star badge only from real numbers, works gallery with drawings, proof reel decision).
2. **Schema 1 (🟡 migration):** Home global: `heroHandwriting`, `heroDrawings`, `reviewSummary`. Admin help texts. Types regenerated.
3. **Schema 2 (🟡/🔴 migration, tests first):** Testimonials: kinds `review` and `work`, fields `work`, `subject`, `source`, `stars`, `reviewedOn`, `sourceLink`; consent required for every kind; validation tests (student hero items need consent; review needs consent; sourceLink allow-list).
4. **Read rule (🔴, tests first):** one shared server function decides what may show (hero items, flip cards, works, reviews) from the consent record. Unit tests for: withdrawn, social-only, work-only (no first name), missing consent, Maimoon's own items.
5. **Hero columns:** layout, placeholders, CSS motion, pause rules, Lite static grid, phone rows. Remove the silk.
6. **Flip cards** on home and /student-results.
7. **Student works gallery** with tabs and lightbox.
8. **Reviews section** and star badge.
9. **FAQ restyle**, JSON-LD, header gap fix, section order.
10. **Checks and docs:** clean-worktree build; Lighthouse mobile ×3 (both throttling methods) against R9's numbers; 360 px Tamil and Hindi; dark mode; keyboard (columns pause on focus, cards flip by Enter/Space, tabs, lightbox Esc, FAQ); `?lite=1` and reduced motion; screen reader names; no-raw-colours test. Update PROGRESS.md (R10 entry, next steps, real-phone checks) and DECISIONS.md; list follow-ups.

## 7. Done means

- All steps committed with `pnpm check` passing; migrations read and their down steps work.
- The home page shows placeholders everywhere until real, consented content exists, and real items appear as soon as they are published in admin (after the storage phase on Vercel).
- Tests prove that a student's image, card, work or review never shows without a valid website consent record, and a first name never shows unless the consent covers it.
- Measured numbers (Lighthouse, first-load JS) reported next to R9's, with an honest note if the ≥ 90 goal isn't met.
- A list for the human: what to check on a real phone (column motion, pause on touch, flip by tap, gallery lightbox, reviews "Read more", dark mode, Reduce Motion), and what the founder must upload, with sizes.

## 8. Settled in the plan step (6 Dec 2026)

1. The proof reel comes off the home page; `Home.proofReel` stays until any images are moved, then a later migration retires it.
2. `/student-results` gets the same flip cards, works gallery and reviews (same components), keeping its course filter.
3. English headings: "Meet a few of our students", "Our students' work", "What parents say", "Questions, answered" (Tamil and Hindi drafted from these).
4. A student's hero image without a consent record is hidden, not refused on save: only the owner can link consent (as with testimonials), so an editor must be able to save the image first.
5. Real-data checks run as integration tests on CI's throwaway database, never as test content in the shared database.
