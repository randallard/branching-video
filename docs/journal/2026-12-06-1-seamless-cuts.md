# 2026-12-06 (1): seamless cuts, one load per video

Branch `seamless-cuts`, off `main` at `84fdcac`. The work is commit `147f17c`; Ryan approved the
commit 2026-12-06. The decision is [ADR-0041](../adr/0041-one-load-per-video-and-the-player-ends-each-step.md),
which supersedes ADR-0040.

## What Ryan asked for
He watched the Big Buck Bunny cuts on real YouTube and picked option B from Q1 in journal
2026-12-04-4, after weighing it against C. He asked for three things:
1. The black frame at each cut should go.
2. **Continue** shouldn't jump. It should take the buttons down and keep playing.
3. After a deep dive, play should go on from where the video left off. The point the buttons
   appeared would do, but it shouldn't repeat more than a few seconds.

## Measured first, on real YouTube
A second, muted IFrame player on the live player page, removed afterwards:
- `getCurrentTime()` changed every ~10 ms, by ~0.01 s, over 3 s of play. The API extrapolates
  between `infoDelivery` messages, so polling at 50 ms finds an end to within 50 ms.
- Straight after `seekTo(100)` from 34.53, the same reading came back, 34.53. It read 100
  within 50 ms, buffered for about 400 ms, then played. That stale first reading is what
  `staleRead` guards against.
- A seek to 250 from 400 (not buffered) kept the frame from 400 on screen while it buffered,
  then showed the new one. There was no black frame. The black frame is from the reload only.

## Done, test first
- **Core** (`src/core/playback.ts`):
  - Two new reducer fields: `next` (the step already chosen to play on into) and `held` (paused
    at the step's end).
  - Two new actions: `commit` and `hold`.
  - New pure rules: `reachedEnd`, `playsOnFrom`, `continuesInto` and `staleRead`.
  - `seekFits`, `pastEnd` and the backstop tolerance are gone.
  - Three new properties and three example tests.
  - The properties found two bugs before the shell was touched. A navigation to a missing step
    kept `next` and `held`. And after a commit, the choices could go up again. Both are fixed: a
    miss clears both fields, and `show-choices` does nothing once `next` is set.
- **Shell** (`src/pages/player.ts`):
  - It loads each video once with no `endSeconds`, and polls at 50 ms.
  - It ends steps itself, and holds (pauses) at an end with choices, an end screen or the wrap.
  - It re-pauses if YouTube's play button is pressed during a hold. The countdown runs while
    held.
  - Choices go through `choose`, which commits when the target continues from the step's end and
    navigates otherwise.
- **e2e fake:**
  - The first reading after a seek or load is now the old clock, as measured.
  - Every seek and load is logged (`ytCalls`).
  - New fixture `seamless.json`, the Big Buck Bunny show with a fake video id.
  - 5 new tests: Continue plays on with no seek, the countdown's default plays on the same way, a
    deep dive and back are seeks and back past the cue plays on into the default, a default aside
    plays straight on, and a hold with the countdown running.
  - "Pausing freezes the countdown" now uses a mid-segment countdown, since an end-of-step
    countdown runs while held.
- **Studio:** the stale reading broke `studio.e2e.ts`'s arrow-key test once in three runs. Two
  quick presses started the second seek from the clock before the first. That's a real bug on
  real YouTube too, and the fake now shows it. `seekToTime` remembers where each seek came from,
  and `currentTime` reads a stale value as the seek's target.
- **Gates (local):** 170 unit tests, tsc, eslint with 0 warnings, casts, docs hygiene, and 86 e2e
  passing on three runs in a row. pnpm can't take its store lock in the sandbox, so the tools ran
  from `node_modules/.bin`, with `vite preview` started by hand for Playwright.

## Walked on real YouTube
On Ryan's dev server, with every `seekTo`, `loadVideoById` and `pauseVideo` logged:

| Cut | What happened |
|---|---|
| chapter-1, choices at 50 | They came up at 50.05. |
| Continue clicked at 56.35 | The choices went. The video played on, with no call to YouTube. |
| chapter-1 → chapter-2 at 60 | Moved on at 60.05, with no seek. |
| chapter-2 → default aside (90 → 110) | Seek at 90.02. It buffered for 50 ms and showed no black frame. |
| default aside → outro at 130 | Moved on at 130.01, with no seek. |
| outro end at 160 | Paused at 160.01 under the end screen. |
| Watch from the beginning | Seek to 0 from the hold. |
| intro → chapter-1 at 30 | Moved on at 30.04, with no seek. |
| Deep dive at 51.38 | Seek to 90. |
| aside end at 110 → back | Seek to 51.38 at 110.02. No choices came back. |
| chapter-1 end at 60, after the return | Played on into chapter-2 at 60.02, with no question. |

Autoplay with sound was blocked after a navigation with no click, so the walk ran muted. That's
the browser's autoplay policy, not this change.

## Q1–Q3 from journal 2026-12-04-4
- **Q1, the reload flash:** B, done.
- **Q2, a resumed step's choices waiting with no countdown:** back past the cue, the step plays
  on into its default. With no default, it holds under its choices.
- **Q3, the backstop's overrun:** gone. The player ends every step itself, at the 50 ms poll.

## Next
1. Ryan checks it in his browser: the cuts above, and the feel at Continue and at a hold.
2. Push the branch and open the PR. Auto-merge isn't on for PRs we open
   (only Renovate's), so merge it by hand or turn auto-merge on for it.
3. The open docs PR #81 still holds the 2026-12-04 PROGRESS lines. This branch's PROGRESS line
   sits above them, so whichever merges second needs those lines merged by hand.
4. C2, in cycle-in.
