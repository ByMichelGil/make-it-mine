# Plan and decisions
Updated: 31 December 2026

## Current state (31 Dec 2026)
Comeback reads the user's recent workouts — up to eight offered in a picker, most recent by default — and the adjustment is a visible card, not a collapsed control. Screenshot OCR is shipped (on-device, photo never uploaded). Creator sharing encodes the edited routine with a checksum and splits copy by destination (Instagram captions are not tappable: caption points to link in bio, link only for bio/story, full block for DM/YouTube). Android install/share-sheet behaviour is implemented but ⚠️ not yet verified on a real device. Dated entries below are history; where they say otherwise, this section wins.

## Tasks in order, each with a verifiable done state
1. Owner approves brief, pitch, specification, name and Utility category.
2. Public GitHub repository and separate Cloudflare project, giving the web address.
3. Register Make It Mine in the Hevy developer portal with the web callback address and minimum scopes.
4. Recognition engine tested against 30 real routine texts. Eighty percent gate.
5. Editable preview with one tap correction.
6. Hevy sign-in, history reading and load suggestions against a real account with 112 workouts.
7. Save routine, share link and QR, Back after a break.
8. Screenshot reading only if it passes on a real iPhone. Optional Apple Shortcut only if a day remains.
9. Test with real people inside the ten account limit, then request Hevy review.
10. Judge ready README, three screenshots, short demo video, submit 14 January 2027.

## Decisions
- 30 Dec 2026: Make It Mine chosen after ten research iterations and a 100 user simulation.
- 30 Dec 2026: value before account. Connect Hevy only at save time.
- 30 Dec 2026: screenshot is an optional rescue, shared link and QR are the lowest friction path.
- 30 Dec 2026: deterministic recognition, no runtime language model. Models help offline with the alias dictionary and tests.
- 30 Dec 2026: GitHub for code, Cloudflare for hosting and the encrypted secret. Separate project, no effect on the owner's ByMichelGil site.
- 30 Dec 2026: public repository, everything in English, calm professional delivery. Every open doubt is checked against how the 100 simulated users would react.
- 30 Dec 2026: public identity is ByMichelGil, tech creator and Hevy user who vibe coded the tool he needed. The story leads promotion; product and documentation stay professional.
- 30 Dec 2026: the goal is winning Hevy Labs with a working demonstration Hevy can adopt, credited to Michel Gil. Not a competing business.

- 30 Dec 2026: version 1 shipped. Paste and sample routine, deterministic English and Spanish recognition with a curated alias dictionary, editable preview before connecting, Hevy sign-in with encrypted cookie tokens, load suggestions from the user's own history, save as a new routine only, share link in the URL fragment. Parser tests pass 118 of 118 exercises across 30 routine texts. Screenshot reading remains next, only if it passes real-device tests. (Superseded later on 30 Dec 2026: on-device OCR shipped — see the friction round below.)
- 30 Dec 2026: Back after a break shipped. Second main button beside the paste flow; requires Hevy connection and returns to the mode after sign-in. Reads recent workouts (up to eight offered in a picker, most recent by default; originally most-recent only), scales loads to roughly 90/80/70 percent by time away (rounded to 2.5 kg, one set fewer when sets are 4+ on longer breaks), every value editable, plain not-medical-advice note, saves as a new routine named "Back after a break — {workout}". Scaling logic is a pure module with unit tests. No workout history shows a friendly message and the sample routine.

- 30 Dec 2026: critical iteration round after three independent reviews (adversarial code review, 100 user simulation, judge critique). Single-refresh token flow so parallel calls cannot burn the rotating refresh token; exercise library cached at the edge within free-tier subrequest limits; parser hardened against freezes and silent wrong matches (generic one-word names ask instead of guessing); CSRF, input validation and security headers; kg/lbs toggle; sticky one-gesture save; free-account routine-limit warning before saving; exercise search with undo; share QR code; English and Spanish samples; comeback example before connecting. Screenshot reading explicitly marked planned, not shipped, everywhere. (Superseded later on 30 Dec 2026, when on-device OCR shipped.)

- 30 Dec 2026: simulation round 2 fixes. Pasted weights parsed EN/ES in kg and lbs as labelled fallback (history wins); full Spanish UI toggle with English default and auto-suggest on Spanish routines; conservative beginner starting ranges with empty weight field (a swapped exercise may instead be prefilled with a derived starting load to check); supersets, AMRAP, timed sets and pyramids surfaced in preview and saved routine note; pre-connect expectation line and step-by-step free-limit delete guidance (the API cannot delete routines); comeback scaling percentages explained in one line per break length.

- 30 Dec 2026: muscle and equipment substitution, from a real dumbbell-only lifter who believed her exercises were not in Hevy. Dumbbell and glute-focused Spanish aliases added (hip thrust con mancuerna, puente de glúteo, patada de glúteo, abducción, curl femoral con mancuerna, elevación de talones); titles verified against Hevy's published exercise list where possible, with a unique reversed-equipment resolution fallback (Hip Thrust (Dumbbell) / Dumbbell Hip Thrust) where the exact title is unverified. Every recognised exercise carries a primary muscle and equipment tag; Swap offers same-muscle alternatives, My gym bulk-adapts with undo, unknown names infer muscle from keywords. Swaps re-run guidance for the new exercise; the old load is never copied as-is across equipment — a swapped row may be prefilled with a derived starting load (about 80% of a related load from history, or the beginner-range minimum), labelled to check before saving.

## Open risks
Hevy review timing beyond ten accounts, Hevy rate limits behind shared hosting, free account routine limits, single use rotating refresh tokens.
- 30 Dec 2026: friction round toward 1–3 taps. Tap audit in docs/07-friction-audit.md. Shipped: on-device screenshot OCR (Tesseract.js lazy-loaded, ES+EN, photo never uploaded, Live Text fallback), creator caption block, PWA manifest + install hint + Android share target (implemented; ⚠️ install and share-sheet behaviour not yet verified on a real Android device), paste-blocked rescue overlay, remembered gym mode, save-bar auto-focus for link arrivals. Alejita evidence pack in submission draft: 45 real routine captions, 136/137 rows recognised in an internal audit (caption set not in this repository, so not reproducible from the repo), no endorsement claimed.

- 30 Dec 2026: Michel chose mockup B (bold dark athletic) inspired by Hevy's blue-on-dark UI so it feels native to Hevy; hero before/after, plate discs, one primary action, options collapsed. Examples varied beyond leg day (back hero, push sample, glute Spanish sample, shoulders placeholder, chest comeback). Round-4 fixes: lbs default en-US, pre-OAuth checklist, swap weight prefill, OCR cleanup, free-limit Open Hevy / I'm back state, shared-link landing banner.

- 30 Dec 2026: comeback fixes from Michel's real test. Break length is now detected from the last workout's date (3–10 days ≈90%, 11–27 ≈80%, 28+ ≈70%) instead of asking with buttons — the app already knows, and asking invited nonsense answers (his last workout was that same day). Trained under 3 days ago: honest no-need-to-scale message with an older-workout picker (recent workouts from the same endpoint) or scale-anyway manual adjustment for illness/injury; adjustment is a visible card on the comeback screen (originally secondary under a collapsed control). Comeback now shows the same free-limit 4-routine warning with Open Hevy / I'm back guidance as paste mode before saving, count refetched on entry and after save. Hero EN/ES localization published in the same push.
