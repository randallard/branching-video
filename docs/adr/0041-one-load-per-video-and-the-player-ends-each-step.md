# ADR-0041: One load per video, and the player ends each step itself
- Status: Accepted
- Date: 2026-12-06
- Deciders: Ryan (Q1 option B in journal 2026-12-04-4, chosen 2026-12-06)

Supersedes [ADR-0040](0040-a-step-seeks-only-when-the-held-end-is-its-own.md).

## Context
Under ADR-0040, every cut to a different step of the same video reloads it with `loadVideoById`
and that step's `endSeconds`, because real YouTube keeps the `endSeconds` a video was loaded with
across seeks. Each reload shows a black frame. On 2026-12-06 Ryan watched those cuts on real
YouTube and asked for:
- the flash to go;
- **Continue** not to jump: it should take the buttons down and let the video keep playing;
- the way back from a deep dive to continue from where the video left off, repeating no more
  than a few seconds.

Journal 2026-12-04-4 gave three options: A, keep the flash; B, never pass `endSeconds`, so every
step change is a seek and the player finds each end; C, fade a cover over the reload. C only
hides the reload, and it can't give a Continue that keeps playing, so B was chosen.

Measured on real YouTube on 2026-12-06 (journal 2026-12-06-1):
- `getCurrentTime()` moves about every 10 ms while playing, so the player can find an end
  itself to within its poll interval.
- A seek, even to a part of the video that isn't buffered yet, keeps the last frame on screen
  while it buffers. There's no black frame.
- The first reading after a `seekTo` is still the clock from before the seek. The next one,
  within 50 ms, is right.

## Decision
- **A video is loaded once,** with `loadVideoById({ videoId, startSeconds })` and no
  `endSeconds`. A step in the video already loaded either plays on, when the clock is already at
  its start (`playsOnFrom`, within 0.5 s), or seeks. Only a step in a different video loads.
- **The player ends every step itself.** It polls every 50 ms and ends the step when the clock
  reaches `end` (`reachedEnd`). YouTube's ENDED now means only the end of the whole video, with
  `endIsReal` guarding it as before. A reading equal to the clock before the last seek or load is
  skipped (`staleRead`).
- **A step's end holds the video** when there's something to wait on: choices, an end screen, or
  the wrap. The player pauses the video (`hold`, a reducer field), the countdown runs while it's
  held, and YouTube's own play button can't run it on under the choices.
- **A choice whose target starts where this step ends** (same video, `continuesInto`) is answered
  by playing on (`commit`): the choices go, the step plays out, and at its end it moves into the
  target with no seek. The countdown's default takes the same path. Any other choice goes at
  once.
- **The way back from a deep dive** seeks to the branch point, which is the clock when the viewer
  left (it already was). Back past the step's choice cue, the choices count as answered, so at
  the step's end it plays on into its default (`next`, set by `resume`). With no default, it holds
  at the end under the choices as before. This answers Q2 in journal 2026-12-04-4.
- `next` and `held` are fields of the `playback.ts` reducer (ADR-0036), with property tests:
  - every entry to a step clears them, except that a resume past the cue sets `next` to the
    default;
  - only a `commit` changes `next` within a step, and only while the choices are up;
  - only a `hold` holds, never in loop mode;
  - once `next` is chosen, no choices go up again.
- `seekFits`, `pastEnd` and the 0.25 s backstop tolerance are removed. The player ends steps
  itself, so there is no backstop. This answers Q3 in journal 2026-12-04-4.

## Alternatives considered
- **C, fade a cover over each reload.** It's smaller, but the reload still happens behind the
  cover. Every cut would still pause while YouTube reloads, and Continue would still be a jump.
- **Keep ADR-0040 and only change Continue.** Continue would still reload at the step's end,
  with the flash.
- **Extrapolate the clock between readings** for exact ends. YouTube's readings already move
  every 10 ms, and a 50 ms poll ended every step on the walk within 20 ms. It isn't needed.

## Consequences
- On the Big Buck Bunny walk on real YouTube (journal 2026-12-06-1):
  - forward cuts between neighbouring steps (30, 60, 130) play on with no seek;
  - cuts that jump (90 → 110, the deep dive and back) are seeks with no black frame;
  - ends land 10–40 ms after `end`.
- A step can show up to one poll (50 ms) of whatever follows its end before a seek or hold. This
  is only visible at a cut that jumps.
- A viewer who scrubs past a step's end with YouTube's own controls ends the step at the next
  poll, and the step routes on from there as if it had played out.
- The studio's arrow-key seeks had the same stale-reading problem, and it showed up once the e2e
  fake modelled it: two quick presses started the second seek from the wrong place. The studio
  now reads a stale reading as the seek's target.
- The e2e fake still models `endSeconds` (ADR-0040), though the player no longer uses it. It now
  also models the stale first reading after a seek and logs every seek and load.
