# Make It Mine for Hevy

**Any routine. Your weights. Ready in Hevy.**

**Paste it. Review it. Save it to Hevy.**

Make It Mine for Hevy is an independent companion, not made, operated, sponsored or endorsed by Hevy. Built by Michel Gil, known online as ByMichelGil, a tech and lifestyle creator and everyday Hevy user. Not a professional developer: he built the tool he needed himself, through vibe coding, after saving one routine too many and refusing to type it exercise by exercise.

Made for Hevy Labs, first edition. Main category: Utility.

## What

Hevy lets you copy a friend's routine in one tap — if it already lives in Hevy. Make It Mine does the same for the routine in a screenshot, a caption or a coach's message: paste it in English or Spanish (or open a shared link, QR code or screenshot), review it, connect Hevy only when you are ready to save, and it lands in your account as your own routine, with loads suggested from your own training history — shown the Hevy way, last time next to the suggestion: the same load as last time, or +2.5% when you hit the top of the rep range (last time 50 → suggested 50, or 52.5). Nothing is saved without your approval, and your past workouts are never changed.

## Problem

People save routines from creators, friends and messages every day. Hevy's own sharing already does the right thing inside Hevy — copy a friend's routine and it arrives with your history. The gap is routines that live outside Hevy, in screenshots, captions and coach texts: typing every exercise by hand, and guessing loads because the creator's weights are not theirs. Those routines have no bridge in.

## How it works with Hevy

Make It Mine connects through Hevy OAuth with the permissions on Hevy's consent screen (read workouts, read/create/edit routines and routine folders, read exercises and pinned notes) and creates new routines only — it never edits saved workouts and never deletes anything. Exercise names match Hevy's library, with Hevy's official exercise thumbnails shown before connecting from a static snapshot of the built-in library shipped with the site, so they appear in any city even on a cold cache so you can verify each movement, plain-language names beside Hevy titles, and closest-match labels when Hevy has no exact exercise. Free, no Hevy Pro needed: the free tier is respected as a feature, with a visible routine counter and a clear warning before saving when a free account already has 4 routines. Second mode, **Back after a break**, protects your weekly streak after time away: it scales your most recent workout to the break detected from its date, fully editable, never medical advice.

## Why it exists

Routines living outside Hevy — screenshots, captions, coach texts — still mean typing every exercise by hand and guessing loads. Make It Mine is the bridge for those: the routine arrives ready, with your weights, in English or Spanish, free with no Hevy Pro.

## How it works

1. Paste a routine in English or Spanish, or open a shared Make It Mine link.
2. Review the recognised exercises, sets and reps. Fix anything with one tap. Every exercise has a **Swap** button offering same-muscle alternatives, dumbbell and bodyweight first, and a **My gym** toggle (Full gym / Dumbbells only / No machines) adapts the whole routine to the equipment you actually have, showing every change with undo. An exercise we do not recognise still suggests same-muscle options instead of dead-ending.
3. Connect your Hevy account. Loads are suggested from your own history, with a short reason for each suggestion.
4. Approve, and a new routine is created in your Hevy account. Nothing is saved without your approval.
5. Share your routine as a link or QR code. Whoever opens it gets the same routine with their own suggested weights.

Second mode: **Back after a break** creates a gentler version of your usual routine, scaled to the break detected from its date. Fully editable, never medical advice.

## Principles

- Value before account: see your routine recognised before connecting Hevy.
- One main action per screen. If it takes more than 60 seconds, it is wrong.
- An unrecognised exercise never blocks the flow. Three options, one tap.
- Minimum permissions, as shown on Hevy's consent screen: read workouts; read, create and edit routines and routine folders; read exercises and pinned notes. The app itself only creates new routines; it never edits or deletes anything.
- No database of our own. No training data. No secrets in this repository.

## Documentation

- [Product brief](docs/00-brief.md)
- [Pitch and scope](docs/01-pitch.md)
- [Specification](docs/02-spec.md)
- [Plan and decisions](docs/03-plan.md)
- [Privacy](docs/04-privacy.md)
- [Testing guide](docs/05-testing.md)
- [Submission draft](docs/06-submission.md)

## Status

Version 1 is live at https://make-it-mine.pages.dev — paste a routine in English or Spanish, review the editable preview, connect Hevy at save time, get loads suggested from your own history, and save it as a new routine. Share links and QR codes carry the routine in the URL. **Back after a break** is live too: see a scaled example first, then connect Hevy, the break is detected from your most recent workout's date (never asked — the app already knows), and it comes back scaled gently — roughly 90, 80 or 70 percent of your last loads for a break of 3–10, 11–27 or 28+ days. Trained in the last 3 days? It says so honestly and offers an older workout as the base, or scaling anyway as a manual adjustment for illness or injury, rounded to a real gym step (0.5 kg under 10 kg, 1 kg under 40 kg, 2.5 kg above) and always strictly below the last load, with untouched muscles named when recent training hides an old split, one set fewer on longer breaks — fully editable, saved as a new routine, never medical advice. Weights display in kg or lbs. The interface is in English by default with a full Spanish toggle (a Spanish routine suggests Spanish automatically until the user chooses). Weights written in the pasted routine ("4x8 @ 80kg", "185 lb") are used as a clearly labelled fallback when the user has no history for that exercise; their own history always wins, and beginners with neither get a conservative starting range with the weight field left empty — except a swapped exercise, which may be prefilled with a derived starting load (see below) to check and adjust. Supersets, AMRAP, timed sets and pyramids are detected, explained in the preview and noted in the saved routine instead of being silently flattened. Recognition tests: 118 of 118 exercises recognised across 30 English and Spanish routine texts, plus hostile generic-name cases and unit tests for the comeback scaling. Same-muscle substitution is live: dumbbell and glute-focused Spanish exercise names (hip thrust con mancuerna, puente de glúteo, patada de glúteo, abducción, curl femoral con mancuerna, elevación de talones) are recognised, every preview row can swap to a same-muscle alternative, and the My gym toggle bulk-adapts machine, barbell and cable exercises to dumbbell or bodyweight equivalents with the changes listed and undoable. A swapped exercise never copies the old exercise's load as-is; it may be prefilled with a derived starting load — about 80% of a related exercise's load from your history, or the minimum of the beginner range — clearly labelled, so check it before saving. Guidance re-runs from your history for the new exercise. Screenshot reading is live: tap **Use a screenshot**, pick a photo of a routine, and it is read on the device in Spanish or English — the photo is never uploaded. Creators get copy options split by destination, because Instagram captions are not tappable: caption text pointing to the link in bio for posts and Reels, the link only for the bio Links field or a story link sticker (those fields take a URL only), and the full caption + link block for DMs and YouTube descriptions, where links are tappable. Followers land with the routine preloaded, connect Hevy and save it with their own weights. An Android share target and home-screen install are implemented but ⚠️ not yet verified on a real Android device. Recognition was checked in an internal audit against 45 real routine captions from Spanish-speaking fitness creator @alejacalderonfit: 136 of 137 exercise rows recognised (99.3%). That caption set is not included in this repository, so the figure is not reproducible from the repo; the reproducible parser test is 118 of 118 across 30 routine texts. Built and tested against her published routines — no endorsement by her is claimed. Visual identity: bold dark athletic inspired by Hevy's blue-on-dark UI (near-black, blue accent, reef plate discs), hero demonstrating a Spanish back routine becoming a clean routine with your weights, one primary action and secondary tools collapsed under More options. Examples are static: a Spanish back hero, an English push sample, a Spanish glute sample and a comeback chest example. Submission target: 14 January 2027.

## How it differs from paid importers

Existing routine importers charge money and work from PDFs or spreadsheets. Hevy in ChatGPT exists too, but needs a ChatGPT account. Make It Mine is free, needs no Hevy Pro and no AI account (it connects through Hevy OAuth), understands routine text in Spanish and English, reads screenshots privately on the device, suggests **your** weights from **your** history — softened honestly when that history is months old — and gives creators a share link and QR code so followers import routines that live outside Hevy with their own loads.

## About the builder

Michel Gil (ByMichelGil) creates tech and lifestyle content in Spanish from Adelaide, Australia, and trains with Hevy. Make It Mine started as a creator's problem: routines worth doing, trapped in captions and messages, and loads that belonged to somebody else.
