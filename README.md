# Make It Mine

**Any routine. Your weights. Ready in Hevy.**

Make It Mine turns a routine you found anywhere into a routine in your Hevy account, with loads suggested from your own training history. Paste the routine text, review it, connect Hevy only when you are ready to save, and train.

Built by Michel Gil, known online as ByMichelGil, a tech and lifestyle creator and everyday Hevy user. Not a professional developer: he built the tool he needed himself, through vibe coding, after saving one routine too many and refusing to type it exercise by exercise.

Made for Hevy Labs, first edition. Main category: Utility.

## Why it exists

People save routines from creators, friends and messages every day, then face two problems in Hevy: typing every exercise by hand, and guessing loads because the creator's weights are not theirs. Make It Mine removes both. The routine arrives ready, with your weights.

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
- Minimum permissions: read workouts and exercise history, read and create routines, read exercises. Nothing else.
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

Version 1 is live at https://make-it-mine.pages.dev — paste a routine in English or Spanish, review the editable preview, connect Hevy at save time, get loads suggested from your own history, and save it as a new routine. Share links and QR codes carry the routine in the URL. **Back after a break** is live too: see a scaled example first, then connect Hevy, the break is detected from your most recent workout's date (never asked — the app already knows), and it comes back scaled gently — roughly 90, 80 or 70 percent of your last loads for a break of 3–10, 11–27 or 28+ days. Trained in the last 3 days? It says so honestly and offers an older workout as the base, or scaling anyway as a manual adjustment for illness or injury, floored to the nearest 2.5 kg plate so the deload always reduces the load, one set fewer on longer breaks — fully editable, saved as a new routine, never medical advice. Weights display in kg or lbs. The interface is in English by default with a full Spanish toggle (a Spanish routine suggests Spanish automatically until the user chooses). Weights written in the pasted routine ("4x8 @ 80kg", "185 lb") are used as a clearly labelled fallback when the user has no history for that exercise; their own history always wins, and beginners with neither get a conservative starting range with the weight field left empty. Supersets, AMRAP, timed sets and pyramids are detected, explained in the preview and noted in the saved routine instead of being silently flattened. Recognition tests: 118 of 118 exercises recognised across 30 English and Spanish routine texts, plus hostile generic-name cases and unit tests for the comeback scaling. Same-muscle substitution is live: dumbbell and glute-focused Spanish exercise names (hip thrust con mancuerna, puente de glúteo, patada de glúteo, abducción, curl femoral con mancuerna, elevación de talones) are recognised, every preview row can swap to a same-muscle alternative, and the My gym toggle bulk-adapts machine, barbell and cable exercises to dumbbell or bodyweight equivalents with the changes listed and undoable. Swapped exercises never inherit the old weight; guidance re-runs from your history for the new exercise. Screenshot reading is live: tap **Use a screenshot**, pick a photo of a routine, and it is read on the device in Spanish or English — the photo is never uploaded. Creators get a one-tap **Copy caption + link for followers** block for captions, stories and bios, so followers land with the routine preloaded and save in two to three taps; the app installs to the home screen and accepts Android share-sheet text. Recognition was validated against 45 real routine captions from Spanish-speaking fitness creator @alejacalderonfit: 136 of 137 exercise rows recognised (99.3%). Built and tested against her published routines — no endorsement by her is claimed. Visual identity: bold dark athletic in Hevy corporate colors (near-black, Hevy blue #267FE8, reef #C7FDA0 plate discs), hero demonstrating a Spanish back routine becoming a clean routine with your weights, one primary action and secondary tools collapsed under More options. Example routines rotate across back, push, glutes, shoulders and comeback chest. Submission target: 14 January 2027.

## How it differs from paid importers

Existing routine importers charge money, work from PDFs or spreadsheets, and copy the creator's loads. Make It Mine is free, needs no Hevy Pro (it connects through Hevy OAuth), understands routine text in Spanish and English, suggests **your** weights from **your** history instead of the creator's, and gives creators a share link and QR code so followers import the routine with their own loads.

## About the builder

Michel Gil (ByMichelGil) creates tech and lifestyle content in Spanish from Adelaide, Australia, and trains with Hevy. Make It Mine started as a creator's problem: routines worth doing, trapped in captions and messages, and loads that belonged to somebody else.
