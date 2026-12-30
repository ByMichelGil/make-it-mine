# Hevy Labs submission draft
Updated: 30 December 2026 · Michel Gil (ByMichelGil)

## Category
Utility (also eligible for Staff Favorite and Community Choice).

## Project name and one-liner
Make It Mine — any routine, your weights, ready in Hevy.

## What it does
People save routines from creators, friends and messages every day, then face typing every exercise into Hevy by hand and guessing loads, because the creator's weights are not theirs. Make It Mine removes both problems. Paste a routine in English or Spanish, or open a shared link or QR code. Review the recognised exercises, sets and reps in an editable preview — no account needed yet. Connect Hevy only when you are ready to save, and the new routine lands in your account with loads suggested from your own training history, each with a short reason. A second mode, Back after a break, turns your most recent workout into a gentler return routine scaled to your time away. And because not every gym has every machine, every exercise can swap to a same-muscle alternative — dumbbell and bodyweight first — or the whole routine adapts at once with the My gym toggle (Dumbbells only / No machines), changes listed, undoable, weights never copied across equipment.

I am Michel Gil, known online as ByMichelGil, a tech and lifestyle creator and everyday Hevy user in Adelaide. I am not a professional developer; I vibe coded the tool I needed after saving one routine too many and refusing to type it exercise by exercise.

## Why it is different
Paid importers exist, but they charge money, work from PDFs or spreadsheets, and copy the creator's loads. Make It Mine is free, needs no Hevy Pro because it connects through Hevy OAuth, understands Spanish and English routine text, suggests your weights from your history, and gives creators a share link and QR code so every follower imports the routine with their own loads.

## Testing instructions for judges
Under 60 seconds, on any phone or desktop browser. No install.

1. Open https://make-it-mine.pages.dev
2. Tap **English sample** or **Spanish sample**, or paste any routine text. The preview appears immediately, before any account connection.
3. Change a set, rep or weight. Remove an exercise and tap **Undo**. Search at the bottom to add one back. Switch kg/lbs if you prefer. Tap **Swap** on any exercise for same-muscle alternatives, or set **My gym** to **Dumbbells only** and watch machine and barbell exercises adapt, with undo.
4. Tap the save button and connect your own Hevy account. Hevy shows the three permissions: read workouts and exercise history, read/create/edit routines, read exercises.
5. Back in the app, loads are suggested from your history with the reason shown. Tap **Save to Hevy**. The routine appears in your Hevy app as a new routine. Nothing was saved before your approval, and your past workouts are untouched.
6. Optional: copy the share link or show the QR code, open it in a private window, and repeat. The routine arrives with that account's own suggested weights.
7. Optional: tap **Back after a break**. You see a scaled example first. Connect Hevy, choose how long you were away, check the scaled loads from your most recent workout, and save. A new routine named "Back after a break — {your workout}" appears in Hevy.

Good to know while testing: a generic exercise name like "Remo" or "Curl" asks you to pick instead of guessing. A free Hevy account that already has 4 routines sees a clear warning before saving. An account with no history gets empty weights and "start light" guidance, never invented loads.

## Privacy and technical summary
- Minimum OAuth scopes: read-workout, modify-routine, read-exercise. No body measurements, no profile reading beyond the username Hevy returns at sign-in, no editing of saved workouts — routines are only created.
- No database. Hevy tokens live in an encrypted HttpOnly cookie in the user's browser and are deleted on disconnect. The client secret exists only as an encrypted server-side variable, never in the repository or the browser.
- Recognition is deterministic English and Spanish rules with a curated alias dictionary, running in the browser. No language model runs in the product and no user data trains anything.
- Shared links and QR codes encode only the routine text, never an account, history or loads.
- Screenshot reading is planned, not shipped in this build.
- Stack, zero running cost: GitHub holds the code, Cloudflare Pages hosts the app and its server functions. Public repository: https://github.com/ByMichelGil/make-it-mine
- Tests: 118 of 118 exercises recognised across 30 English and Spanish routine texts, hostile generic-name cases, and unit tests for the comeback scaling.

## Screenshot shot list
1. Home screen on a phone: tagline, paste box, English and Spanish sample buttons, Back after a break tab.
2. Editable preview with suggested weights and the reason under each exercise, kg/lbs toggle visible.
3. The sticky save button after connecting, with the routine count warning if available.
4. Share link and QR code open on screen.
5. Back after a break: time-away choices and scaled loads next to last-time numbers.
6. The saved routine open inside the Hevy app.

## Demo video script outline (60–90 seconds)
1. Hook (0–5s): a saved routine in a caption. "I save routines like this every week. Typing them into Hevy? No."
2. Paste (5–20s): copy the text, paste it into Make It Mine, preview appears instantly. Mention Spanish and English.
3. Your weights (20–40s): connect Hevy, loads fill in from my history with reasons. "Not the creator's weights. Mine."
4. Save (40–50s): one tap, routine open in Hevy, ready to train.
5. Share (50–65s): copy link, show QR. "My followers get the same routine with their weights."
6. Comeback (65–80s): Back after a break scales my last workout down gently.
7. Close (80–90s): "Any routine. Your weights. Ready in Hevy. Built by ByMichelGil for Hevy Labs."
