# Passion Scribbles: redesign v2 prompt (living lettering, silk and fluid)

Written 3 Dec 2026 from the owner's brief and answers. Use it as the brief for the prototype, and later for phase R9. It works inside `AGENTS.md`; where it changes an earlier decision, that is recorded in `DECISIONS.md` before any code changes.

---

## 1 · Role and goal

You are the senior front-end engineer and art director of passionscribbles.com, a working e-commerce site (Next.js 16, Payload 3, Postgres on Supabase, Razorpay, Pay on WhatsApp). Redesign how the public site **looks and moves** so it feels colourful, expressive and hand-made. Keep every working flow exactly as it is.

The new site must:
1. Follow the **page structure and feel** of https://funwithdrawing.com (section order, rhythm, generous artwork, friendly clarity), with **our own** words, artwork, type and colours. Never copy its artwork, copy, logo or exact visual identity.
2. Use **only the colour palette** of https://aravindsworkspace.com (section 4). Not its fonts, sticker outlines, hard shadows or dotted paper.
3. Bring the founder's calligraphy to life: the **"Passion Scribbles" lettering from her video writes itself** in the hero, in her real stroke order and pace, then lifts gently in 3D.
4. Add two WebGL effects, each only in its own section: **silk threads** in the hero (the feel of https://weavesilk.com) and **paint fluid** in the Drawing section (the feel of https://paveldogreat.github.io/WebGL-Fluid-Simulation/).
5. Stay **fast**: no lag, quick first paint, nothing that slows or blocks shopping, checkout or payment.

## 2 · What must not change

- The bag, checkout, Razorpay, Pay on WhatsApp, order page, invoice and labels, find-my-order, contact form, emails, admin, staff actions, state machine, prices, webhooks and every security rule in `AGENTS.md`.
- **No effects** on `/bag`, `/checkout`, `/order/*`, `/staff/*`, `/admin`, invoice or policy pages. Those pages get the new colours only, calm and plain.
- URLs, `/en` `/ta` `/hi` routing, copy files, Payload content, `[to confirm]` placeholders, the consent rule for testimonials.
- No invented numbers, ratings, reviews, names or claims. No stock or AI imagery. No bank or UPI details.
- All existing unit, integration and Playwright tests stay green. The performance budget in `AGENTS.md` still applies.

## 3 · The owner's decisions (3 Dec 2026)

| Topic | Decision |
|---|---|
| Layout | funwithdrawing's structure and feel, our own look |
| Style | Clean, soft, rounded layout painted in aravindsworkspace's colours. No ink outlines, hard shadows or dotted paper |
| Writing | Animated 3D lettering traced from her video; the video stays a source file, not shown |
| Effects | Silk in the hero, fluid in the Drawing section |
| Hero ground | Deep night hero, cream and colourful page below (dark-then-light rhythm) |
| Lettering look | Cream ink on night, slight 3D lift and soft shadow, gentle tilt with the pointer |
| Phones | Lighter but still interactive (touch draws silk and paints fluid at lower resolution); slow phones and reduce-motion get the finished lettering as a still |
| Header | MP Tutoring Academy and Modern Kannamma as brand pills beside the Passion Scribbles name |
| New offering | Drawing courses join workbooks and handwriting courses |
| Mockup | A working prototype page, built outside the live site, for approval before any change to the real site |

## 4 · Colour tokens (from aravindsworkspace.com, read from its CSS)

| Token | Hex | Role |
|---|---|---|
| `cream` | `#FFF7EC` | page ground below the hero |
| `paper` | `#FFFFFF` | cards and raised panels |
| `ink` | `#15120E` | body text, headings on light |
| `ink-2` | `#4A4339` | secondary text on light |
| `night` | `#0E0B1F` | hero ground, footer, dark bands |
| `sun` | `#FFC928` | primary button, highlights, silk |
| `coral` | `#FF5A3C` | accents, sale-free badges, silk |
| `blue` | `#2F5BFF` | links, active tab, MP Tutoring Academy pill, silk |
| `mint` | `#1FC79A` | success, drawing accents, silk |
| `lilac` | `#B9A6FF` | Drawing section ground, Modern Kannamma pill (with `coral` text check) |
| `blush` | `#FFD3C9` | soft panels |

Rules:
- Text contrast at least 4.5:1. `ink` on `sun`, `mint`, `lilac`, `blush`, `cream`; `cream` or `paper` on `night` and `blue`. Never white text on `sun` or `mint`.
- No gradients in the layout (soft glows exist only inside the WebGL canvases). No WhatsApp green: the WhatsApp button is the primary button with the WhatsApp glyph.
- Dark theme: the page below the hero turns `night`, cards `#1A1630`, text `cream`; the palette colours stay.
- These tokens replace the ten R1 tokens (D-014). Update `globals.css`, the shadcn mapping and the no-raw-colours test in the same step.

## 5 · Type

Keep **Anek** (Latin, Tamil, Devanagari) through `next/font`, so all three languages match. Display at weight 800 using Anek's width axis (expanded) for big headings; body 400 or 500. No new font package. The only handwriting on the site is Maimoon's own lettering.

## 6 · Page structure (home), funwithdrawing's rhythm, our content

1. **Header**: a floating rounded bar. The "Passion Scribbles" wordmark, then two small brand pills, **MP Tutoring Academy** (blue) and **Modern Kannamma** (lilac), linking to their coming-soon pages. Then Workbooks, Courses, Drawing, Student Results, About, Blog, Contact, the language switch, and the bag with its count. On phones: wordmark, bag and menu; the sheet lists the brands first.
2. **Hero, night ground**: the living lettering (section 7) large and centred, silk threads around it (section 8). Under it: one line from Home → promise, two buttons (See the workbooks, Find a class), and a small rating or student-count row **only if real numbers exist**. A real `<h1>Passion Scribbles</h1>` stays in the page for screen readers and search.
3. **Art reel**: one row of rounded artwork tiles (student handwriting and drawings), scrolling sideways with scroll, placeholders until real photos with consent exist.
4. **"Here to help"**: heading, a short paragraph, numbered promises, a large rounded photo.
5. **Listing**: tabs **Workbooks · Courses · Drawing** with real counts; clean rounded cards (cover 4:3, badge, title, two or three facts, price).
6. **Drawing band, lilac**: heading, three steps of a drawing class, and the fluid canvas where visitors paint (section 9).
7. **Student stories**: real testimonials with consent only, placeholders until then.
8. **Before and after** wall.
9. **You'll learn from Maimoon**: portrait, short story, "Read her story".
10. **Three brands** band.
11. **FAQ**, then **footer** on night.

Other pages get the new tokens, type and card style without effects.

## 7 · The living lettering (from the founder's video)

Source: `WhatsApp Video 2026-11-24 at 20.04.41.mp4`, 65 s, 1620×2160, HEVC, 60 fps, recorded in Procreate with the app's menus visible. It shows Maimoon writing "Passion Scribbles" in calligraphy with a soft drop shadow.

Build step (offline, a script in `scripts/`, never in the browser):
1. With ffmpeg (already installed on this computer), find the canvas rectangle (the light area without menus) and crop to it.
2. Use the last frame as the **final lettering**. Separate ink from paper by luminance, dropping the drop shadow.
3. Build a **time map**: for every ink pixel, record the first frame at which it turned dark. Normalise to 0–1 and store it as an 8-bit greyscale image. This keeps her real stroke order and pace. Skip frames where the hand or menus cover the canvas, and smooth the map so the reveal looks continuous.
4. Export three small files: `lettering-alpha.webp` (ink coverage), `lettering-time.webp` (reveal order), `lettering-still.webp` (finished cream-on-night still for no-WebGL and reduce-motion). Target under 150 KB together, about 1600 px wide.

Runtime (one small WebGL shader, no three.js):
- A pixel shows when `time ≤ progress`. Progress runs from 0 to 1 over about 6–8 s (her pace, sped up), easing near the end, once per visit. A soft fade at the reveal edge looks like wet ink.
- **3D lift**: derive a normal from the blurred alpha and light it from the top left, with a soft offset shadow. A gentle tilt follows the pointer or the device angle, at most ±6°.
- The cream ink colour comes from the tokens.
- The finished still is the LCP image, painted before any JavaScript, so the first paint is instant. The canvas fades in over it only once it is ready.

## 8 · Silk threads (hero)

- Our own implementation, inspired by weavesilk's feel; don't copy its code or interface.
- Thin glowing threads with additive blending on night, coloured from `sun`, `coral`, `blue`, `mint`, `lilac`.
- While the lettering writes, threads trail from the pen tip (the newest revealed pixels). Afterwards they drift slowly, and the pointer or touch draws new threads with mirror symmetry (4–6 fold) around the lettering.
- Each thread fades out; there's a hard cap on live threads (desktop about 600 segments, phones about 200).
- It never covers the buttons and stops when the hero leaves the screen.

## 9 · Paint fluid (Drawing section)

- Based on Pavel Dobryakov's WebGL-Fluid-Simulation (check its licence first; reuse only if it is MIT or similar, credit it in the file header and in `DECISIONS.md`), cut down to what we need: dye and velocity, no extra effects that cost much.
- Splats in the palette colours follow the pointer or finger. A gentle idle splat starts it when the section scrolls into view.
- Simulation at 128 px (phones 64), dye at 512 (phones 256), with a cap on device pixel ratio.
- It runs only while visible, pauses after 8 s with no input, and adds an "Paint again" button.

## 10 · Speed and safety budget (non-negotiable)

- The effects code is **not** in first-load JS. Each effect is a separate chunk, loaded with a dynamic import after the page is interactive and idle, only when its section is near the screen. First-load JS stays under 170 KB compressed; each effect chunk under 40 KB compressed; lettering images under 150 KB.
- Lighthouse mobile Performance at least 90 on `/en`, `/ta`, `/hi`; LCP under 2.5 s on a mid phone; CLS 0; total blocking time under 200 ms.
- **Quality governor** (shared, unit-tested): measure frame time. If it averages over 24 ms for 2 s, halve the resolution and thread count. If it's still slow, stop the effect and leave the still lettering. Cap device pixel ratio at 1.5 (1 on phones).
- Effects off for `prefers-reduced-motion`, Save-Data, Lite mode (D-024), no WebGL, a hidden tab, or offscreen. Everything still looks finished without them.
- Canvases are `aria-hidden`, never steal focus, and never block a click on a link or button.
- No new npm package unless it passes the AGENTS.md package check and the owner says yes. The plan is plain WebGL with no library.

## 11 · Data change

- Courses get a `subject` field (`handwriting` | `drawing` | `other`, default `handwriting`), with its migration, and the listing gains a Drawing tab. It's added the same way as R3's fields, with tests.

## 12 · Deliverables, in order

1. **Prototype (for approval)**: one standalone page outside the live site (`docs/prototypes/redesign-v2/`, published as a private artifact). It shows the header, the night hero with the real lettering animation and silk, one listing row, the lilac Drawing band with live fluid, and the footer, at desktop and phone widths, in the new colours. The lettering assets come from the real video. Include an on-screen frame-rate readout and a "low power" toggle so the owner can judge speed. **Stop and get approval.**
2. After approval, phase **R9**, one commit per step, each with its checks:
   1. `DECISIONS.md`: new palette (replaces D-014's colours), effects and 3D (replaces D-020's postponement for these two effects only, plain WebGL), header brand pills (replaces part of D-015). Update the never list in `docs/05` to match.
   2. Tokens, dark theme, no-raw-colours test.
   3. Header with brand pills.
   4. Buttons, cards, tabs, badges in the clean rounded style.
   5. Lettering asset script and the static still (LCP), with tests for the time-map maths.
   6. Lettering shader and the quality governor (unit tests), loaded lazily.
   7. Silk effect, loaded lazily.
   8. Fluid effect in the Drawing band, loaded lazily, with its licence recorded.
   9. Courses `subject` field, its migration, and the Drawing tab.
   10. Home sections in the new order; other pages restyled without effects.
   11. Checks: bundle report, Lighthouse in three languages, Tamil at 360 px, keyboard and screen reader, 200% zoom, reduced-motion and Lite, a real Android phone, and the full CI suite including the payment tests.
3. Then the storage phase (images and video uploads that persist) and the owner's image and video guide.

## 13 · Done when

- The owner approves the prototype, then R9 ships with every check above passing.
- A visitor sees her lettering write itself within a second of load on a mid phone, with silk around it, and can paint in the Drawing band. On a slow phone or with reduced motion, they see the finished lettering immediately and nothing lags.
- Every buy, enrol, pay, invoice and order flow behaves exactly as before, proven by the existing tests.
