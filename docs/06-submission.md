# Hevy Labs submission draft
Updated: 31 December 2026 · Michel Gil (ByMichelGil)

## Category
Utility (also eligible for Staff Favorite and Community Choice).

## Project name and one-liner
Make It Mine for Hevy — any routine, your weights, ready in Hevy. Paste it. Review it. Save it to Hevy.

Make It Mine for Hevy is an independent companion, not made, operated, sponsored or endorsed by Hevy.

## What it does
Hevy lets you copy a friend's routine in one tap — if it already lives in Hevy. Make It Mine is the missing bridge for routines that live outside Hevy, in screenshots, captions and coach messages, and it saves them as your own routine with your weights.

Hevy's own sharing already gives the recipient their own history weights when a routine lives inside Hevy. The gap is routines living outside Hevy — screenshots, captions, coach texts — where people still type every exercise by hand and guess loads, because the creator's weights are not theirs. Make It Mine is the bridge for those routines. Paste a routine in English or Spanish, open a shared link or QR code, or use a screenshot of the routine — read on the device, the photo is never uploaded. Review the recognised exercises, sets and reps in an editable preview — no account needed yet. Connect Hevy only when you are ready to save, and the new routine lands in your account with loads suggested from your own training history, each with a short reason, last time next to the suggestion — the same load as last time, or +2.5% when the top of the rep range was hit (last time 50 → suggested 50, or 52.5) — and Hevy's official exercise thumbnails visible before connecting — a static snapshot of the built-in library ships with the site, so they show in any city even on a cold cache — so every movement can be verified. Suggestions carry the date of your last session and soften honestly when that history is months old, never presenting an old load as recent. A second mode, Back after a break, protects your weekly streak after time away by turning your most recent workout into a gentler return routine scaled to the break detected from its date — it never asks how long you were away, because Hevy already knows. And because not every gym has every machine, every exercise can swap to a same-muscle alternative — dumbbell and bodyweight first — or the whole routine adapts at once with the My gym toggle (Dumbbells only / No machines), changes listed, undoable, and a swapped exercise is never given the old load as-is: it may be prefilled with a derived starting load (about 80% of a related exercise's load from your history, or the beginner-range minimum), labelled to check before saving.

I am Michel Gil, known online as ByMichelGil, a tech and lifestyle creator and everyday Hevy user in Adelaide. I am not a professional developer; I vibe coded the tool I needed after saving one routine too many and refusing to type it exercise by exercise.

## Why it is different
Paid importers exist, but they charge money and work from PDFs or spreadsheets; Hevy in ChatGPT needs a ChatGPT account. Make It Mine is free, needs no AI account, reads screenshots privately on the device, and respects Hevy's free tier as a feature — visible routine counter, clear warning before saving at the 4-routine limit, connect only at save time — needs no Hevy Pro because it connects through Hevy OAuth, understands Spanish and English routine text, suggests your weights from your history, and gives creators a share link and QR code so every follower imports the routine with their own loads.

## Testing instructions for judges
Under 60 seconds, on any phone or desktop browser. No install.

1. Open https://make-it-mine.pages.dev
2. Tap **English sample** or **Spanish sample**, or paste any routine text. The preview appears immediately, before any account connection.
3. Change a set, rep or weight. Remove an exercise and tap **Undo**. Search at the bottom to add one back. Switch kg/lbs if you prefer. Tap **Swap** on any exercise for same-muscle alternatives, or set **My gym** to **Dumbbells only** and watch machine and barbell exercises adapt, with undo.
4. Tap the save button and connect your own Hevy account. Hevy's consent screen shows the permissions: read workouts, read/create/edit routines and routine folders, read exercises and pinned notes.
5. Back in the app, loads are suggested from your history with the reason shown. Tap **Save to Hevy**. The routine appears in your Hevy app as a new routine. Nothing was saved before your approval, and your past workouts are untouched.
6. Optional: copy the share link, show the QR code, or use the creator copy options — caption text pointing to the link in bio for an Instagram post or Reel (captions there are not tappable), the link only for a bio Links field or story link sticker, or the full caption + link block for a DM or YouTube description. Open the link in a private window and repeat: the routine arrives preloaded with that account's own suggested weights, save bar in view. Or tap **Use a screenshot** and pick a photo of any routine — it is read on the device and never uploaded.
7. Optional: tap **Back after a break**. You see a scaled example first. Connect Hevy, check the detected break and the scaled loads from your most recent workout, and save. A new routine named "Back after a break — {your workout}" appears in Hevy.

Good to know while testing: a generic exercise name like "Remo" or "Curl" asks you to pick instead of guessing. A free Hevy account that already has 4 routines sees a clear warning before saving. An account with no history gets empty weights and "start light" guidance — or a clearly labelled fallback when the pasted routine itself carried a weight, and a swapped exercise may be prefilled with a derived starting load to check. Loads are never invented silently.

## Built against a real creator's routines
Make It Mine was tested against the published routines of a real Spanish-speaking fitness creator, @alejacalderonfit: 45 routine captions from her Instagram were run through the recogniser, and after adding the exercise names she actually uses, 136 of 137 exercise rows (99.3%) are recognised with correct sets and reps. That is an internal audit: the caption set is not included in the public repository, so the figure is not reproducible from the repo — the reproducible parser test is 118 of 118 across 30 routine texts (below). Her format is the product's home ground: Spanish, dumbbell and cable glute, back, leg and shoulder routines written for followers who train in ordinary gyms without every machine — exactly the audience Hevy's English-first ecosystem reaches least, and exactly the people who save routines they then never type in.

That is the distribution angle, in Hevy's own sharing culture: share your split. A creator copies the caption text for their post or Reel — pointing followers to the link in bio, because Instagram captions are not tappable — and pastes the link itself into their bio Links or a story link sticker (those fields take a URL only); the full caption + link block goes in DMs and YouTube descriptions, where links are tappable. Every follower lands with the routine preloaded, connects Hevy and saves it with their own weights. Each of those followers is a new or returning Hevy user arriving through a creator they already trust. To be clear about what is and is not claimed: this was built and tested against her published routines; she has not endorsed it and no promotion by her is promised. The point for Hevy is the channel it opens — Spanish-speaking fitness creators whose followers train with dumbbells — and a tool shaped by real routines from that world, not by a demo dataset.

## Privacy and technical summary
- Permissions as shown on Hevy's consent screen: read workouts; read, create and edit routines and routine folders; read exercises and pinned notes. No body measurements, no profile reading beyond the username Hevy returns at sign-in, no editing of saved workouts — routines are only created, never edited or deleted by the app.
- No database. Hevy tokens live in an encrypted HttpOnly cookie in the user's browser and are deleted on disconnect. The client secret exists only as an encrypted server-side variable, never in the repository or the browser.
- Recognition is deterministic English and Spanish rules with a curated alias dictionary, running in the browser. No language model runs in the product and no user data trains anything.
- Shared links and QR codes encode only the edited routine (title, exercises, sets, reps, structure), never an account, history or the creator's loads; a checksum in the link makes a truncated copy detectable instead of silently loading a shortened routine.
- Screenshot reading runs on the device (Tesseract.js, Spanish and English, lazy-loaded only when the button is tapped). The photo is never uploaded; only the OCR library and language data download, once, and are cached.
- Stack, zero running cost: GitHub holds the code, Cloudflare Pages hosts the app and its server functions. Public repository: https://github.com/ByMichelGil/make-it-mine
- Tests: 118 of 118 exercises recognised across 30 English and Spanish routine texts, hostile generic-name cases, and unit tests for the comeback scaling.

## Trailer cut (10–15 seconds)
Problem (0–3s): a routine trapped in a caption. Hevy connection (3–7s): paste, preview with thumbnails, connect Hevy. Benefit (7–15s): your weights fill in, save, routine open in Hevy. "Paste it. Review it. Save it to Hevy."

## Screenshot shot list
1. Home screen on a phone: tagline, paste box, English and Spanish sample buttons, Back after a break tab.
2. Editable preview with official Hevy exercise thumbnails (visible before connecting, from the shipped library snapshot), suggested weights shown as last time → suggested (same load, or +2.5% at the top of the rep range) with the reason under each exercise, muscle summary line, kg/lbs toggle visible.
3. The sticky save button after connecting, with the routine count warning if available.
4. Share link and QR code open on screen.
5. Back after a break: detected break (days and percentage) and scaled loads next to last-time numbers.
6. The saved routine open inside the Hevy app.

## Demo video script outline (60–90 seconds)
1. Hook (0–5s): a saved routine in a caption. "I save routines like this every week. Typing them into Hevy? No."
2. Paste (5–20s): copy the text, paste it into Make It Mine, preview appears instantly. Mention Spanish and English.
3. Your weights (20–40s): connect Hevy, loads fill in from my history with dated reasons. "The routine came from outside Hevy. The weights are mine."
4. Save (40–50s): one tap, routine open in Hevy, ready to train.
5. Share (50–65s): copy link, show QR. "My followers get the same routine with their weights."
6. Comeback (65–80s): Back after a break scales my last workout down gently.
7. Close (80–90s): "Paste it. Review it. Save it to Hevy. Any routine. Your weights. Ready in Hevy. Built by ByMichelGil for Hevy Labs, in the spirit of Hevy's mission to make humanity stronger — one less reason to skip the workout you already found."
