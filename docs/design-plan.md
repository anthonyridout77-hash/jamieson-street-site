# Jamieson Street website: design plan

Status: APPROVED by Anthony 2 Dec 2026 02:28 UTC ("go recommended"). Privacy entity: Harbour Street Development Pty Ltd. Written after the Superpowers brainstorm. Builds on the winning contest entry "Nine Lights" (now "Seven Lights").

## Intent and the why
A one-page sales website for 7 new homes at 65–67 Jamieson Street, Bulimba. Its single job: get a qualified buyer to register interest, naming the home they like. First use is a live test of the enquiry flow, with enquiries going to Anthony.

## Source of truth (Anthony, 2 Dec 2026)
The DA set lodged 30 Nov 2026 decides every fact. Summary: /mnt/project-files/bulimba-site/da-facts.md. Raw files: /mnt/project-files/ (Appendices A–E, DA Form 2, cover letter) and the chat uploads (Architectural Package, Heritage, Engineering, Flood, Town Planning Assessment, DA Form 1). Where the DA is silent, show a clear placeholder. Never invent.

## Goals
- A buyer understands the project in one screen: 7 homes, a Queenslander on a brick base, Bulimba, Oxford Street ~360 m away.
- A buyer picks a home on the building drawing, sees its DA facts, and registers interest in that home in under a minute, on a phone.
- Every enquiry reaches Anthony's inbox with name, contact, buyer type, chosen home and call/inspection requests.
- Looks premium and matches the sales kit (/mnt/project-files/sales-kit/).

## Non-goals (for now)
- No booking calendar, no prices, no availability status, no CMS, no multi-page site, no investor calculator.

## Anti-goals (failure even if it works)
- Any invented fact: prices, finishes, completion date, river views, "secure parking", awards, made-up statuses ("only 2 left").
- Selling or naming Breathe/Alderley units.
- Calling the house "pre-1911" flatly or "century-old". Use "identified as potentially pre-1911".
- Calling GEOCAL the developer or seller. The seller per title and DA is Harbour Street Development Pty Ltd (as trustee); GAC / Geocal Constructions is the builder.
- A broken or silent form.

## Constraints
- Content: 7 dwellings: G01 (ground, 3 bed, 139 m² + 92 m² garden), 101 (the Queenslander home, 4 bed, 231 + 30), 102, 103 (level 1), 201, 202, 203 (level 2). Beds, baths, cars, aspect and areas exactly per the DA schedule in da-facts.md. Size range 139–231 m² internal.
- Location wording from the town planning report only: ~4 km to CBD, Oxford St District Centre ~360 m, Bulimba Riverside Park ~465 m, Bulimba ferry ~860 m, nearby schools and parks.
- Images: real DA renders (artist's impressions, Loucas Zahos) from /mnt/project-files/bulimba-site/da-renders/; every one captioned "Artist's impression". Crop out the report's page chrome.
- Palette (Anthony's choice 2 Dec, shared with the kit): green #263121, green-2 #34402c, sand #e6d3c2, sand-2 #dcc6b2, terracotta #ce825c, glow #e0a382, concrete #e3e5e4, text #2a241e, muted #6e5f50, light text #f3ede4 / #b9b6a3. Fonts: Newsreader (display, light weights) + Hanken Grotesk (text).
- Disclaimer: DA lodged, not yet approved; designs, areas and images indicative and subject to approval and change.

## Approaches (decided)
1. Static site on Vercel + Formspree for the form. **Chosen** (Anthony, 2 Dec): fastest, cheapest, easy to change; Anthony signs up to Formspree with his Gmail and supplies the form ID.
2. Same site, form via a Vercel function + Resend. Rejected for now: more setup (account, API key, domain) for no gain during testing.
3. Webflow / Squarespace. Rejected: the clickable building is harder to build and it adds a monthly fee.

## The page, top to bottom (from the winning entry, adapted)
1. **Hero.** Full-bleed dusk render (p40 or p41). Working title "Jamieson Street" in large Newsreader. One line: "Seven homes on Jamieson Street, Bulimba." Register interest button. On load, the building's seven windows light one by one (the one orchestrated motion), over the render or in a drawn elevation beside it.
2. **Quick register strip.** Name + email + button, directly under the hero.
3. **The idea: a Queenslander, kept.** The house moved from 24 Hampton St, East Brisbane, set on a terracotta brick base, wrapped in batten screens and willows. Design-report themes ("learning from the Queenslander", cross-ventilation, verandahs, deep planting). Render p42/p43 and the heritage/massing image p21 or p24.
4. **Seven homes (the centrepiece).** A drawn elevation in DA stacking: ground (G01 + car park), level 1 (101 the Queenslander home, 102, 103), level 2 (201, 202, 203). Each home is a lit window: click or keyboard-select to open a side sheet with its DA facts (beds, baths, cars, internal, outdoor, total, aspect, level) and "Register interest in this home". Filters: bedrooms (3 / 4) and level. Non-matching windows dim and list rows hide, with "Showing N of 7". A list of all 7 sits beside it. No status column until a real release list exists. Floor plan image: the sales kit's per-home sheets (/mnt/project-files/sales-kit/02-Jamieson-St-Floor-Plans-DRAFT.pdf, checked against the DA schedule), converted to images and labelled "Indicative, from DA drawings". (My call: keeps site and kit consistent.)
   The building drawing is a labelled diagram grouped by level, marked "Diagram, not to scale"; it does not claim where each home sits on the floor plate (the Queenslander sits at level 1 beside, not under, the three-storey block). No left/right key plan. (My call: the renders show the true massing; the diagram only organises the 7 homes.)
5. **Materials.** The DA material palette as swatches: Domain terracotta brick, white concrete, aluminium batten screens, perforated green aluminium, glass brick, white weatherboard. No interior finishes schemes (not in the DA): one line saying interior finishes will be announced.
6. **Bulimba.** Simple drawn map, not to scale, with only the DA-sourced destinations and distances.
7. **The team.** Builder: GAC / Geocal Constructions. Architect: Loucas Zahos Architects. Landscape: LAUDink. Developer: Harbour Street Development Pty Ltd. Short "design, develop, build" note only as far as true; no past-project list until GEOCAL confirms which to show (Verde, Bulimba 2023 is still marked "confirm" in the kit audit). (My call.)
8. **Register interest.** Full form: first name, last name, email, phone, buyer type (owner-occupier / investor / downsizer), home of interest (dropdown of the 7, prefilled from the sheet), preferred bedrooms, tick boxes "Please call me" and "I'd like to inspect", message, privacy consent. Success and error states on the page.
9. **Footer.** Disclaimer, seller entity, builder, privacy note.
Mobile: sticky "Register interest" bar showing the chosen home once one is picked.

## Form behaviour
- POST to Formspree endpoint (form ID from Anthony) via fetch; show inline confirmation "Thanks, we've got your details" and an error message with retry if it fails. Honeypot field for spam. Formspree delivers to anthonyridout77@gmail.com.
- Until the ID arrives, the form runs in a clearly marked test mode that does not send.

## Decided by me (Anthony can override)
- Working name "Jamieson Street" (the architect's title) until a name is chosen.
- Tech: plain HTML/CSS/JS (no framework), one page plus images, deployed as a Vercel static project. Images resized to WebP/JPEG at 1x/2x widths.
- Light design only (the palette is a deliberate single look); dark-mode support not required.
- Analytics: Vercel Web Analytics (cookie-less) on, nothing else.
- Visibility: deployed on a vercel.app address with noindex (robots meta + robots.txt) until the DA is approved and a name and domain are chosen. No password, so Anthony can share the link for testing.

## Privacy (Anthony to confirm)
Collection notice names the collecting entity and purpose (responding to the enquiry and sending project updates), says the details are sent via Formspree, and gives a contact email. Entity: Harbour Street Development Pty Ltd (approved). No full privacy policy page at test stage.

## Left to the builder
Exact crops, type scale, spacing, motion timing, SVG drawing details, image sizes, copy wording within these rules.

## Still needed from Anthony / GEOCAL (placeholders until then)
Project name, prices or price guide, release status, interior finishes, completion timing, sales agent, marketing floor plans, confirmation of which completed projects to show, domain name.
