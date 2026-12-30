# Plan and decisions
Updated: 30 December 2026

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

- 30 Dec 2026: version 1 shipped. Paste and sample routine, deterministic English and Spanish recognition with a curated alias dictionary, editable preview before connecting, Hevy sign-in with encrypted cookie tokens, load suggestions from the user's own history, save as a new routine only, share link in the URL fragment. Parser tests pass 118 of 118 exercises across 30 routine texts. Screenshot reading and Back after a break remain next, only if they pass real-device tests.

## Open risks
Hevy review timing beyond ten accounts, Hevy rate limits behind shared hosting, free account routine limits, single use rotating refresh tokens.
