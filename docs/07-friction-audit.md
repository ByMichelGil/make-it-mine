# Import friction audit — taps from reel to saved routine
Updated: 30 December 2026. Tap = one deliberate touch, excluding typing
and Hevy's own login screens. Counts are design audits, not user
measurements.

## Paths today (after this round)
| Path | Taps | Steps |
|---|---|---|
| (a) Follower, creator link in bio/story, first time | 3 | tap link → tap Connect Hevy and save → approve on Hevy → routine saved (preview preloaded, save bar auto-focused) |
| (a2) Follower, creator QR on screen/print | 3 | scan → connect/save → approve |
| (b) Follower copying an Instagram caption | 6–8 | open caption → select/copy (often blocked in-app) → switch app/browser → Paste (or long-press rescue, 2 taps) → connect/save → approve |
| (c) Screenshot of a reel/caption | 5 | screenshot (hardware) → open app → Use a screenshot → pick photo → connect/save → approve. OCR runs on-device; photo never uploaded |
| (d) Returning connected user with creator link | 2 | tap link → tap Save. Language, units and gym mode remembered; save bar scrolls into view |
| (d2) Returning user, home-screen icon + paste | 3 | icon → Paste → Save |
| Android share sheet (installed PWA) | 3–4 ⚠️ | Share → Make It Mine → connect/save → approve. Implemented but not yet verified on a real Android device (install criteria and share-sheet appearance unconfirmed). iOS Safari has no Web Share Target, so iPhone uses link/QR/screenshot |
| Back after a break (connected) | 2 | tab → Save (break auto-detected from last workout date) |
| Sample/judge path | 2–3 | sample → connect/save → approve |

## Before this round
Creator link first time was 4–5 taps (no auto-focus, gym/language not
remembered); caption copy 7–9 with a dead-end when iOS blocked paste;
screenshot path did not exist (manual typing, 2–5 minutes); returning
user 3–4 taps with re-choosing settings. Creator had no caption-ready
block, so the link rarely reached the caption where followers are.

## Removable taps already removed
Connect-at-save instead of connect-first; value preview before account;
routine preloaded from link/QR/share target; remembered language, units
and gym mode; sticky save bar auto-scrolled into view for link arrivals;
one-tap creator caption block; paste-blocked rescue overlay teaching the
long-press gesture; install hint for one-tap return.

## Remaining friction outside our control
Hevy OAuth login (forgotten passwords), iOS paste blocking and lack of
Web Share Target, Instagram caption copy restrictions, free-plan
4-routine limit. Screenshot OCR first use downloads the OCR library and
Spanish/English language data once (cached after); recognition speed on
a real iPhone is not yet measured.
