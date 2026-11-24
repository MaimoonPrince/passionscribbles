# Passion Scribbles: adding the real content later

The site is built with clearly marked placeholders. Everything below is added in the admin screen at `/admin`. None of it needs code. Do the steps in this order; each one removes a set of placeholders.

Before launch, run `pnpm launch:check`. It lists every placeholder still live and fails until the list is empty.

## Before you start: prepare the files

| What | Shape | Size | Format | Notes |
|---|---|---|---|---|
| Workbook cover | 4:3 (wide) | 1600 × 1200 px | JPG or WebP | Photograph the real book flat, in daylight, on a plain surface. No flash. |
| Sample pages | 4:3 | 1600 × 1200 px | JPG or WebP | 3 to 6 per workbook. Straight-on, no fingers. |
| Before / after handwriting | 4:3, both the same crop | 1600 × 1200 px | JPG | Same page area in both photos so the slider lines up. Crop out the child's name unless consent covers it. |
| Proof reel tiles | 3:2 | 960 × 660 px | JPG | Close-ups of handwriting; 12 or more. |
| Maimoon's portrait | 4:5 (tall) | 1200 × 1500 px | JPG | Natural light, plain background. |
| Logo | any | at least 600 px wide | SVG, or PNG with a clear background | |
| Free practice sheet | A4 | – | PDF | |
| Workbook PDFs for sale | A4 | – | PDF | Uploaded to the private area only. |

The site resizes and compresses images itself. Don't upload photos with location data switched on; the site strips it, but it's better not to send it.

## Step 1 · Business details (5 minutes)
Admin → **Settings**. Fill in the seller name, "From" address (with its State), phone for labels, WhatsApp order number (with country code, digits only), email, the **Area shown on the Contact page** (e.g. "Mogappair, Chennai", never the street) and social links. Under **Orders and shipping**, add the **Email for new-order alerts** (every new order is emailed there). Save.
The WhatsApp number also switches on "Pay on WhatsApp" at checkout.
*Check:* the footer shows your links, the Contact page shows your area, and a test invoice shows your name and address in the FROM box. Fill these in before any real order is paid: each invoice keeps the seller details it was issued with.
The contact form appears on the Contact page once your developer adds the free Cloudflare Turnstile keys; until then the page shows WhatsApp and email.

## Step 2 · Record the handwriting (10 minutes)
1. On an iPad or phone, log in to `/admin`, then open `/tools/handwriting`.
2. Write **Passion Scribbles** in cursive across the ruled lines, at your natural speed, with a stylus if you have one. Add an underline flourish at the end if you like.
3. Press **Play back**. If it doesn't look like you, press **Clear** and write again. Use **Undo stroke** for a single slip.
4. Press **Save**.

*Check:* open the home page and scroll. The name is now written in your hand, at your rhythm.

## Step 3 · Logo and portrait
Admin → **Settings → Logo**: upload. Admin → **Home page → You'll learn from → Portrait**: upload, and add a short description of the photo for screen readers ("Maimoon Prince at her writing desk"). The About page uses the same portrait.
Admin → **About page**: paste your longer story and one line for each of the three brands.

## Step 4 · Workbooks
Admin → **Products** → open each workbook:
1. Upload the cover and the sample pages; write a short description for each image.
2. Fill in pages, language, style and age range from the form (`docs/07`, section C).
3. Enter the prices and tick **Price confirmed**.
4. Fill **Students so far** and **Rating (%)** only if you have real numbers. Leave them empty otherwise; the site hides them.
5. Choose a badge or leave it as "none".
6. For PDF editions: the **Private file** upload comes with private storage (a later step by your developer). Until then, keep the PDFs with you.
7. Press **Publish**.

*Check:* the card on the home page shows the real cover, and the count on the "Workbooks" tab matches the number you published.

## Step 5 · Courses and batches
Admin → **Courses** → fill each from section D of the form. Then under **Batches**, add each batch with its days, time, mode, seats and start date. Link the compulsory workbook.
*Check:* the course page shows each batch with "seats left"; a batch with 0 seats says "Full".

## Step 6 · Shipping
Admin → **Settings → Orders and shipping**: enter the shipping charge for India in paise (₹180 = 18000), charged once per order with a hard copy. Tick **Shipping charge confirmed by Maimoon**. (A free-shipping amount and the dispatch time are not built yet.)

## Step 7 · Student results and stories
For each testimonial (section G of the form):
1. Admin → **Consent records** → **Create** (owner only): who agreed, what they agreed to show, where, how and when. Under **Where the evidence is kept**, note where their message or form is (uploading a copy comes with private storage).
2. Admin → **Testimonials** → **Create**: the words, first name and area, grade, course, the before and after photos, and tick **A photo shows a face** if one does. Editors can prepare these as drafts.
3. The owner links the **Consent record** and ticks **Published**. The site refuses to publish a testimonial with no consent record, a withdrawn one, one not covering the website, or one showing more (a name, a face) than the consent allows.
4. If someone changes their mind, fill **Withdrawn on** in their consent record: every testimonial using it comes off the site at once.

*Check:* the story appears on the home page and on Student Results; the slider lines up.

## Step 8 · Proof reel
Admin → **Home → Proof reel**: upload at least 12 tiles and mark each "before" or "after". Fewer than 12 keeps the placeholders.

## Step 9 · Home page words and numbers
Admin → **Home**: paste the line under your name, the 45-word paragraph, the three reasons, your short story, and the FAQ. Fill in the headline numbers you have. Add the featured offer if there is one; leave it empty and the band disappears.

## Step 10 · Tamil and Hindi
Every text field has a language switch at the top of the admin screen. Switch to **Tamil**, then **Hindi**, and fill in the same fields. Anything left empty falls back to English. Have a native reader check the Tamil and Hindi before launch; don't rely on machine translation for the home page.

## Step 11 · Policies and coming-soon pages
Admin → **Pages**: create Shipping, Refunds, Privacy and Terms (choose the page under **Which page**, write the text, the version and the date), and one sentence each for MP Tutoring Academy and Modern Kannamma. Tick **Published**. Until a page is published, it shows "This page is being written. [to confirm]".
Admin → **Blog**: write posts the same way; only published posts appear.

## Step 12 · Final check
1. Run `pnpm launch:check` (or ask your developer to). Fix whatever it lists.
2. On your own phone: place one test order by each payment method, check the WhatsApp message, and print one invoice on A4. Cut the labels and check they read well.
3. Search the live pages for the words "to confirm" and "coming". None should be left on shop pages.

## If something looks wrong
- **A photo looks stretched or cropped badly**: re-upload it at the shape in the table above.
- **A number isn't showing**: the field is empty, or the product isn't published.
- **The handwriting is too small or runs off the page**: record it again, using the full width of the ruled area.
- **The Tamil label is cut off**: tell your developer which page; it's a bug, not your content.
