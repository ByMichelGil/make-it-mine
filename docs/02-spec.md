# Specification
Updated: 30 December 2026

## Exact flow
1. Paste routine text, try the English or Spanish sample, or open a shared link or QR code. Screenshot reading shipped 30 Dec 2026: on-device OCR, photo never uploaded.
2. Recognition runs immediately and tolerates emojis, hashtags and surrounding text.
3. Editable preview without an account. Matched exercise or three options, sets, reps, suggested load with a short explanation. Every row can swap to a same-muscle alternative (dumbbell and bodyweight first); a My gym toggle (Full gym / Dumbbells only / No machines) bulk-adapts the routine with changes listed and undoable; unrecognised names infer the likely muscle from English or Spanish keywords and suggest same-muscle exercises.
4. Connect Hevy with the permissions shown on Hevy's consent screen: read workouts; read, create and edit routines and routine folders; read exercises and pinned notes. The app itself only creates new routines; it never edits or deletes anything.
5. Loads come from the user's own history: the same load as last time, or +2.5% when the top of the rep range was hit (last time 50 → suggested 50, or 52.5). No history means a labelled fallback if the pasted routine carried a weight, otherwise an empty field and start-light guidance — except a swapped exercise, which may be prefilled with a derived starting load (about 80% of a related exercise's load, or the beginner-range minimum), labelled to check before saving.
6. Save as a new routine only after explicit approval. Existing workouts are never edited.
7. Share link and QR encode the edited routine (title, exercises, sets, reps and structure — never the creator's weights). Whoever opens it receives it with their own suggested loads. Creator copy is split by destination: Instagram post/Reel captions are not tappable, so the caption points to the link in bio; the bio Links field and story link sticker take the link only; the full caption + link block is for DMs and YouTube descriptions.
8. Back after a break reads the user's recent workouts (up to eight offered in a picker, most recent by default) and scales the chosen one gently by the break detected from its date (3–10 days ≈90%, 11–27 ≈80%, 28+ ≈70%; never asked). Trained under 3 days ago: honest no-need-to-scale message, older-workout picker, or manual scale-anyway adjustment. Same free-limit routine warning as paste mode before saving. Editable, not medical advice.

## Stack, zero cost
GitHub holds the code. Cloudflare Pages hosts the web app and its functions hold the Hevy client secret encrypted on the server. Tokens live in an encrypted HttpOnly cookie, never in page code, and no database is kept. Recognition is deterministic English and Spanish rules with a curated alias dictionary and fuzzy matching in the browser. Screenshot reading shipped 30 Dec 2026 and runs on the device (Tesseract.js, Spanish and English, lazy-loaded when the button is tapped); the photo is never uploaded, only the OCR library and language data download once and are cached.

## Success measures
- Sample routine imported in under 60 seconds without help.
- At least 80 percent of exercises recognised across 30 real English and Spanish routine texts.
- A judge tests with their own Hevy account without instructions from the owner.
- Zero dollars spent. Zero user data stored on our server.

## Assumptions
People copy routine text from captions and messages. Their own history is enough to suggest loads. Creators share a link when it brings followers into their routine.

## Open questions
- Screenshot reading (shipped): speed and accuracy measured on a real iPhone with real captures.
- Copying an Instagram caption gesture on a real iPhone, verified before the app teaches it.
- Hevy review timing for opening beyond ten connected accounts.
