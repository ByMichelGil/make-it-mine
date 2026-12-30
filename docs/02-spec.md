# Specification
Updated: 30 December 2026

## Exact flow
1. Paste routine text, try the English or Spanish sample, or open a shared link or QR code. Screenshot reading shipped 30 Dec 2026: on-device OCR, photo never uploaded.
2. Recognition runs immediately and tolerates emojis, hashtags and surrounding text.
3. Editable preview without an account. Matched exercise or three options, sets, reps, suggested load with a short explanation. Every row can swap to a same-muscle alternative (dumbbell and bodyweight first); a My gym toggle (Full gym / Dumbbells only / No machines) bulk-adapts the routine with changes listed and undoable; unrecognised names infer the likely muscle from English or Spanish keywords and suggest same-muscle exercises.
4. Connect Hevy with minimum scopes: read workouts and exercise history; read, create and edit routines and routine folders; read exercises and pinned notes.
5. Loads come from the user's own history. No history means an empty field and start light guidance, never an invented load.
6. Save as a new routine only after explicit approval. Existing workouts are never edited.
7. Share link and QR encode the routine. Whoever opens it receives it with their own suggested loads.
8. Back after a break scales the user's most recent workout gently by the break detected from its date (3–10 days ≈90%, 11–27 ≈80%, 28+ ≈70%; never asked). Trained under 3 days ago: honest no-need-to-scale message, older-workout picker, or manual scale-anyway adjustment. Same free-limit routine warning as paste mode before saving. Editable, not medical advice.

## Stack, zero cost
GitHub holds the code. Cloudflare Pages hosts the web app and its functions hold the Hevy client secret encrypted on the server. Tokens live in an encrypted HttpOnly cookie, never in page code, and no database is kept. Recognition is deterministic English and Spanish rules with a curated alias dictionary and fuzzy matching in the browser. Screenshot reading is planned for a later version and would run on the device; it is not part of the submitted build.

## Success measures
- Sample routine imported in under 60 seconds without help.
- At least 80 percent of exercises recognised across 30 real English and Spanish routine texts.
- A judge tests with their own Hevy account without instructions from the owner.
- Zero dollars spent. Zero user data stored on our server.

## Assumptions
People copy routine text from captions and messages. Their own history is enough to suggest loads. Creators share a link when it brings followers into their routine.

## Open questions
- Planned screenshot reading: speed and accuracy on a real iPhone with real captures, before it ships.
- Copying an Instagram caption gesture on a real iPhone, verified before the app teaches it.
- Hevy review timing for opening beyond ten connected accounts.
