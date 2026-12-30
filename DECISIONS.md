# DECISIONS.md

Every decision that shapes the site, with the reason and what we didn't choose. Add new entries at the top. Never delete an entry; if a decision changes, add a new one that says "replaces D-00X".

Format:

```
## D-00X · Title · YYYY-MM-DD
Decided: …
Why: …
Not chosen: …
Who: (user / founder / AI proposal approved by user)
```

---

## D-070 · Speed: what every page stopped downloading · 2026-12-30
Decided: (1) Payload's `Critical-CH` colour-scheme headers go only to /admin; on every other page they made Chrome drop its first request and send it again. (2) The bag cookie is checked by hand in the browser instead of with zod (90 KB); the same tests pass, and the server still checks every checkout with zod. (3) In the language switch, the other languages' letters use the device's own font, and Hindi pages list their own font before the Tamil one. (4) Lenis (smooth wheel scrolling) starts only with a mouse or trackpad. (5) The font file with ₹ is no longer preloaded; it loads when used.
Why: docs/10 step 9. /en, phone, before → after: first-load JS 250 → 161 KB (budget 170), fonts 380 → 79 KB, whole page 1,116 → 712 KB; Lighthouse mobile on the local production build, same evening: simulated 90, 92 → 95, 94; real throttling 70, 86, 90, 90 → 86, 92, 97, 97; LCP 2.6 → 1.9 s. Response headers were compared on 11 addresses: only the colour-scheme hints and the font preload differ, and /admin is unchanged.
Not chosen: zod's smaller build (still more than the six lines it replaces); cutting the lettering picture (30 KB, not what holds the page up); dropping the wallpaper or the moving columns (hiding them changed nothing that could be measured).
Who: user (docs/10: 90 or more, never below the baseline); the details AI

## D-069 · Four short silent clips of Maimoon writing · 2026-12-30
Decided: The home page gets "Watch Maimoon write", just before the teacher section: four clips of 6 to 7 seconds from the founder's own videos ("Wisdom", "Awesome", "The road you fear to take…", brush lettering), 640 × 480, about 1 MB together, cut to the paper so captions and logos fall outside, sped up (the page says so), no sound, hidden data removed (`scripts/clips/build-clips.py`). The picture is the finished writing (about 13 KB each). A clip's file loads when its turn comes; they play one at a time, once each, only in view, and never in Lite mode or with reduced motion. Files are in the repo: no faces, no students, no names but hers.
Why: docs/10 step 8. One at a time keeps to one moving thing on the screen and saves data on phones; 640 px is enough for cards at most 390 px wide.
Not chosen: clips of students writing (children's faces, and no consent records yet); drawing clips (every one in the folder shows a client, a brand's photo or a poster); the clip of her notebooks, filmed over 18 years (three times the size, and it shows pages, not writing); loops and a play button.
Who: user (docs/10: 4 to 6 clips, writing and drawing); the choice of clips AI, for the owner to check

## D-068 · Workbook covers, and a coloured title where there is none · 2026-12-30
Decided: Four workbooks have their cover in admin, matched by the owner: "Handwriting Workbook" on English Handwriting, the red print, cursive and calligraphy cover on Kids Handwriting and Hand-Lettering, the purple cover on Tamil Handwriting, "English-Vinglish" on Phonics Launchpad. Each is the founder's own photo or file, straightened, set whole on a coloured 4:3 sheet, with the phone, email and social line blurred. A workbook or course without a picture shows its title on a brand colour with Maimoon's pen stroke, instead of the box "Workbook cover · 4:3"; the small box beside the price and the empty sample pages are left out.
Why: The label was a note to staff, on a live shop (docs/10: real pictures instead of placeholders).
Not chosen: a painting in the cover's place (it could be taken for the product); the AI-made posters that show the covers.
Who: user (docs/10; the matches, 30 Dec 2026); the details AI

## D-067 · Photos on the two brand pages, without other people's faces · 2026-12-30
Decided: MP Tutoring Academy and Modern Kannamma each show three photos from the founder's own folder as taped prints, like Art & Gifts. They are files in the repo (400 KB), cut close: hands, a dress, a sewing machine, workbooks, a desk. The contact line on one workbook is blurred.
Why: The owner asked for a few photos on each page (docs/10). The event photos show women and children; the consent the owner told us about covers students' parents, not them. The repo is public, so nothing that may have to be taken down goes in it.
Not chosen: photos with faces (they need those people's yes, and then belong in storage); the MP crest (logos wait for the owner's approval); a picture field for these pages in admin (a migration for six fixed pictures).
Who: user (docs/10); the details AI

## D-066 · Pictures: one private bucket, and the consent rule on the file itself · 2026-12-30
Decided: Uploaded pictures go to one private Supabase Storage bucket, `site-pictures`, through Payload's S3 adapter; every file is served by our own /api/media/file address, where the Media access rule decides (`src/access/media.ts`). Each upload must say whose picture it is. "Ours" is public. "A student's or client's" is closed to visitors unless a published testimonial or a hero column uses it with a consent record that covers it, worked out on every read, so a withdrawal closes the file at once. A picture marked "ours" but used as a student's still needs the consent; only the owner can turn "student's" into "ours". Uploads: JPG, PNG or WebP, 4 MB, saved again as WebP at 1600 px at most with an 800 px copy, which drops location data. Owner and editors only. Students' pictures use the 800 px copy directly, not Next.js's resized copies, which are kept for 4 hours or more; browsers may keep a picture for an hour.
Why: Until now anyone with a file's address could open it, consent or not (follow-up from R10). Linking the consent stays in one place.
Not chosen: a public bucket for images (docs/01 and docs/02; replaced by this), because a public link can't be closed by a withdrawn consent; a second consent link on the picture itself; uploads straight from the browser to storage (they would skip the re-saving). SVG and PDF are refused: the logo must be PNG or WebP, and the free practice sheet waits for the private files step (sending it isn't built yet either).
Package: `@payloadcms/storage-s3` 3.93.0 (exact; MIT; Payload's own repository; about 580,000 downloads a week on 29 Dec 2026). It adds two hidden columns to the pictures table (`prefix`, `_objectkey`), kept with or without the keys (`alwaysInsertFields`) so every environment has the same tables.
Who: user (R11 step 6 plan); the details AI

## D-065 · The Art & Gifts gallery · 2026-12-30
Decided: A new page, /art-and-gifts, in the three languages, linked in the menu and the footer. It shows 24 of Maimoon's own pieces (10 paintings and drawings, 9 lettering pieces, 5 framed verses) as paper prints taped to a wall, with no prices. Each has an "Ask on WhatsApp" button that opens a message naming only the piece; the number comes from admin → Settings, and without one the buttons and the sentence about WhatsApp are not shown. A tap opens a larger view with the browser's own popover, so the page adds no JavaScript. The pictures are files in the repo (2 MB, `scripts/gallery/build-gallery.py`), straightened and with grey phone light evened out; the titles are in the copy files.
Why: The owner said yes to a gallery with WhatsApp buttons and no prices (docs/10).
Not chosen: a collection in admin (a database migration for 24 fixed pictures; worth it when Maimoon wants to add pieces herself); filters or tabs (three headings are enough for 24). Left out: pictures with customers' names on them (85, 604 to 610, 621, 829), a child (901), client portraits (900, 902; they wait for storage), another writer's poem (856), song lyrics (907), a person's notebook (814, 854), room pictures that look like stock templates (898, 904 to 906), stickers (waiting for the owner's answer).
Who: user (docs/10); the details AI

## D-064 · No "[to confirm]" on public pages: real information or nothing · 2026-12-30 · amends D-056 and D-058 (3)
Decided: A visitor never sees a "[to confirm]" label. A fact nobody has given yet (pages, style, ages, class mode, area, story) is left out, and a section with nothing real in it (stories, students' work, reviews, FAQ, "What's inside", "Who it's for") is not shown until admin has something. A price that isn't ticked **Price confirmed** says "Price may change"; a course without a fee says "Ask us for the fee". An unpublished policy says "This page is being written." The sister brands use the standard sentence from the founder's brief until admin has one. The three drawing-course steps are hidden: they were our samples, and "Finish a picture every class" is a promise only the founder can make. Until her portrait is uploaded, her own painting stands in its place, marked "By Maimoon". Prices, totals and the consent rule are unchanged.
Why: The owner asked for it (docs/10 step 4). Labels and empty boxes make a live shop look unfinished, and taking a label off a guess would turn it into a claim.
Not chosen: keeping sample text without its label; hiding unconfirmed prices (the workbooks could not be sold); removing the workbook cover boxes now (real covers come in step 7).
Who: user (docs/10, 30 Dec 2026); the details AI

## D-063 · Her paintings and pen strokes as page decoration · 2026-12-30
Decided: Section headings on the home page, About and Student Results are underlined with the long tail of Maimoon's own "Scribbles" (one 1 KB mask, coloured by the palette). Her lovebirds, sunflowers, heart flowers and leaf sprig, cut from paintings 797, 798, 804 and 806 by `scripts/accents/build-accents.py`, sit beside four home sections in their real colours. The three reasons are sun, blush and lilac cards. All of it is still, hidden from screen readers and loaded only when near the screen (about 150 KB together).
Why: The owner found the site too formal and asked for her hand-drawn marks as accents.
Not chosen: moving accents (one heavy effect per screen, and the lettering is it); drawn dividers between every section (too busy); the words on those paintings.
Who: user (docs/10); the details AI

## D-062 · A light and dark switch on every page · 2026-12-30 · replaces D-053 (3)
Decided: A sun/moon button in the header, on phones too, switches the whole customer site between the light and the dark theme. Until a visitor presses it, the site follows their device, as before. The choice is kept in the browser only (`localStorage`, key `ps-theme`; no cookie, nothing sent to us). A tiny head script sets `<html data-theme>` before first paint, next to D-024's motion script, so the page never flashes the wrong theme. Printing always uses the light theme. The admin area keeps Payload's own theme setting.
Why: The owner asked for both themes across the whole website.
Not chosen: a three-way switch with "follow device" (one more thing to explain; clearing the browser's data brings it back); a cookie (the server would have to render each page twice); dark only by device (no choice for the visitor).
Who: user (30 Dec 2026); the details AI

## D-061 · A light, painted top section · 2026-12-30 · amends D-047, D-049 and D-055
Decided: The home page's top section is a pale sunny yellow (dusk in the dark theme) instead of night. The "Passion Scribbles" lettering is still Maimoon's own from her video, now filled with torn patches of the five palette colours and an ink edge, after her own painting "Art is my voice". Her butterfly, sunflower, daisies, ladybird and flowers, cut from her paintings, sit round it in their real colours. The writing effect paints the same colours in her stroke order. The two moving columns show twelve of her own lettering pieces and drawings, each marked "By Maimoon", until admin → Home page has at least four pictures for a column; then the admin pictures take over. All files are made by `scripts/hero/build-hero-art.py`; her originals stay outside the repo.
Why: The owner asked for a lighter, colourful, creative section full of passion. Her own art says that better than any effect, and it replaces the grey placeholder boxes.
Not chosen: gradients or generated art; a new lettering font; pictures with phone numbers, handles or other people's names on them (84, 86, 814); storing her art in the database now (that waits for the storage step, and changes shared content).
Who: user (30 Dec 2026); the details AI

## D-060 · Which skills are installed, and what was left out · 2026-12-30
Decided: Eleven skills, text files only, in `.claude/skills/` for this project: `no-ai-design-slop`, `audit-ai-design-slop`, `emil-design-eng`, `build-awwwards-quality-sites` (copied from the insifo project); `ponytail`, `ponytail-review`, `ponytail-audit` (DietrichGebert/ponytail 5.4.0, c018488); `diagnosing-bugs`, `grilling`, `grill-me`, `handoff` (mattpocock/skills, 558baad). `AGENTS.md` wins wherever a skill disagrees with it (for example GSAP, Three.js or generated pictures in `build-awwwards-quality-sites`).
Why: The owner said yes to Ponytail and a few of Matt Pocock's skills after a read of their code. The rules are plain text and need no plugin.
Not chosen: Ponytail as a plugin: its hooks run at every session start and every message, its board reads past Claude sessions, writes cost and token files outside the project and can post them to a web address; `ponytail-task-to-pr` and Matt's `pr` and `implement` flows (they push to GitHub, which only the human does here); Archify.
Who: user (docs/10, 30 Dec 2026); the selection AI

## D-059 · The wallpaper comes from Maimoon's paintings · 2026-12-30
Decided: One seamless tile (640 CSS px, 34 KB) of 21 different motifs cut from her paintings 848, 803, 796 and 820 by `scripts/wallpaper/build-wallpaper.py`, each flattened to one palette colour, with her pen lines left see-through, so the same file works on light and dark. It sits still behind the page at 20% strength (17% in dark) and drifts up 320 px over the whole page through a CSS scroll timeline; no JavaScript. Still in Lite mode, under reduced motion and in browsers without scroll timelines. Home page only until the owner approves it; never on bag, checkout, order, invoice or admin pages.
Why: The owner found the site formal and asked for something like a WhatsApp chat wallpaper, from her own artwork, that stays fast.
Not chosen: the blue butterfly on 820 (it looks like a bought sticker, not her drawing; her own butterfly from 803 is used); the words on 848 (spelling); one file per colour as CSS masks (more requests); a JavaScript parallax.
Who: user (idea and artwork, docs/10); details AI, waiting for the owner's look

## D-058 · Small R10 layout choices · 2026-12-06
Decided: (1) Every hero column picture loads lazily; only the lettering is preloaded. (2) The star badge needs real reviews on the page as well as both numbers; with placeholders there is no badge. (3) /student-results shows the reviews section only once real reviews exist (as it already does for stories); the home page shows placeholders. (4) The works gallery shows up to nine per tab on home and all of them on /student-results, where the course filter applies to works but not to reviews (reviews have no course). (5) On phones the reviews show three, then "Show more"; a quote over about 240 characters starts clamped to six lines with "Read more". (6) The FAQ's FAQPage structured data lists only questions from admin, never the placeholder.
Why: (1) keeps the lettering the page's first and only early image (the R9 performance lesson). (2)–(3) a rating beside empty boxes would look made up. (4)–(6) short pages on phones; search engines must only see real answers.
Not chosen: eager loading of the first two column pictures (in the plan); a badge from numbers alone; filtering reviews by course.
Who: AI, within the approved R10 plan

## D-057 · Home R10 details · 2026-12-06
Decided: (1) The proof reel leaves the home page (the hero's handwriting column replaces it); its admin field stays until a later migration. (2) /student-results uses the same flip cards, works gallery and reviews. (3) Headings: "Meet a few of our students", "Our students' work", "What parents say", "Questions, answered". (4) A student's hero image saved without a consent record is hidden on the site, not refused in admin.
Why: (1)–(3) the owner's answers (6 Dec 2026). (4) only the owner may link a consent record (D-042), so an editor must be able to upload first; the page shows nothing until the owner links consent.
Not chosen: keeping the reel; a home-only change; refusing the save.
Who: user ((1)–(3)); AI, approved with the R10 plan ((4))

## D-056 · Reviews, student works and flip cards live in Testimonials · 2026-12-06
Decided: Testimonials gains the kinds `review` (a real Google or WhatsApp review, typed in admin) and `work` (one picture of a child's handwriting or drawing), and the fields `work`, `subject`, `source`, `stars`, `reviewedOn` and `sourceLink`. Every kind needs a consent record to be published and is checked again at read time (D-042). Flip cards show the child's work on the front and the parent's words on the back, never a child's photo. The star badge ("4.9 from 120 reviews") shows only when the owner types both real numbers in admin → Home page; it is never computed from our entries.
Why: The owner's answers (6 Dec 2026): reviews with consent always, no child photos, stars only from real numbers. One collection keeps one consent rule for everything a child or parent shares.
Not chosen: a separate Reviews collection; a live Google reviews feed (needs an account and an API key); counting our own entries as a rating.
Who: user (answers, 6 Dec 2026); data shape AI, approved with the R10 plan

## D-055 · Hero with moving image columns; the silk goes · 2026-12-06 · amends D-047 and D-049
Decided: The night hero gets two columns of images that drift slowly in opposite directions (left: handwriting, drifting up; right: drawings, drifting down), with the lettering writing itself between them. On phones they become a sliding row above and a row below the lettering. CSS animation only; paused on hover, keyboard focus and off screen; still under Lite mode or reduced motion. Images come from admin → Home page, each marked as Maimoon's own or a student's (a student's needs a website consent record). The silk threads are removed.
Why: The owner asked for the moving-columns pattern she liked on funwithdrawing.com (6 Dec 2026), in our own look. One heavy effect per screen: with moving columns and the writing, the silk was too much and cost phone time.
Not chosen: copying that site's layout, colours or copy; the founder's real video in the middle; hiding the images on phones; a JavaScript animation loop.
Who: user (6 Dec 2026)

## D-054 · Small R9 layout choices · 2026-12-03
Decided: (1) The header shows its full link row only from 1440 px wide; below that the links sit in the menu, and the brand pills get their own row on phones. (2) The About page uses the home page's three-brands band, so the brand colours and lines live in one place. (3) In Lite mode the painting board still works: strokes appear at once and "Let it paint" fills the board in one go.
Why: (1) the links plus the two brand pills wrapped onto two lines at 1280 px in English and at 1440 px in Tamil; (2) one component instead of two lists that could drift apart; (3) the board is the band's whole point, and instant strokes cost almost nothing on a weak phone.
Not chosen: shrinking the link text to fit; hiding the brand pills on phones; a still picture in place of the board in Lite.
Who: AI, within the approved R9 plan; the user may change any of them

## D-053 · R9 defaults taken while the human was away · 2026-12-03
Decided: (1) Lite mode keeps D-024's rule unchanged: a touch device with 4 or fewer cores, 2 GB or less memory, Save-Data, reduced motion or `?lite=1` gets the finished lettering as a still, no silk and a board that paints at once. (2) "Drawing" in the header goes to `/[lang]/courses?subject=drawing`, the Courses page showing only drawing courses. (3) The dark theme follows the device setting (`prefers-color-scheme`); the site has no switch.
Why: The human approved the R9 plan ("go ahead with the R9 plan", 3 Dec 2026) without answering these three questions and asked for the recommended option in each. Keeping D-024 is the safer choice for speed; it can be loosened later with real-phone numbers.
Not chosen: loosening Lite for mid phones (the owner's "lighter but still interactive" in docs/08 §3 is still possible: phones that aren't Lite get the lighter level); a separate /drawing page; a theme switch.
Who: AI recommendation, taken on the user's instruction; the user may change any of the three

## D-052 · Courses have a subject · 2026-12-03
Decided: Courses gain `subject` (`handwriting` | `drawing` | `other`, default `handwriting`) through one migration. The listing gets a third tab, Drawing, with real counts; the Courses tab shows the other subjects.
Why: docs/08 §11; drawing courses join workbooks and handwriting courses (owner, 3 Dec 2026).
Not chosen: a separate Drawing collection; tags.
Who: user (docs/08 decisions, 3 Dec 2026)

## D-051 · Painting board paintings and their sources · 2026-12-03
Decided: The board's hidden paintings are four public-domain works from the museums' own open-access images, cropped to 4:3 and saved as 480 × 360 WebP by `scripts/paintings/prepare-paintings.mjs`: Vincent van Gogh, *Wheat Field with Cypresses*, 1889 (The Met, 436535, CC0); Vincent van Gogh, *Self-Portrait with a Straw Hat*, 1887 (The Met, 436532, CC0); Johannes Vermeer, *The Milkmaid*, about 1660 (Rijksmuseum, SK-A-2344, CC0); Katsushika Hokusai, *The Great Wave off Kanagawa*, about 1830–32 (The Met, 45434, CC0). The board shows a credit line for the painting in use; `public/paintings/credits.json` keeps the source links.
Why: CC0 needs no credit, but naming the artist and museum is honest and teaches. These four have strong, readable brush directions and colours.
Not chosen: copyrighted or modern works; AI images; downloading at runtime from the museums.
Who: user (approved in the prototype, 3 Dec 2026)

## D-050 · The Drawing band is a painting board, not a fluid · 2026-12-03 · changes docs/08 §9
Decided: The lilac Drawing band holds a painting board (Canvas 2D): a visitor scribbles and tapered brush strokes appear that follow a hidden painting's brush directions and colours, finer where the board is painted again. Buttons: Next painting, Let it paint, Clear. Our own code; no fluid simulation and no third-party code.
Why: The owner preferred it in the prototype (3 Dec 2026): it teaches drawing, every visitor makes something beautiful, and it is lighter than a fluid.
Not chosen: the WebGL fluid from docs/08 §9 (and with it any reuse of Pavel Dobryakov's code).
Who: user (prototype approval, 3 Dec 2026)

## D-049 · The hero lettering comes from the founder's video · 2026-12-03 · supersedes D-023/D-024's recorded strokes for the hero
Decided: The hero shows "Passion Scribbles" in Maimoon's own calligraphy from her Procreate screen recording (`WhatsApp Video 2026-11-24 at 20.04.41.mp4`, kept outside the repo). `scripts/lettering/build-lettering.mjs` (ffmpeg + sharp, run once offline) writes `lettering.webp` (lossless; R = ink coverage, G = reveal order in her real stroke order) and `lettering-still.webp` (the finished lettering in cream, the LCP image). One small WebGL shader reveals pixels in order over about 7 s once per visit, with a slight 3D lift and a pointer tilt of a few degrees. The R2 recorded-strokes player is no longer used in the hero; the Handwriting global and its data stay (nothing deleted), and the parked recorder stays uncommitted. D-024's head script still decides motion or Lite before first paint; with Lite the still is the hero.
Why: The owner wanted her real lettering, not a re-drawn approximation; the video already holds the strokes, so no recording session is needed.
Not chosen: tracing vector paths from the video; showing the video; a lettering font.
Who: user (docs/08 and prototype approval, 3 Dec 2026)

## D-048 · Header brand pills · 2026-12-03 · replaces part of D-015
Decided: MP Tutoring Academy (blue pill) and Modern Kannamma (lilac pill) sit beside the Passion Scribbles name in the header, linking to their coming-soon pages. The nav gains Drawing. On phones the header is the name, the bag and Menu, with a row of the two pills under it; the menu sheet lists the brands first. The footer links stay.
Why: The owner wants the sister brands visible from every page (docs/08 §3).
Not chosen: brand sections in the site (D-015 still says they become their own sites later).
Who: user (docs/08, 3 Dec 2026)

## D-047 · Hero effects in plain WebGL and Canvas 2D · 2026-12-03 · replaces D-020 for these effects only
Decided: Three effects, no new package: the lettering (WebGL), silk threads around it (Canvas 2D, additive, mirrored, capped) and the painting board (D-050). Each is its own chunk, loaded with a dynamic import after the page is idle and only near its section, so it is not in first-load JS. One shared quality governor steps the effects down when frames average over 24 ms for 2 s, then stops them (the still stays). Off for reduced motion, Save-Data, Lite (D-024), no WebGL, a hidden tab or offscreen, and never on bag, checkout, order, staff, admin, invoice or policy pages. Nothing moves on a timer: the art reel moves with scroll; the lettering writes once on load and the silk drifts only after it or under the pointer.
Why: docs/08 §1 and §10; the prototype showed all three running smoothly with the governor.
Not chosen: three.js, React Three Fiber or GSAP (D-020 still holds for them); silk in WebGL as docs/08 §8 said (Canvas 2D was simpler and fast enough in the prototype).
Who: user (docs/08 and prototype approval, 3 Dec 2026)

## D-046 · Clean rounded layout · 2026-12-03 · replaces D-014's look
Decided: funwithdrawing.com's page structure and feel (night hero with an art reel, bright cream and white sections, big rounded photos, soft pill buttons, Workbooks · Courses · Drawing tabs, lilac Drawing band, stories, teacher, three-brands band, FAQ, footer on night), in our own words and pictures. No stickers, ink outlines, hard shadows, doodles or dotted paper. Anek stays (D-021).
Why: The owner approved the redesign-v2 prototype (`docs/prototypes/redesign-v2/`, 3 Dec 2026).
Not chosen: aravindsworkspace.com's fonts, outlines and shadows; funwithdrawing's own artwork, copy or logo.
Who: user (3 Dec 2026)

## D-045 · New colour palette · 2026-12-03 · replaces D-014's ten colours
Decided: Eleven tokens from aravindsworkspace.com: night `#0E0B1F`, cream `#FFF7EC`, paper `#FFFFFF`, ink `#15120E`, ink-2 `#4A4339`, sun `#FFC928`, coral `#FF5A3C`, blue `#2F5BFF`, mint `#1FC79A`, lilac `#B9A6FF`, blush `#FFD3C9`, plus dusk `#1A1630` for cards in the dark theme. Text at least 4.5:1: ink on sun, mint, lilac, blush, cream and paper; cream or paper on night and blue; never white on sun or mint. No gradients in the layout (soft glows only inside the effect canvases). The WhatsApp button is the primary button with the WhatsApp glyph, not WhatsApp green. The invoice sheet and admin keep their own styles.
Why: Owner's choice for a brighter, more colourful site (docs/08 §4, approved 3 Dec 2026).
Not chosen: keeping the slate palette; aravindsworkspace's dotted paper.
Who: user (3 Dec 2026)

## D-044 · Contact form behind Turnstile, off until the keys exist · 2026-11-24
Decided: `/[lang]/contact` shows the WhatsApp button, the email and the area from Settings (a new public **Area** field, never the street). The enquiry form appears only when both `TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY` are set. `POST /api/contact` checks, in order: a rate limit (5 an hour per visitor), a hidden field only bots fill (answered "ok", nothing kept), the input with zod (a name, an email or a phone, 10–2,000 characters), then Cloudflare's siteverify through `fetch`. It saves an `Enquiries` record and emails the order-alert address a subject and an admin link only. Without the keys it answers 503 and saves nothing. Enquiries are read by Owner and Fulfilment only; nobody creates them through the API; what the visitor sent can't be edited; only the Owner deletes. The endpoint is `/api/contact`, because `/api/enquiries` is Payload's own API for the collection. The report-only CSP now allows `https://challenges.cloudflare.com` for script and frame.
Why: docs/05 6.3 and section 10 (Turnstile is free); the human chose "show when keys exist" (24 Nov 2026) so an unprotected form is never live.
Not chosen: a form protected only by a rate limit; a Turnstile package; putting the message or the visitor's details in the alert email.
Who: user (R7 plan questions, 24 Nov 2026)

## D-043 · Content pages read each language separately · 2026-11-24
Decided: Policy pages (admin → Pages, a fixed set of six addresses), About (a new About global, reusing the portrait and short story from Home), the blog (Posts) and testimonials are read once in the visitor's language and once in English, both without Payload's fallback (`src/lib/content/localize.ts`). Text that had to fall back is marked `lang="en"` on a Tamil or Hindi page. An unpublished policy shows "This page is being written. [to confirm]". Rich text is rendered with `@payloadcms/richtext-lexical/react` (already installed) and styled by one `.rich` rule set.
Why: docs/05 R7 "Done when": every page in three languages or English with the right `lang`. Payload's built-in fallback can't say which language it returned.
Not chosen: Payload's `fallback: true` alone (no way to set `lang`); duplicating the portrait in a second global.
Who: AI, within the R7 plan approved by the user

## D-042 · Testimonials publish only with valid consent; Owner publishes · 2026-11-24
Decided: `ConsentRecords` are Owner-only for every operation (admin, REST, GraphQL). `Testimonials` can be drafted by Owner and Editor, but only the Owner sets the consent link and **Published**. A save is refused (`src/lib/content/consent.ts`) when a published testimonial has no consent record, a withdrawn one, one for social media only, a first name under a "work only" consent, or a face without consent for a face. Changing or withdrawing a consent record re-checks its testimonials and unpublishes any that now show too much, in the same save; deleting it unpublishes them first. The website checks consent again when it reads testimonials, and shows only picked fields (never the internal label, which is staff-only even in the API, nor anything from the consent record). Consent evidence is a text note ("where the evidence is kept") until private storage exists. The home stories slab and before/after wall show real testimonials once any exist; placeholders until then.
Why: docs/02 section 14, docs/05 R7 "Done when", AGENTS.md (children's data, red zone). The human chose "Owner publishes; Editor drafts" (24 Nov 2026).
Not chosen: Editors publishing; an evidence file upload now (no private bucket, D-039); trusting the save hook alone.
Who: user (R7 plan questions, 24 Nov 2026)

## D-041 · Who sees an invoice, and how it reaches them · 2026-11-24
Decided: The customer's copy is the invoice zone only, at `/[lang]/order/<token>/invoice`, where the token is the private order link or a separate private invoice link (only its SHA-256 is stored, in `invoiceTokenHash`). The invoice link is emailed when the order is paid (both payment paths, after the commit) and renewed by "Send invoice on WhatsApp" in admin, which replaces the previous one; the order page shows "View invoice". Bill to is the name and postal address only (no phone, no email); PDF-only orders show the name only. The full A4 sheet with the cut line and both labels is `/[lang]/staff/orders/<id>/print`, for signed-in Owner and Fulfilment staff (the `users` collection) only; everyone else gets 404. Both pages send no referrer and noindex, and the customer page is rate-limited (60 per 10 minutes per visitor). Long addresses step down from 16/14 pt to 13/11 or 11/9 pt on the TO label; the PIN, phone and order line never shrink; if even 9 pt can't hold the address, the staff page asks for that label to be written by hand.
Why: The original order link can't be re-sent (only its hash is kept, D-037), and rotating it would break a customer's open order page. Parcel labels and the phone number are for the parcel, not for a link that may be forwarded.
Not chosen: the whole sheet for customers; the phone on the invoice (the mockup had it); replacing the order link to send the invoice; clipping long addresses silently.
Who: user (R6 plan questions, 24 Nov 2026); the label sizes are an AI addition within the approved plan

## D-040 · Gap-free invoice numbers, and seller details frozen at payment · 2026-11-24
Decided: Invoice numbers are `PS/26-27/0001`: the prefix `PS` (a constant in `src/lib/invoice/format.ts`, to confirm with the founder), the Indian financial year (April to March, taken in Asia/Kolkata time), and a counter per year in the `invoice_counters` table. The number is taken inside the same transaction that moves the order from pending to paid, by one `INSERT … ON CONFLICT DO UPDATE … RETURNING` upsert: the row lock makes racing payments wait, so they get consecutive numbers, and a rolled-back payment gives its number back. Only pending → paid issues a number (the state machine calls `issueInvoice`); cancelled orders never get one, and refunded orders keep theirs. The same step copies the seller name, address, state, PIN, label phone and email from Settings into `order.invoiceSeller`, so a later Settings change never alters an issued invoice. The invoice is built only from the stored order (items, totals, number, date, seller) and refuses to show if a line isn't unit × quantity or the totals don't add up.
Why: docs/05 8.4 (no gaps, numbered inside the paid transaction, two payments at the same instant get two numbers). A Postgres sequence would skip numbers on rollback.
Not chosen: a sequence; numbering from the order id; reading the seller details from Settings each time the invoice is opened. If issuing the number fails, the whole payment change rolls back (Razorpay retries the webhook; staff see an error).
Who: AI proposal approved by the user (R6 plan, 24 Nov 2026)

## D-039 · The invoice is an A4 print page, not a PDF file (until phase 5) · 2026-11-24 · changes part of docs/05 8.4
Decided: The invoice and labels are a server-rendered A4 page built from the approved mockup's CSS (`src/components/invoice/`), with `@page A4, margin 0`; staff and customers print it or "Save as PDF" from the browser. Nothing is stored in a bucket: the page is rendered on request from the frozen order. No new package. The real PDF file, the private bucket and `/order/<token>/invoice.pdf` wait for phase 5, where the one PDF library is chosen under the package rule. GST fields exist but stay hidden: Settings `gstin` (shown only when `gstEnabled` is on), product variants `hsnCode` and `gstRatePercent` (hidden), and `gstEnabled` refuses to switch on ("Tax invoices are not built yet") until tax invoices are built with her accountant. Settings gained `sellerState` for the FROM address.
Why: pdf-lib's last release was in 2021 (outside the 12-month rule) and it needs fontkit too, just to print Anek and the ₹ sign; there is no private bucket yet. A print page uses the fonts the site already loads, in all three scripts.
Not chosen: pdf-lib + fontkit now; a maintained fork now; storing a generated file.
Who: user (R6 plan questions, 24 Nov 2026)

## D-038 · Row level security on every table · 2026-11-23
Decided: Every table Payload builds has Postgres row level security switched on with no policies. A Payload `afterSchemaInit` hook (`src/lib/db-rls.ts`) marks each table, so dev push mode keeps it on and migrations include it (`20261123_161722_enable_rls`). CI fails if any table on the migrated empty database lacks it. Applied to the shared Supabase database through push mode on 23 Nov 2026: 48 of 48 tables; Supabase's REST API with the publishable key now returns nothing (it returned the staff user row before).
Why: Supabase's public data API reaches the `public` schema through the `anon` and `authenticated` roles, which held full rights on every table. Supabase's own `ensure_rls` trigger switched RLS on at table creation, but push mode switched it off again because our schema didn't declare it. Payload connects as the tables' owner with BYPASSRLS, so it is unaffected.
Not chosen: RLS policies (nothing should use Supabase's API); revoking `anon` grants in a migration (those roles exist only on Supabase, so CI's plain Postgres would fail); moving local dev off push mode (D-031).
Who: user approved the plan (23 Nov 2026)

## D-037 · "Find my order" gives fresh links · 2026-11-22
Decided: `/[lang]/orders/find` asks for the email used at checkout and always answers the same way. After the reply, the ten most recent orders for that email each get a new private link token (only its hash is stored, so the old link stops working) and the links go out in one email. Limited to 5 requests an hour per visitor and 3 per email (counted by a keyed hash of the email).
Why: The order link can't be re-sent as it was, because only its hash is kept (D-007's rule, kept by D-010). The same reply and the after-the-reply work keep anyone from learning whether an email has ordered here.
Not chosen: storing tokens in a form that can be read back; a login just to see an order (accounts come in phase 6b and stay optional).
Who: AI, within the R5 plan approved by the user (21 Nov 2026)

## D-036 · How a Razorpay payment becomes "paid" · 2026-11-22
Decided: Only server code moves an order to paid, and only after checking a captured payment for that Razorpay order with exactly the order's total and currency. Four places can do it, all through the one state machine: the webhook (`payment.captured`, the final word), the verify route (after the checkout signature, it asks Razorpay itself), the order page's status check (asks Razorpay while an online order is pending), and a daily reconcile job. Events handled: `payment.captured` → paid; `payment.failed` → recorded only, the order stays pending so the parent can pay again; `refund.processed` → refunded when the whole total is refunded, otherwise recorded only. Each webhook event ID is stored once in PaymentEvents in the same transaction as the order change. Online orders still unpaid after 24 hours are cancelled by the job, but only when Razorpay confirms nothing was captured.
Why: Covers a missed webhook within seconds (the order page) and at worst within a day (the job), without trusting the browser. Leaving a failed attempt pending matches how Razorpay's popup lets people retry.
Not chosen: a `failed` order status (phase 4 of docs/03); marking paid from the checkout signature alone; a 15-minute job (Vercel's free plan runs cron once a day; Pro, other hosting or a GitHub Actions schedule can run it more often).
Who: AI proposal approved by the user (R5 plan, decision 4)

## D-035 · Order states and fulfilment · 2026-11-22
Decided: Orders move only through `src/lib/orders/state.ts`: pending → paid | cancelled; paid → shipped | refunded; shipped → delivered | refunded; delivered → refunded. Each move is one compare-and-set (`UPDATE … WHERE status = <from>`) inside a transaction, with a history entry (from, to, when, staff member, reason). Fulfilment (for now the emails) runs only on pending → paid and only after the commit, so a rolled-back or replayed payment sends nothing. Staff never type a status: named actions (Mark as paid (UPI), Mark shipped, Mark delivered, Cancel) check role, state and input on the server. Order codes are PS-(1000 + database id).
Why: AGENTS.md security rules; docs/05 8.3.
Not chosen: `fulfilled` for digital orders (comes with PDF delivery in phase 5); a separate counter table for order codes (the database id is already gap-tolerant and unique; the gap-free invoice counter is R6).
Who: AI proposal approved by the user (R5 plan)

## D-034 · Checkout details: English letters for name and address · 2026-11-22
Decided: The checkout asks for name, WhatsApp number (stored as digits with the country code; ten digits starting 6–9 count as Indian), email, and for hard copies an address in English letters and digits, a state from the 36 states and union territories, and a 6-digit PIN. The name is English-only too, because it is printed large on the parcel label. Consent is a required tick, stored with its time and wording version. India only for hard copies until phase 7.
Why: Couriers and the A4 label need Latin script (docs/05 8.1). To confirm with the founder, together with the address rule.
Not chosen: names in any script (a one-line change if the founder prefers it).
Who: AI, within the R5 plan approved by the user; the name rule is to confirm

## D-033 · No new packages for payments, email or rate limits · 2026-11-22
Decided: Razorpay and Resend are called through their REST APIs with `fetch`; signatures use `node:crypto`; Razorpay Checkout is Razorpay's own `checkout.js`, loaded from checkout.razorpay.com only when a buyer pays online. Rate limits are counted in our own Postgres (`rate_limits`, one atomic upsert per request, keys hold only an HMAC of the IP or email, keyed with PAYLOAD_SECRET); the daily job clears old rows.
Why: Each SDK would wrap two or three calls; the package rule in AGENTS.md prefers no new dependency. Serverless functions share no memory, so limits must live in the database.
Not chosen: the `razorpay` and `resend` npm packages; Upstash (an account and a service); in-memory limits.
Who: AI proposal approved by the user (R5 plan)

## D-032 · How payment code is tested · 2026-11-22
Decided: Unit tests use fakes and never touch a database. Integration tests (`tests/int`) and Playwright run only on GitHub CI, against its throwaway Postgres; locally `.env.local` points at the shared real database. In CI only, `PAYMENTS_FAKE=1` swaps Razorpay's API for a fake that makes order IDs and finds no payments, so an order there becomes paid only through a correctly signed webhook (signatures stay real, with a CI-only secret). The app refuses `PAYMENTS_FAKE` in production or next to an `rzp_live_` key. CI also runs the committed migrations on a second empty database. Razorpay's real popup is checked by hand in test mode on the preview.
Why: No secrets in CI; Razorpay outages must not fail our build.
Not chosen: Razorpay test keys in GitHub secrets and calls to the real test API from CI.
Who: AI proposal approved by the user (R5 plan, decision 3)

## D-031 · Schema changes as migrations from R5 · 2026-11-22
Decided: A baseline migration of the R1–R4 schema, then one migration per schema change (Settings shipping and alert email, Orders, PaymentEvents, RateLimits). Local dev keeps Payload's push mode on the shared database; CI proves the migrations build the whole schema on an empty database. Generated migrations are not linted.
Why: AGENTS.md (one migration per commit), and production will start from an empty database.
Not chosen: push mode only until launch.
Who: AI proposal approved by the user (R5 plan, decision 1)

## D-030 · R5 scope: workbooks, Razorpay India and Pay on WhatsApp · 2026-11-22
Decided: R5 sells workbooks only, hard copy and PDF; a PDF order reaches "paid" and its page says the download is coming (watermarked delivery is phase 5). Course "Add to bag" stays disabled until phase 6 (seat holds, enrolments). The two payment paths are Razorpay India in INR and Pay on WhatsApp (offered only while Settings has a WhatsApp number). Razorpay International comes first in phase 7 (same code, USD prices), PayPal second. Turnstile on checkout waits for R7.
Why: docs/05 R5; D-004 and D-016. Orders already store `currency` and `provider`, so phase 7 adds to them.
Not chosen: hiding PDFs until phase 5; courses in R5; PayPal first.
Who: AI proposal approved by the user (R5 plan, decisions 2 and 5)

## D-029 · Vercel connects through Supabase's transaction pooler · 2026-11-21
Decided: Vercel's `DATABASE_URL` uses Supabase's transaction pooler (port 6543). Local `.env.local` keeps the session pooler (port 5432), which dev "push" mode and migrations need. The duplicate Vercel project `passionscribbles` was deleted; `passionscribbles-32f9` is the only one. The human made both changes in Vercel.
Why: On the session pooler every Vercel function instance kept its connections open, and with two projects deploying the 15 slots filled: Supabase logged EMAXCONNSESSION, /api/health answered 503 and /en/workbooks 500. The transaction pooler lends a connection only while a query runs.
Not chosen: capping Payload's pool size in code (not needed once the pooler changed; revisit if errors return); a paid Supabase plan for more connections.
Who: user

## D-028 · Commits in this repo are authored as MaimoonPrince · 2026-11-21
Decided: This repository's local git config authors commits as MaimoonPrince with GitHub's private noreply address (no real email in the history). Commits up to 0fc4557 stay authored as Techmyst; pushed history is never rewritten.
Why: Vercel's free (Hobby) plan deploys only commits whose author is the account owner; commits authored as Techmyst were refused ("failure", with an invite to a paid team).
Not chosen: Vercel Pro to add a second member (monthly cost); redeploying by hand after every push.
Who: user

## D-027 · The code lives on the MaimoonPrince GitHub account · 2026-11-20
Decided: The main repository is now the private https://github.com/MaimoonPrince/passionscribbles (git remote `origin`), the account already connected to Vercel. All 50 local commits up to d5b2e74 were pushed there on 20 Nov 2026 into the empty repo the human had created. The earlier private Techmyst/passionscribbles is kept as the remote `techmyst` and is no longer pushed to.
Why: Vercel deploys from the account it is connected to, and the business should own its code.
Not chosen: transferring the Techmyst repo (needs both accounts to accept, and the empty repo already existed); keeping two repos in step.
Who: user (the AI did this one push at the user's request; from now on the human pushes, as CLAUDE.md says)

## D-026 · How the home motion is built · 2026-11-20
Decided: The scroll motion (docs/05 section 5) is one small client component per page that, once per animation frame, reads the scroll position and element boxes and writes only two CSS values, `--x` (proof reel rows) and `--p` (word opacity, card scale, slider position). The stylesheet turns those into movement, and every motion class sits behind `[data-motion=full]`, so Lite mode and no-JS pages are complete and still with no extra code. Section entrances set a `data-in` attribute with motion's `inView`. Lenis is loaded with a dynamic import after hydration, so it is not in first-load JS. The before/after slider works in Lite mode too, because it moves only when the visitor moves it. The listing's incoming cards fade only after a tab switch, not on first load.
Why: Keeps the never-list rule (no inline styles except --p and --x), keeps the numbers in tested pure functions (src/lib/motion.ts), and keeps the home page's first-load JS at about 145 KB.
Not chosen: motion's React components (`motion.div`) for every element (more JS, and inline transforms everywhere); scroll-driven CSS animations alone (not yet in Safari); a timer-driven reel (section 5 says no timers).
Who: AI, within the R4 plan approved by the user

## D-025 · motion and lenis packages · 2026-11-20
Decided: Added with exact versions after the package check (20 Nov 2026): `motion` 14.9.1 (MIT, ~38M downloads/week, github.com/motiondivision/motion, 35k stars) for scroll-linked and in-view animation, and `lenis` 1.3.27 (MIT, ~2.7M/week, no dependencies, github.com/darkroomengineering/lenis) for scroll smoothing only. Both off in Lite mode and with reduced motion.
Why: The two packages named in docs/05 section 5 (D-021). motion 14.9.1 rather than the newest 14.14.0, which was only 7 days old: releases at least two weeks old have had time for problems to be noticed.
Not chosen: GSAP; any other animation or scroll package; the newest motion release.
Who: user (approved with the R4 plan)

## D-024 · Inline head script decides blank paper or finished name · 2026-11-15
Decided: A tiny inline script in the page head runs before first paint and marks the page as motion or Lite (reduced motion, Save-Data, 2 GB or less memory, 4 or fewer cores on a touch device, or ?lite=1). With motion the hero starts as blank paper; otherwise, and with no JavaScript at all, it shows the finished name. When the Content-Security-Policy is enforced in phase 10 the script gets a nonce.
Why: Deciding after the page has painted would flash the finished name and then blank it.
Not chosen: deciding in a React effect (visible flash); CSS-only detection (can't see Save-Data or device memory).
Who: user (approved 15 Nov 2026)

## D-023 · Handwriting recording stored in a database field · 2026-11-15
Decided: The recorded strokes live in a JSON field on the `Handwriting` global in admin (under 40 KB after simplification), not in an uploaded file as docs/05 section 4.1 says. The placeholder recording is committed at `src/content/handwriting.placeholder.json`.
Why: Uploads have no permanent storage yet (they would vanish on most hosting until the storage adapter is set up). A database field works anywhere, needs no extra service, and holds the same data.
Not chosen: an upload field (docs/05 as written); revisit when the S3 storage adapter is in place if the founder wants to download her recording as a file.
Who: user (approved 15 Nov 2026)

## D-022 · Language routing and interface copy · 2026-11-14
Decided: Every page lives under /en, /ta or /hi. `src/proxy.ts` sends "/" to the saved choice, then the browser's language, then English, and saves the language a visitor views in an httpOnly `lang` cookie for a year (language only, no personal data). Interface words live in `src/content/copy/{en,ta,hi}.ts`; the Tamil and Hindi are AI drafts until a native reader checks them. Brand names stay in English in all three.
Why: docs/05 section 6. A cookie-free first visit still lands in the right language.
Not chosen: a language picker on first visit; machine translation at runtime.
Who: AI proposal, approved with the R1 plan

## D-021 · Type and motion packages · 2026-11-14
Decided: Anek Latin, Anek Tamil and Anek Devanagari (one family, three scripts, weights 400/500/600/800) through `next/font/google`, self-hosted at build time, plus the recorded handwriting. Motion later (R4) with two packages only, `motion` and `lenis`, each after the package check.
Why: One family drawn for all three scripts, so Tamil and Hindi sit beside English without looking pasted in. Free.
Not chosen: Inter, Poppins, Montserrat, Space Grotesk; any script or handwriting font; GSAP.
Who: AI proposal (docs/05), to confirm

## D-020 · 3D postponed · 2026-11-14
Decided: No three.js, React Three Fiber or GSAP for now. Phase 9 of docs/03 becomes "later".
Why: Zero budget and a 2D, scroll-driven design (D-014) that already carries the signature.
Not chosen: building the 3D layer now (replaces the timing in D-009).
Who: user

## D-019 · Zero budget to start · 2026-11-14
Decided: No paid plan, package, font or asset is needed for the build to work (docs/05, section 10). Hosting for the live shop is still to confirm: Vercel Hobby can serve previews only (non-commercial); before launch the human picks the Hostinger plan already paid for (if it runs Node.js), a free tier that allows commercial sites, or Vercel Pro once sales cover it.
Why: The founder starts with no monthly budget for the site.
Not chosen: the monthly cost table in docs/01 (replaced).
Who: user (budget); hosting is an AI proposal, to confirm

## D-018 · Plain invoice, no GST · 2026-11-14
Decided: A4 invoice titled "INVOICE" with "GST not applicable", numbered PS/YY-YY/0001 with no gaps, and FROM/TO address labels to cut off at the bottom (cut line at 197 mm, labels 88 × 76 mm). A `gstEnabled` switch (off) and hidden GST fields so it can become a tax invoice later without a rebuild.
Why: The business is not GST-registered for now; labels save her writing addresses by hand.
Not chosen: a tax invoice now; separate label printing.
Who: user

## D-017 · WhatsApp is click-to-chat only · 2026-11-14
Decided: Free `wa.me` links opened by a tap on a real button. No WhatsApp Business API, provider or per-message fees for now. The business number lives in Settings, never in code. Messages carry the order code, items, total and payment choice, never an address, phone or email.
Why: Zero cost, and her customers already talk to her on WhatsApp.
Not chosen: the WhatsApp Business API and paid providers.
Who: user

## D-016 · Order flow: save first, then pay online or on WhatsApp · 2026-11-14
Decided: Every order is saved on the site first (code like PS-1042, "pending"). The customer then chooses Pay online (Razorpay) or Pay on WhatsApp (she shares UPI in the chat and marks it paid in admin). Both end in a WhatsApp message and an invoice. No cash on delivery. UPI and bank details are never on the website.
Why: Matches how she sells today while keeping orders, invoices and stock on the site.
Not chosen: Razorpay only (replaces part of D-004); cash on delivery.
Who: user (flow); "pay before WhatsApp opens" is an AI proposal, to confirm

## D-015 · Navigation and the two sister brands · 2026-11-14
Decided: Main navigation is Workbooks, Courses, Student Results, About, Blog, Contact. MP Tutoring Academy and Modern Kannamma are footer links only ("Also from Maimoon Prince"), each to a one-screen coming-soon page; they become separate websites later.
Why: The shop needs one clear story; the other brands get their own sites.
Not chosen: three brand sections in one site (replaces D-002 and D-009).
Who: user

## D-014 · Redesign direction · 2026-11-14
Decided: Cream paper and slate ink (ten colour tokens sampled from 2019.makemepulse.com), Fun With Drawing's page structure, scroll-driven 2D motion, and one signature: the name "Passion Scribbles" written by hand on a canvas from recorded strokes. Full brief in `docs/05-redesign-prompt.md`; visual reference in `docs/mockups/home-v2.html` and `docs/mockups/invoice-v1.html` (approved 14 Nov 2026).
Why: The user asked for a redesign of the customer-facing site.
Not chosen: the brand-per-section design and mockups v0/v1 in docs/02 (replaced).
Who: user

## D-013 · zod and Sentry packages · 2026-11-07
Decided: Added with exact versions after the package check (6–7 Nov 2026): `zod` 4.6.7 (MIT, ~455M downloads/week, updated 12 Oct 2026, github.com/colinhacks/zod) for server-side input validation, and `@sentry/nextjs` 11.11.0 (MIT, ~17M/week, updated 5 Nov 2026, Sentry's official SDK, github.com/getsentry/sentry-javascript) for error reports with personal data scrubbed.
Why: Both are in the agreed stack (docs/01) and needed for phase 1 steps 5 and 8.
Not chosen: hand-written validation; other error trackers.
Who: user

## D-012 · Tailwind CSS and shadcn/ui packages · 2026-11-06
Decided: Added with exact versions after the package check (npm page, weekly downloads, last publish, licence, maintainer), all checked 6 Nov 2026:
- `tailwindcss` 4.3.4, `@tailwindcss/postcss` 4.3.4, `postcss` 8.5.32 (MIT; 60M–410M/week; updated Oct–Nov 2026).
- From `shadcn init` (Radix base, Nova preset): `radix-ui` 1.8.1 (MIT, 26M/week), `lucide-react` 1.69.0 (ISC, 127M/week), `tw-animate-css` 1.4.0 (MIT, 46M/week), `cn` 0.5.2 (shadcn's own class merger from the `shadcn-ui/cn` repo, 19M/week, updated 2 Nov 2026), and `shadcn` 4.23.0 as a dev dependency (CLI; its CSS file is imported at build time).
- Exception: `class-variance-authority` 0.7.1 last published Nov 2024 (outside the 12-month rule) but has 79M downloads/week and is what shadcn/ui components use. Accepted; replace if it ever breaks.
Why: Tailwind and shadcn/ui are in the agreed stack (docs/01). Tailwind is loaded only by the public site's layout, not the Payload admin.
Not chosen: shadcn's "Base UI" base (Radix is the longer-established option); keeping the `shadcn` CLI in runtime dependencies.
Who: AI, under the phase 0 plan approved by the user

## D-011 · Versions at project start · 2026-11-06
Decided: Payload 3.93.0 (blank template, Postgres adapter), Next.js 16.3.3, React 19.2.6, TypeScript 5.7.3, pnpm 11.28.11 (pinned in `packageManager`), Node.js 24.22.1 or newer (Payload's minimum). This folder is the repo; `assets/reference/` is kept out of git because it holds a child's photo and name without a consent record.
Why: Latest stable Payload starter on 6 Nov 2026. pnpm 12 is outside the starter's supported range (`^9 || ^10 || ^11`).
Not chosen: upgrading the starter's pinned versions on day one (Next 16.4 was out, but Payload's starter pins 16.3.3; upgrade together with Payload later).
Who: AI, under the phase 0 plan approved by the user

## D-010 · Optional customer accounts with guest checkout · 2026-11-06 · replaces D-007
Decided: Parents can create an optional account (Payload's built-in auth on a separate `Customers` collection, never the staff `Users` login) for order history, PDF re-downloads, fees due, child profiles, saved addresses and a cart that follows them across devices. Guest checkout stays, with the emailed order link and `/orders/find`. Guest orders link to an account once the same email is verified. Built in phase 6b, after courses.
Why: Monthly fees, siblings, PDF re-downloads and NRI parents all benefit from an account, and the LMS and app need logins anyway. Payload's auth handles hashing, verification, reset and lockout, so no login code is hand-written. The real risk, one parent seeing another family's data, is covered by access-rule tests on pages, REST and GraphQL.
Not chosen: no accounts (D-007); accounts required before buying (loses phone shoppers from Instagram); Google or phone-OTP sign-in (later).
Who: user

## D-009 · MP Tutoring Academy signature interaction · 2026-11-06
Decided: A "stack of books" course finder. The visitor answers two questions (grade or age; what they need), matching courses drop onto a stack as book spines, and tapping a spine opens the course summary. The Lite version is the same two questions with a plain list of course cards.
Why: It only makes sense for a tutoring academy, fits the dark green and gold library feel, and does a real job (finding the right course).
Not chosen: reusing the before/after slider or the workbook flip, which belong to Passion Scribbles.
Who: AI proposal approved by the user

## D-008 · Spelling and brand names · 2026-11-06
Decided: "Passion Scribbles" (parent), "MP Tutoring Academy", "Modern Kannamma" (double m). Founder: Maimoon Prince.
Why: The user confirmed the spelling. An old poster says "Modern Kannama"; that is a typo to fix on the next print.
Not chosen: –
Who: user

## D-007 · Customers have no passwords on day one · 2026-11-06 · **replaced by D-010**
Decided: Buyers reach orders through a private emailed link (`/order/[token]`, token stored hashed) and can ask for links again at `/orders/find`. Student accounts arrive with the LMS.
Why: Hand-written login code is where most small-site breaches start; this avoids it entirely while still letting buyers re-download PDFs.
Not chosen: customer accounts with passwords; magic-link login (deferred to the LMS phase).
Who: AI proposal approved by the user (6 Nov 2026)

## D-006 · Region pricing · 2026-11-06
Decided: Two price regions to start: India (INR) and International (USD), each amount set by hand in admin. Region is guessed from location, switchable by the visitor, and forced by the shipping country for hard copies.
Why: The user said prices differ by region. Hand-set prices avoid surprise conversions; the shipping rule stops low India prices on goods posted abroad.
Not chosen: automatic currency conversion; one price for everyone. Open question for the founder: whether PDFs and online classes should also be locked by card country.
Who: user (regions); AI proposal for the detection rule, approved by the user (6 Nov 2026)

## D-005 · Monthly course fees paid by link, not auto-debit · 2026-11-06
Decided: Month 1 + mandatory workbook paid at enrolment; later months paid through emailed links.
Why: Simplest safe option; Razorpay Subscriptions adds mandate set-up and edge cases not needed on day one.
Not chosen: Razorpay Subscriptions (revisit if late payments become a problem).
Who: AI proposal approved by the user (6 Nov 2026)

## D-004 · Payments · 2026-11-06
Decided: Razorpay Standard Checkout (Orders API + webhooks) for India; Razorpay International (if active on her account) and PayPal for abroad. No bank or UPI details on the site.
Why: Her Razorpay account is active with a refund policy; NRI parents trust PayPal; hosted checkouts keep card data off our servers.
Not chosen: manual UPI/bank transfer with WhatsApp screenshots (today's method).
Who: user

## D-003 · Stack · 2026-11-06
Decided: Next.js + Payload CMS 3 + Postgres on Supabase (Mumbai) + Supabase Storage (public images, private PDFs) + Vercel Pro (Mumbai). Details in `docs/01-tech-stack-and-security.md`.
Why: Safest option that still allows the 3D layer, batches, PDF watermarking and three languages, and grows into the LMS.
Not chosen: Shopify (runner-up; less freedom, paid apps), WordPress/WooCommerce, staying on OpenCart.
Who: user, after the comparison in docs/01

## D-002 · One site, three brand sections · 2026-11-06
Decided: Everything on passionscribbles.com; MP Tutoring Academy and Modern Kannamma are sections with their own look. Every content item has a `brand` field so they can split into separate sites later.
Why: One codebase, one admin, one checkout for a solo founder.
Not chosen: three separate sites now.
Who: user

## D-001 · Build method · 2026-11-06
Decided: AI-assisted build from `docs/02` (master prompt) and `docs/03` (phase prompts), following `AGENTS.md`: think first, simplicity, surgical changes, goal-driven checks, small reviewed diffs, commit after each green step, low autonomy for payments and auth.
Why: The user wants a Karpathy-style workflow that keeps a human in control.
Not chosen: one-shot "build the whole site" prompting.
Who: user
