# Passion Scribbles: redesign prompt

Written 14 Nov 2026. This replaces the customer-facing design in phases 3, 8 and 9 of `docs/03-phase-prompts.md`, and changes the order flow in phase 4. Everything else in `docs/01` to `docs/03` stands unless section 1 below says otherwise.

**How to use it:** paste the "Standard opening" from `docs/03`, then sections 0 to 12 of this file once, then one phase from section 13 per AI session. Sections 0–12 are the brief. Section 13 is the work.

---

# 0 · WHAT WE ARE BUILDING

The shop front of a handwriting teacher. The page is a sheet of cream paper, and the first thing that happens on it is that someone writes the shop's name in cursive, by hand, as you scroll. Everything after that is laid out like a good course catalogue: a two-tab listing of workbooks and courses, proof from real students, the teacher, and a bag that ends in a WhatsApp chat with her.

Three sources, and each gives exactly one thing:

| Source | Take | Never take |
|---|---|---|
| funwithdrawing.com | Page structure, section order, the tabbed listing, the card anatomy, the product page with a sticky buy box | Its artwork, copy, logo, colours, or its font (Silka is a paid font) |
| The "Punchcut" scroll brief (the user's uploaded document) | The scroll techniques in section 5 and the discipline: exact numbers, a never list, eye-check acceptance, a self-check | Its brand, palette, copy, layout, or its one-HTML-file rule |
| 2019.makemepulse.com | The colour palette in section 2, and the paper grain | Its illustrations, its typeface, its WebGL |
| tarawomensaccessories.in | The order flow: bag → totals → "Place order via WhatsApp" | Its look |

Keep the existing app. Next.js 16, Payload 3, Postgres, the staff roles, `src/lib/checkout/price.ts`, the security headers and the tests all stay. This is a redesign of `src/app/(frontend)` and `src/components`, plus new order, invoice and WhatsApp features.

---

# 1 · DECISIONS THIS PROMPT CHANGES

Add each as a new entry at the top of `DECISIONS.md` in phase R1. "Who" is `user` for all of them (answers given 14 Nov 2026) unless marked.

| New | Decision | Replaces |
|---|---|---|
| D-014 | **Redesign direction**: cream paper + slate ink, Fun With Drawing's structure, scroll-driven 2D motion. One signature: the name written by hand on a canvas. | The design direction in `docs/02` |
| D-015 | **Navigation**: Workbooks, Courses, Student Results, About, Blog, Contact. MP Tutoring Academy and Modern Kannamma are **footer links only**, each to a one-screen "coming soon" page. They'll become separate websites later. | D-002, D-009 |
| D-016 | **Order flow**: every order is saved on the site first, then the customer chooses **Pay online (Razorpay)** or **Pay on WhatsApp (UPI in the chat)**. Both end in a WhatsApp message and an invoice. No cash on delivery. | Part of D-004 |
| D-017 | **WhatsApp is click-to-chat only** (free `wa.me` links). No WhatsApp API, no provider, no per-message fees for now. | – |
| D-018 | **Plain invoice, no GST**, with a `gstEnabled` switch (off) so GST can be turned on later without a rebuild. A4, with From and To address labels to cut off at the bottom. | – |
| D-019 | **Zero budget to start**: no paid plan, no paid package, no paid font, no paid asset. See section 10. Hosting is **to confirm** (AI proposal). | The cost table in `docs/01` |
| D-020 | **3D is postponed**. No three.js, no React Three Fiber, no GSAP for now. Phase 9 becomes "later". | D-009 timing |
| D-021 | **Type**: Anek Latin, Anek Tamil and Anek Devanagari (one family, three scripts), plus the recorded handwriting. Two motion packages: `motion` and `lenis`. (AI proposal, to confirm.) | – |

Unchanged: PDF watermarking, course batches and seat limits, customer accounts (D-010), region pricing, PayPal and international (later phase), the championship (later), the security plan in `docs/01`, and the rule that the browser never talks to the database.

---

# 2 · ART DIRECTION

## 2.1 Palette

Every value below was sampled from 2019.makemepulse.com (its stylesheet and its title screen) on 14 Nov 2026. There is no other colour in the build.

| Token | Value | Use |
|---|---|---|
| `paper` | `#F8F4EC` | The page ground. This is "white". |
| `paper-2` | `#F1ECE6` | Raised surfaces: cards, the bag drawer, inputs |
| `blush` | `#F1DFDD` | One soft section ground, and badge backs |
| `mist` | `#C1CBD7` | Hairlines, borders, dividers, ruled paper lines |
| `haze` | `#A3AAB0` | Placeholder strokes, disabled states |
| `crystal` | `#A3C2E1` | The one accent: active tab, focus ring, the wet-ink highlight |
| `steel` | `#77899B` | Icons and large numerals only, never body text |
| `slate` | `#686E87` | Headings, the primary button, the dark slab ground |
| `storm` | `#596270` | Secondary text, button hover, the footer ground |
| `ink` | `#231F20` | Body text and the handwriting stroke. This is "black". |

Measured contrast, so nobody has to guess:

| Pair | Ratio | Verdict |
|---|---|---|
| `ink` on `paper` / `paper-2` / `blush` | 14.9 / 13.9 / 12.7 | Body text anywhere light |
| `storm` on `paper` / `paper-2` / `blush` | 5.6 / 5.3 / 4.8 | Secondary text anywhere light |
| `slate` on `paper` | 4.6 | Headings and labels on `paper` only |
| `slate` on `paper-2` or `blush` | 4.3 / 3.9 | **Fails for body text.** Large headings (24px+ bold) only |
| `paper` on `slate` / `storm` | 4.6 / 5.6 | Text on dark slabs; body text sits on `storm` |
| `ink` on `crystal` | 8.8 | Text on an accent pill |
| `steel` on `paper` | 3.3 | Icons and 24px+ numerals only |
| `crystal` on `storm` | 3.3 | Graphics and 24px+ text only |

State the bias, because it's the whole palette: **the neutrals lean warm at the light end and blue at the dark end.** `paper` is never `#FFFFFF`, `ink` is never `#000000`, and there is no neutral grey. A pure grey next to this paper looks dirty; a pure white card on it looks like a hole.

The site's illustrations also carry a coral and a mustard. They weren't sampled, so they are **not in this build**. If the founder wants a warm accent later, sample it from the same site and add one token.

## 2.2 Surface

- **Paper grain.** One 256×256 monochrome noise tile, generated once by a script and committed as a WebP under 6 KB, laid over `paper` and `slate` grounds at 5% opacity with `mix-blend-mode: multiply`. Static. No SVG turbulence filter on a full-page element (it costs frames on cheap phones).
- **Ruled lines.** The hero and the "practice sheet" surfaces carry ruled lines in `mist` at 40% opacity, 1px, spaced 2.25rem, with a single margin line. Drawn in CSS (`repeating-linear-gradient`), not an image.
- **Radii.** Three values and no fourth: `12px` (inputs, badges, small chips), `24px` (cards, images, the drawer, slab tops), `999px` (buttons, tabs, pills).
- **Shadows.** One family, tinted from `storm`, never grey: `0 1px 2px rgba(89,98,112,.10), 0 12px 32px rgba(89,98,112,.14)` on a raised card on hover and on the sticky buy box. Nothing else has a shadow. Borders do the separating: `1px solid` `mist`.
- **Buttons.** Two shapes only. *Primary*: `slate` fill, `paper` label, `999px`, 48px tall, hover `storm`. *Quiet*: `paper-2` fill, `1px` `mist` border, `ink` label, hover border `slate`. The WhatsApp order button is the primary button with a WhatsApp glyph from `lucide-react`. It is not WhatsApp green.
- **Gradients.** None. Not on buttons, not on text, not behind the hero.

## 2.3 The dark slab

One section, the student stories, sits on `slate` with a `24px` rounded top and is pulled up 32px over the section above it, so one sheet visibly lies on another. The footer is `storm`. Everything else is `paper`, `paper-2` or `blush`. Don't add a second dark section.

---

# 3 · TYPOGRAPHY

One family across three scripts, loaded with `next/font/google` (self-hosted at build time, free, no request to Google from the visitor):

- **Anek Latin** for English, **Anek Tamil** for தமிழ், **Anek Devanagari** for हिन्दी. They were drawn as one family, so a Tamil heading and an English heading sit on the same line without one looking pasted in.
- Weights 400, 500, 600, 800. Nothing else.
- Not Inter, not Space Grotesk, not Poppins, not Montserrat. They're the default reach of generated pages.

| Role | Size | Weight | Tracking |
|---|---|---|---|
| Section headings | `clamp(2rem, 5.2vw, 4rem)` | 800 | `-0.02em` (Latin only; `0` for Tamil and Hindi) |
| Card titles | `clamp(1.125rem, 1.6vw, 1.375rem)` | 600 | `-0.01em` |
| Body | `1.0625rem` (17px), line-height 1.6 | 400 | 0 |
| Lead paragraph | `clamp(1.125rem, 1.8vw, 1.375rem)` | 500 | 0 |
| Labels, badges, meta | `0.8125rem` (13px), uppercase in Latin | 600 | `0.08em` (Latin only) |
| Price | `1.25rem` | 800 | 0, `font-variant-numeric: tabular-nums` |

Rules that keep it from looking generated:

- Tamil and Hindi are **never uppercased and never letter-spaced**. Both break the scripts. The label style drops its transform and tracking when `lang` is `ta` or `hi`.
- Tamil runs about 15–30% longer than English. Buttons, tabs and cards must hold a label twice as long without clipping; test every component in Tamil.
- Line-height is 1.6 for Latin body and 1.75 for Tamil and Hindi (their marks need the room).
- Headings wrap with `text-wrap: balance`; paragraphs with `text-wrap: pretty`. Body measure is capped at `62ch`.
- Nothing below 13px. Prices and counts use tabular numerals.
- **The handwriting is not a font.** It is the recorded strokes in section 4. Don't set any other text in a script or handwriting font; one hand on the page is the point.

---

# 4 · THE SIGNATURE: THE NAME, WRITTEN BY HAND

The hero is a pinned sheet of ruled paper. At the top of the page it is **blank**. As the visitor scrolls, a pen writes "Passion Scribbles" in cursive across it, stroke by stroke, in the order and rhythm a person wrote it. This is the one mechanic the page is built around.

## 4.1 The strokes are recorded, not drawn by the AI

Do not hand-author cursive SVG paths, and do not trace the outline of a script font with `stroke-dasharray` (that draws the *edge* of each letter, which reads as a loading effect, not writing).

Build a small recorder and replay real handwriting:

1. **Recorder page** at `/tools/handwriting` (staff-only, behind the Payload login, `noindex`). A full-width canvas with the same ruled lines as the hero. It captures `pointerdown / pointermove / pointerup` with `getCoalescedEvents()`, storing for every point: `x`, `y` (normalised 0–1 against the canvas), `t` (ms from the first point), and `pressure` (0–1; when the device reports none, use `0.5`).
2. Buttons: **Undo stroke**, **Clear**, **Play back**, **Save**. Save writes a JSON file `{ version, width, height, strokes: [[{x,y,t,p}, …], …] }` to a Payload global called `Handwriting` (one upload field, Owner and Editor may write).
3. Simplify on save (Ramer–Douglas–Peucker, tolerance 0.0015 of the canvas width) so the file stays under 40 KB.
4. Ship a **placeholder recording** in the repo at `src/content/handwriting.placeholder.json`, written once by the human on the recorder page, and marked `"placeholder": true`. When the founder's own recording exists in the `Handwriting` global, the hero uses hers.

## 4.2 The replay

- One `<canvas>`, sized to the hero, scaled by `devicePixelRatio` capped at 2.
- Total ink length is the sum of all segment lengths. Scroll progress `p` (0–1 across the hero's pinned distance) maps to how much of that length is drawn, in stroke order. **Pen lifts take no scroll distance**: the pen jumps to the next stroke.
- Width from pressure: `lineWidth = base * (0.55 + 0.9 * pressure)`, where `base = clamp(3px, 0.42vw, 7px)`. Round caps, round joins. Draw each stroke as a smooth curve through midpoints (quadratic), not straight segments.
- Colour `ink`. The last 28px of the line being written is drawn again in `crystal` at 55% opacity underneath, so the newest ink looks wet. That is the only use of `crystal` in the hero.
- A small pen nib (an inline SVG, 28px, `storm`) sits at the current point, rotated to the direction of travel, and is hidden when `p` is 0 or 1.
- Redraw only when `p` changes, inside one `requestAnimationFrame`. Scroll listeners are passive. When the hero is off screen, do nothing.

## 4.3 The scroll range

The hero is `height: 260vh` with a sticky inner frame of `100svh`. Across that distance:

| Progress | What happens |
|---|---|
| `0` | Blank ruled paper, the nav, and a cue at the bottom centre: a 13px label "Scroll to write" with a 1px line under it, 24px tall, that grows and resets every 1.8s. Nothing else. |
| `0 → 0.62` | The name is written. |
| `0.62 → 0.72` | One underline flourish (the last recorded stroke, if the writer made one; otherwise skipped). |
| `0.72 → 0.86` | The line under the name resolves, word by word, opacity 0 → 1 and 12px up: **"Handwriting workbooks and classes by Maimoon Prince"**. |
| `0.86 → 1` | Two buttons and the rating row arrive, 16px up, 80ms apart. The cue is gone. |

Scrolling back up un-writes it. That's correct: the scroll is the pen.

The cue's little line is the only thing on the page that moves without being scrolled, and it stops the moment `p > 0`.

## 4.4 What the page is before any script runs

- The `<h1>` is real text, "Passion Scribbles: handwriting workbooks and classes", visually hidden but first in the DOM. The canvas has `aria-hidden="true"`.
- Server-render a **finished still** of the name as an inline SVG (built from the same stroke file at build time) under the canvas. With no JavaScript, with reduced motion, or in Lite mode, the hero is `100svh`, not pinned, and shows the finished name, the line, the buttons and the rating row at once. The page still makes its case.
- The hero must not delay the first paint. The stroke file is fetched after first paint; until it arrives, the blank paper and the cue are already correct.

## 4.5 Lite mode

Lite mode is on when any of these is true: `prefers-reduced-motion: reduce`, `navigator.connection.saveData`, `navigator.deviceMemory <= 2`, or `hardwareConcurrency <= 4` on a touch device. In Lite mode: no Lenis, no pinning, no scroll-linked transforms, the still hero, and every section composed at its final state. Add `?lite=1` and `?lite=0` to force it for testing.

---

# 5 · MOTION ELSEWHERE

Two packages, both free and MIT: **`motion`** (animate, inView, scroll) and **`lenis`** (smoothing only). Run the repo's package check before adding either. No GSAP, no three.js, no other animation or scroll package. If Lenis fails to load, native scrolling is fine and every number below still holds.

Two curves carry the site:

```
ARRIVE = cubic-bezier(.22, .61, .36, 1)   /* everything that enters */
SETTLE = cubic-bezier(.16, 1, .3, 1)      /* long landings: drawer, buy box */
```

Nothing is linear and nothing bounces.

| Where | Technique | Numbers |
|---|---|---|
| **Proof reel** (section 6.2) | Two rows of tiles moving in **opposite** directions, driven by scroll position. Stop scrolling and they stop. Not a marquee, no timer. | `offset = (scrollY - reelTop + viewportHeight) * 0.28`; row one `translateX(offset - 180px)`, row two the negative. Each row's list is rendered three times. `will-change: transform` on the rows only. Read `scrollY` once per frame. |
| **The promise paragraph** (6.3) | Resolves one word at a time from opacity `.22` to `1` as it crosses the viewport. | Range: paragraph top at 82% of the viewport to bottom at 30%. Per **word**, not per character (characters break Tamil and Hindi clusters). Each word is an invisible layout placeholder with the animated copy on top, so the paragraph never reflows. |
| **Three reasons** (6.3) | Three cards that pin and stack; the ones behind shrink slightly. | Each card `position: sticky`, top `96px + index * 24px`. Scale target `1 - (2 - index) * 0.03`, driven by the container's scroll progress so it unwinds going up. |
| **Section entrances** | Opacity 0 → 1 with 24px up, once, when 15% visible. | 600ms `ARRIVE`; children stagger 70ms, capped at 6 children. |
| **Listing tab switch** | Outgoing cards fade to 0 in 120ms; incoming cards 280ms `ARRIVE`, 12px up, 40ms stagger. The active-tab pill slides between tabs. | Pill: 320ms `SETTLE`. |
| **Card hover** (pointer devices only) | The image scales to 1.03 inside its clipped frame; the card gets the shadow; the button's arrow moves 3px. | 240ms `ARRIVE`. No tilt, no glow. |
| **Bag drawer** | Slides in from the right on desktop, up from the bottom as a sheet on phones. | 420ms `SETTLE` in, 260ms out. Page behind dims with `rgba(35,31,32,.35)`. |
| **Before/after slider** | A draggable handle; the "after" photo is clipped to the handle's position. | Follows the pointer 1:1, no easing. Keyboard: arrow keys move 5%. |

Every tap gets a response within 100ms (pressed state: scale `.98`, 80ms). Hover styles sit inside `@media (hover: hover)` so they don't stick on phones.

---

# 6 · PAGES AND SECTIONS

All routes live under `/[lang]/` with `lang` in `en | ta | hi`; `/` redirects by the saved choice, then the browser language, then `en`. Every string comes from the copy files; nothing is hard-coded in a component.

## 6.1 Header

A floating bar, `paper-2`, `24px` radius, `1px` `mist` border, 12px from the top and sides, 64px tall. Left: the wordmark (logo file when it arrives; until then the words "Passion Scribbles" in Anek 800). Right on desktop: Workbooks, Courses, Student Results, About, Blog, Contact, the language switch (EN · த · हि), the bag button with a count. On phones: wordmark, bag, and a menu button that opens a full-height sheet with the same links at 24px.

The header is `paper-2` at 92% opacity with a 12px backdrop blur **only** where `backdrop-filter` is supported and not in Lite mode; otherwise solid.

## 6.2 Home, in this order

1. **Hero**: section 4.
2. **Proof reel**: two scroll-driven rows of tiles, 320×220, `24px` radius. Each tile is a real student's handwriting: half the tiles "before", half "after", labelled in 13px at the lower left. Until photos exist, tiles are placeholders (section 9).
3. **The promise**: on `paper`. A 13px label "Here to help", then the heading **"Neat handwriting, built one page at a time"**, then the word-by-word paragraph (about 45 words, from the founder's form), then the three stacking cards numbered `01`, `02`, `03` in `steel` at `clamp(3rem, 8vw, 6rem)` weight 800:
   - 01 · A workbook made for the child, not a photocopy
   - 02 · Three short classes a week, online or in Mogappair
   - 03 · A before-and-after page you can hold
4. **The listing**: section 7. This is the centre of the page.
5. **Featured offer**: one band on `blush`, `24px` radius: a title, one line, three facts as big numerals with 13px labels, one primary button. Driven by a Payload global. **If the global is empty the band is not rendered.**
6. **Student stories**: the dark slab (2.3). Heading "Meet a few of our students". Cards on `paper-2`: the quote, the parent's first name and area ("Priya, Anna Nagar"), the child's grade, the course. A horizontal row you can drag or swipe, with scroll-snap. Only testimonials with a consent record render.
7. **Look what our students have written**: a grid of before/after sliders, 2 columns on phones, 3 from 1024px.
8. **You'll learn from**: Maimoon's portrait (4:5, `24px`), her name, one line of roles, 60 words of story, a quiet button "Read her story" to About.
9. **Our classes are perfect for…**: three plain columns divided by `mist` hairlines, not three boxed cards: *Children 5 to 12*, *Teens and adults*, *Schools*. Each has a heading, two sentences and a text link.
10. **Free practice sheet**: a ruled-paper panel with one field (WhatsApp number or email) and a button. Rendered only when a free PDF is uploaded in admin.
11. **Questions, answered**: an accordion of 6 to 8 questions, one open at a time, plus a line "Still curious? Message us on WhatsApp →".
12. **Footer**: on `storm`, text `paper`. Four groups: Shop (Workbooks, Courses), Learn (Student Results, Blog, About), Help (Contact, Shipping, Refunds, Privacy, Terms), Follow (Instagram, YouTube, WhatsApp). Below a hairline: **"Also from Maimoon Prince"** with two links, *MP Tutoring Academy* and *Modern Kannamma*, each to its coming-soon page; the language switch; the copyright line.

## 6.3 The other pages

| Route | What it is |
|---|---|
| `/workbooks`, `/courses` | The listing (section 7) at full page, with the tab matching the route preselected |
| `/workbooks/[slug]`, `/courses/[slug]` | Product page (7.3). Redirect the existing `/shop/[slug]` here with a 308. |
| `/student-results` | The before/after wall, filterable by course, and the stories |
| `/about` | Her story, portrait, the three brands in one line each |
| `/blog`, `/blog/[slug]` | Posts from Payload |
| `/contact` | WhatsApp button, email, the area (no full home address), a short enquiry form with Turnstile |
| `/mp-tutoring-academy`, `/modern-kannamma` | One screen each: the name, one sentence, "A separate site is on its way", a WhatsApp button, a link home. Same paper and type. `noindex` until they have real content. |
| `/bag`, `/checkout`, `/order/[token]` | Section 8 |
| `/shipping`, `/refunds`, `/privacy`, `/terms` | Policy pages from Payload |

---

# 7 · THE LISTING

## 7.1 The tabs

A pill-shaped track on `paper-2` holding two tabs, each with its count in a small circle: **Workbooks ⑦ | Courses ④**. The active tab is a `slate` pill with a `paper` label that slides between positions. The counts are real: the number of published items. It's a proper `tablist` (arrow keys move, the panel is labelled). On the home page switching tabs doesn't navigate; on `/workbooks` and `/courses` it updates the URL.

## 7.2 The card

Two columns from 720px, three from 1100px, one on phones. Each card is `paper-2`, `24px` radius, `1px` `mist` border, 16px padding.

Top to bottom:

1. **Cover**, 4:3, `24px` radius, `object-fit: cover`. A **badge** sits on the cover's lower-right corner, overlapping its edge by half its height: a `999px` pill, 13px label. Badges come from a field: `Best seller` (`slate` fill), `New` (`crystal` fill, `ink` label), `PDF` (`paper` fill, `mist` border). At most one badge per card.
2. **Title**, one or two lines.
3. **Description**, two lines, clamped, `storm`.
4. **Meta grid**, two columns, two rows, each item an icon (`steel`, 18px, from `lucide-react`) and a 14px label:
   - Workbook: pages · language · style (straight / slanting / both) · age range
   - Course: classes and length · "By Maimoon" · mode (online / offline / both) · next batch date with seats left
5. **Proof row**, only when the numbers are real: a rating as a percentage and a student count. Both are nullable fields. **When a field is null the item is not rendered and nothing takes its place.** Never invent, round up or seed these.
6. A hairline, then **price** on the left ("₹1,800", or "From ₹1,299" when formats differ) and a quiet button on the right: "View workbook →" or "View course →". The whole card is one link; the button is its visible affordance.

Out of stock: the price is replaced by "Back soon" in `storm` and the card stays clickable.

## 7.3 The product page

Two columns from 1024px: content on the left (max 680px), a **sticky buy box** on the right (360px, top 96px).

- Left, in order: the rating row (if real) · the title · four facts in a 2×2 grid · the gallery (cover plus sample pages, swipeable, 4:3) · "Inside this workbook" or "What you'll learn" as a numbered list · a before/after slider · "Who it's for" · the teacher block · FAQ for this product · a closing band with the title and the buy button again.
- Buy box, on `paper-2` with the card shadow: a small cover, the price, the **format picker** (Hard copy / PDF) and **style picker** (Straight / Slanting / Both) as segmented controls where they apply, the primary button "Add to bag", then three ticked lines from admin (for example "Ships in 3 to 5 days", "Your PDF carries your name").
- Courses replace the pickers with the **batch picker**: each batch as a row (days, time, mode, seats left); a full batch is disabled and says "Full".
- On phones the buy box sits under the gallery, and a **fixed bottom bar** (64px, `paper-2`, top hairline, safe-area padding) shows the price and "Add to bag" whenever the main button is off screen.

---

# 8 · ORDERS, WHATSAPP, PAYMENT, INVOICE

## 8.1 The flow

```
Bag → Details → Choose how to pay → Order saved (PS-1042, "pending")
        ├─ Pay online ──→ Razorpay popup → verified → "paid" → invoice → WhatsApp button
        └─ Pay on WhatsApp → WhatsApp opens with the order → she shares UPI in the chat
                              → customer pays → she marks it paid in admin → invoice
```

1. **Bag** (drawer and `/bag`): items, quantity steppers, remove, subtotal, shipping, total. Prices come from the server (`src/lib/checkout/price.ts`); the browser never sends an amount.
2. **Details** (`/checkout`): name, WhatsApp number, email, address lines, city, state (a list), PIN code. One column, large fields, the right keyboard for each (`inputmode="numeric"`, `autocomplete` tokens). **Address fields take English letters and digits only**, with a hint in all three languages, because couriers need it and the PDF needs it (to confirm with the founder). A consent line with a required checkbox. PDF-only orders skip the address.
3. **Choose how to pay**: two large radio cards. *Pay online now*: "Card, UPI or net banking through Razorpay." *Pay on WhatsApp*: "We'll send you our UPI details in the chat. Your order is confirmed when the payment arrives."
4. **Place order** saves the order (`pending`) and gives it a code like `PS-1042`.

**Pay online.** Razorpay Standard Checkout opens on the same screen. On success the server verifies the signature, and the `payment.captured` webhook is the final word (as in `docs/01`). The order page then shows "Paid" and a primary button **"Send my order on WhatsApp"**.

**Pay on WhatsApp.** The order page shows "Order saved, payment pending" and the same button, labelled **"Continue on WhatsApp to pay"**.

Why Razorpay pays before WhatsApp opens: sending someone to another app before they pay loses a share of them. (AI proposal, to confirm.)

## 8.2 Click-to-chat rules

- The link is `https://wa.me/<business number>?text=<encoded message>`. The number comes from a Payload global (`Settings.whatsappNumber`), never from code.
- **WhatsApp must open from a tap on a real button.** Don't call `window.open` after an await or a redirect; phones block it. The order page renders the button as a plain `<a>`.
- The pre-written message carries **the order code, the items, the total and the payment choice. No address, no phone number, no email**, since those would travel in a URL:

  ```
  Hi Passion Scribbles! I've placed order PS-1042.
  • English Handwriting Workbook (hard copy, slanting) × 1
  • Tamil Handwriting Workbook (PDF) × 1
  Total: ₹3,099
  Payment: I'd like to pay by UPI here.      ← or: Paid online (Razorpay)
  ```

  Translated per language. The founder looks up the rest in admin by the code.
- That one message is how **both** sides are told: the customer has it in their chat, and the founder receives it. As a backstop, every new order also emails her and appears at the top of the admin order list, because a customer may never press send.
- UPI and bank details are **never shown on the website**. She shares them in the chat.

## 8.3 Admin, for the founder

On an order in Payload admin, for Owner and Fulfilment roles:

- **Mark as paid (UPI)**: asks for the UPI reference number and the amount received; refuses if the amount is not the order total; records who did it and when. Only available on "Pay on WhatsApp" orders that are `pending`.
- **Print invoice**: opens the PDF.
- **Send invoice on WhatsApp**: opens `wa.me/<customer number>?text=…` with a short message and the customer's private invoice link, for her to press send.
- **Mark as shipped**: courier name and tracking number, then a "Send tracking on WhatsApp" button of the same kind.

Status moves only through server code: `pending → paid → shipped → delivered`, or `cancelled / refunded`. A PDF workbook's download link is released only at `paid`, on both payment paths.

## 8.4 The invoice and the address labels

Generated on the server when an order becomes `paid`, stored in the private bucket, emailed to the customer, and reachable at `/order/[token]/invoice.pdf`.

- **One PDF package.** Use `pdf-lib` (already planned for watermarking) unless the package check clearly favours another; never two PDF libraries. Embed Anek Latin as the PDF font.
- **Title "INVOICE"**, never "Tax Invoice", while `gstEnabled` is off. No GSTIN, no HSN column, no tax lines. A footer line: "GST not applicable."
- **Invoice number** `PS/26-27/0001`: financial year (April to March), then a counter with no gaps, taken inside the same database transaction that marks the order paid. Two orders paid at the same instant must get two different numbers (write a test).
- **Page: A4 portrait, 210 × 297 mm, 12 mm margins.**

  | Zone | Height | Contents |
  |---|---|---|
  | Invoice | top 185 mm | Wordmark and seller name and address (from Settings) · "INVOICE", number, date, order code · Bill to · the item table (item, format, qty, rate, amount) · subtotal, shipping, total, total in words · payment method and reference · a thank-you line |
  | Cut line | at 197 mm | A dashed line edge to edge with a small scissors mark and "Cut here" |
  | Labels | bottom 88 mm | Two boxes side by side, each 88 × 76 mm with a 1 pt border and 6 mm padding |

- **Left box, FROM**: "FROM" in 9 pt caps, then the seller name, address and phone in 11 pt.
- **Right box, TO**: "TO" in 9 pt caps, then the customer's name in 16 pt bold, the address in 14 pt, the PIN code in 18 pt bold, the phone in 12 pt. Under a hairline: the order code, and **"PREPAID"** in a bordered tag.
- A **"Cash to collect: ₹…"** line exists in the template and renders only if cash on delivery is ever switched on. It is off.
- PDF-only orders get the invoice zone and no cut line or labels.
- When `gstEnabled` is later turned on: the title becomes "TAX INVOICE"; GSTIN, HSN codes and CGST/SGST or IGST lines appear; the rate comes from a per-product field. Build the fields and the switch now, hidden while off.

---

# 9 · PLACEHOLDERS UNTIL REAL CONTENT ARRIVES

The founder has the photos, numbers and testimonials and will add them later. Until then the site must look intentionally unfinished, not fake.

- **One placeholder component** for every missing image: a `paper-2` panel with ruled lines, a `mist` dashed border, a small pencil icon, and a 13px label saying what goes there and at what ratio ("Workbook cover · 4:3"). Same radius as the real image.
- **No stock photos, no AI-generated images, no lorem ipsum, no invented names, numbers, ratings or quotes.** Sample products keep the real titles and the "unconfirmed" price flag from `docs/02`.
- Placeholder text is real, short and clearly marked: a `[to confirm]` suffix that a launch check greps for.
- Everything missing is a field in Payload, so adding it later needs no code. **`pnpm launch:check` fails** while any placeholder image, `[to confirm]` string, placeholder handwriting or unconfirmed price is live.
- `docs/06-adding-real-content.md` is the contract for the admin. Every screen, field and check it names (Settings, Home, Proof reel, Consent records, "Price confirmed", the private PDF field) must exist by the end of R7, with its guidance shown as short help text on the field (what size, what ratio, what consent is needed). If you rename something, update that file in the same commit.
- `docs/07-founder-form.md` lists the answers still owed by the founder. Its question numbers map to these fields; don't fill any of them with a guess.

---

# 10 · ZERO BUDGET

Nothing in this build may need a paid plan to work.

| Need | Free route |
|---|---|
| Fonts | Google Fonts through `next/font` (self-hosted) |
| Motion | `motion`, `lenis` (MIT) |
| Icons | `lucide-react` (already installed) |
| WhatsApp | `wa.me` click-to-chat |
| PDF | `pdf-lib` (MIT) |
| Email | Resend free tier (order and invoice emails only) |
| Forms spam | Cloudflare Turnstile (free) |
| Payments | Razorpay has no monthly fee, only a percentage per online payment. "Pay on WhatsApp" costs nothing. |
| Database | Supabase free tier. The existing `/api/health` check, pinged by a free uptime monitor, keeps the project from pausing for inactivity. |

**Hosting is the one open question (to confirm, D-019).** Vercel's free Hobby plan is for non-commercial use, so it can serve previews but not the live shop. Before launch the human picks one: the Hostinger plan already paid for (if it runs Node.js apps), a free tier that allows commercial sites, or Vercel Pro once the first sales cover it. Don't choose for them and don't sign up for anything.

The AI **stops and asks** before anything that costs money, creates an account, or sends a message.

---

# 11 · THE NEVER LIST

Updated 3 Dec 2026 for redesign v2 (`docs/08`, D-045 to D-047): the colours, the glow rule, the handwriting rule and the motion rule changed.

- No `#000000`, no neutral grey, in any declaration, overlays and shadows included.
- No colour outside the eleven tokens of D-045 (and `dusk` for dark-theme cards). No WhatsApp green, no Razorpay blue, no red sale tags.
- No gradient in the layout. No glass cards, no neon. Soft glow exists only inside the hero and Drawing canvases.
- No stickers, ink outlines, hard (offset) shadows, doodles or dotted paper.
- No radius outside `12 / 24 / 999`. No shadow outside the one family.
- No handwriting or script font. The only handwriting is Maimoon's own lettering from her video (D-049).
- No uppercase or letter-spacing on Tamil or Hindi.
- No timer-driven motion except the scroll cue and the hero's one-time lettering reveal with its silk. No autoplay carousel, no marquee, no parallax on text. Pointer-following only inside the hero (tilt, silk) and on the painting board.
- No effect (WebGL, canvas animation) on bag, checkout, order, staff, admin, invoice or policy pages; effects are lazy chunks, never in first-load JS, off for reduced motion, Save-Data and Lite.
- No emoji as icons or section markers. Icons are `lucide-react`, with a text label beside every one.
- No invented number, rating, review, name or "trusted by" row. Null hides the element.
- No stock or AI imagery. No AI-drawn lettering.
- No three identical icon cards in a row, no accent stripe on a card's left edge, no centred-everything layout, no "✨" badges, no purple-to-blue anything.
- No hard-coded UI string, price, phone number or address in a component.
- No inline `style` attributes except the two custom properties the scroll code sets (`--p`, `--x`).
- No bank or UPI details on any page. No personal data in a URL.
- No new npm package without the package check and a `DECISIONS.md` entry. No second PDF library, no second animation library.
- No browser-to-database call. No amount trusted from the browser.

---

# 12 · HOW TO WORK (Karpathy rules, as already in `AGENTS.md`)

1. **Think before coding.** Read the files named in the phase. State your assumptions and the plan in five lines. If two readings of this brief are possible, ask.
2. **Simplicity first.** The least code that passes the phase's checks. Nothing speculative.
3. **Surgical changes.** Touch only what the phase names. Don't tidy neighbouring code.
4. **Goal-driven.** Turn each "Done when" into a test or an eye-check first, then build until it passes.
5. **Small diffs.** One step, one commit, each under about 300 changed lines, each leaving `pnpm check` green. The human reads every diff.
6. **Structure.** Pages only load data and compose. Visual units live in `src/components/<area>/`. Logic, formatting and rules live in `src/lib/` with unit tests. Client components are small leaves. One component per file, about 150 lines at most.
7. **Low autonomy on money.** Phases marked 🔴 (orders, payment, invoice numbers) are reviewed line by line by the human before merge.
8. End every session by updating `PROGRESS.md` and listing anything you could not do.

---

# 13 · PHASES

One phase per session. Each ends with `pnpm check`, an updated `PROGRESS.md`, and a commit.

## R0 · A still mockup first
**Goal:** agree on the look before touching the app.
**Read first:** this file; `docs/mockups/home-v1.html`.
**Build:** `docs/mockups/home-v2.html`, one standalone HTML file with inline CSS and no script: the home page composed at its final state (the finished hero still, the listing with six placeholder cards, the dark slab, the footer), at phone and desktop widths. Then `docs/mockups/invoice-v1.html`: the A4 invoice with the cut line and both labels, with sample data.
**Don't:** build components, add packages, or animate.
**Done when:** both files open from disk; a ruler on screen shows only the three radii; a colour picker finds only the ten tokens; the human has approved or marked up both.

## R1 · Tokens, type, shell
**Build:** the ten colour tokens and three radii in `globals.css` (replace shadcn's defaults; map shadcn's names onto them); the grain tile; Anek through `next/font` for three scripts; the `[lang]` routing and copy files; header, footer, language switch; both coming-soon pages; the placeholder component; the `Settings` global (WhatsApp number, seller name and address, `gstEnabled`). Record D-014 to D-021.
**Done when:** `/en`, `/ta`, `/hi` render the shell; a Tamil label twice as long as the English one breaks nothing; no raw hex outside `globals.css` (a lint rule or a grep test proves it); Lighthouse accessibility is 100 on the shell.

## R2 · The handwriting hero
**Build:** the recorder at `/tools/handwriting`, the `Handwriting` global, the placeholder recording (the human writes it), the replay canvas, the build-time still, Lite mode and the `?lite` switch. Unit-test the pure parts: path length, progress-to-point mapping, simplification.
**Done when:** the six checks in section 14 that concern the hero pass on a real mid-range Android phone, not only in desktop dev tools; the hero adds under 20 KB of JavaScript (gzipped) to the home page; LCP on a throttled 4G profile is under 2.5 s.

## R3 · The listing and product pages
**Build:** the tabs, the card, the grid, `/workbooks`, `/courses`, the product page with the buy box, pickers, batch picker and the phone bottom bar; the nullable proof fields; the 308 from `/shop/[slug]`. Extend the Products collection only as far as these fields need.
**Done when:** tabs work by keyboard; a product with null rating and null student count shows neither and leaves no gap; every card and the product page hold in Tamil at 360px wide.

## R4 · Home sections and scroll motion
**Build:** the proof reel, the promise with word reveal, the stacking cards, featured offer, stories slab, before/after wall, teacher, "perfect for", free sheet, FAQ. Add `motion` and `lenis` after the package check.
**Done when:** the motion checks in section 14 pass; with Lite mode forced, the page is complete and still; scrolling the whole home page on the test phone drops no more than a few frames (record a performance trace and say what it showed).

## R5 · Bag, checkout and the two payment paths 🔴
**Build:** bag drawer and page, checkout form with zod validation on the server, the Orders collection and states, order codes, the order page, the Razorpay path (test keys), the WhatsApp path, the click-to-chat message builder (unit-tested for encoding in three languages and for carrying no personal data), the admin actions "Mark as paid (UPI)" and "Mark as shipped", the email to the founder.
**Don't:** go live with real keys; show UPI or bank details anywhere.
**Done when:** an end-to-end test covers both paths; a tampered amount is rejected; a replayed webhook fulfils once; "Mark as paid" refuses a wrong amount and a non-staff user; the WhatsApp link opens the app from a phone with the right message.

## R6 · Invoice and labels 🔴
**Build:** the invoice number counter, the PDF, the private storage, the customer link, the three admin buttons, the `gstEnabled` fields (hidden while off).
**Done when:** two simultaneous payments get consecutive, different numbers (test); printed on A4 at 100%, the cut line is at 197 mm and each label measures 88 × 76 mm with a ruler; a 5-line address fits the TO box; a PDF-only order has no labels.

## R7 · Content pages
**Build:** Student Results, About, Blog, Contact (Turnstile), policy pages, the help text on admin fields from `docs/06`.
**Done when:** a testimonial without a consent record can't be published; every page exists in three languages or falls back to English with the `lang` attribute set correctly.

## R8 · Quality gate
**Build nothing new.** Run the never list as a checklist against the code. Run an accessibility pass (keyboard only, 200% zoom, screen reader on the listing and checkout). Test on a real cheap Android phone and an iPhone. Write `pnpm launch:check`.
**Done when:** every line of sections 11 and 14 is answered in writing, and the self-check in section 15 is filled in.

---

# 14 · ACCEPTANCE (by eye, a minute each)

1. Load the home page and don't scroll. Blank ruled paper, the header, and a small cue. Nothing else moves.
2. Scroll slowly. The name is written in cursive in the order a hand would write it, thicker where the pen pressed. Stop: the pen stops. Scroll up: it un-writes. The newest stroke is faintly blue.
3. Keep scrolling. The line, then the buttons, arrive; the hero lets go; the page never jumps.
4. Scroll the proof reel and stop. Both rows stop with the page and run in opposite directions.
5. Read the promise paragraph as it comes up. Words resolve in reading order and the paragraph doesn't change height.
6. Switch the listing tabs with the mouse, then with the arrow keys. The pill slides, the counts are true, the cards change.
7. Put a product with no rating next to one with a rating. One shows proof, the other shows nothing, and both cards are the same height.
8. Switch to Tamil. No clipped label, no uppercase Tamil, nothing overlapping at 360px.
9. Place a test order by each payment path on a phone. WhatsApp opens with the order code, items and total, and no address.
10. Print an invoice on A4. Cut along the line. Two labels come off, each the size of a courier label, and the TO label is readable from arm's length.
11. Turn on reduced motion and reload. The whole page is composed and still, with the name already written.
12. Sample ten random colours from a screenshot. Each one is a token.

---

# 15 · SELF-CHECK (end every phase with this, as a short list)

- Anything in this brief you could not build, and what you did instead
- Any number you changed, and why
- Any package added, with its package-check result
- Whether the handwriting is replayed from recorded strokes, and whether the placeholder recording is still in use
- Whether any motion runs on a timer
- The smallest and largest radius in the code, and every colour not in the ten tokens
- Every string still marked `[to confirm]` and every placeholder image still live
- Whether any personal data can appear in a URL
- What you tested on a real phone, and what you only tested on desktop
- What the human must do next
