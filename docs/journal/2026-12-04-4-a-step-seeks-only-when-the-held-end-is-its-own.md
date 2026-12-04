# 2026-12-04 (4): a step seeks only when YouTube's held end is its own; otherwise it reloads

This fixes the bug journal 2026-12-04-3 found on real YouTube (that entry is on the C1 branch, #78).
After `chapter-1` → `chapter-2` in one video, the player either played from 0 or stalled on a black
frame. The decision is [ADR-0040](../adr/0040-a-step-seeks-only-when-the-held-end-is-its-own.md).
Branch `same-video-step-start`, off `main`.

## Done, test first
1. **The fake player now behaves like YouTube.** `e2e/support/fake-youtube.js`: `seekTo` keeps
   the `endSeconds` the video was loaded with. A seek to or past that end ends the video and puts
   it at 0. Against `main`'s player this fails 4 of the 77 e2e tests:
   - no-choice nodes play straight through (ADR-0022);
   - a lone default choice cuts to its target (ADR-0031);
   - clicking a choice goes to its target;
   - an aside resumes at the branch point on its own.
2. **`seekFits(heldEnd, start, end)`** goes in `src/core/playback.ts`. In its first version it
   allowed a seek whenever the whole step lay before the held end. The next section explains why
   it now allows a seek only when the step ends exactly at the held end.
3. **`src/pages/player.ts`** keeps `heldEnd`, set on every `loadVideoById`. It seeks only when
   `seekFits` allows; otherwise it reloads with the step's own start and end.
4. `e2e/README.md`'s description of the fake now says a seek keeps the end. ADR-0040 is in the
   index.

## First version, then a walk through the whole show on real YouTube
The first version of `seekFits` allowed a seek whenever the whole step lay before the held end.
It fixed `chapter-1` → `chapter-2`, which played from 60s. Ryan asked for a try in the browser, and
Claude walked Big Buck Bunny end to end on tenx (dev server 8080). That walk found one more case.
- The optional aside was loaded with end 110. Its return to `chapter-1` at about 52 was a seek.
  YouTube had no reason to stop at 60, so `chapter-1` played on past it.
- The backstop found the overrun and showed the choices. A mid-segment node's countdown is
  `end − now`, which was 0, so there was no countdown.
- The video kept playing through 85s and on toward the aside at 90, under choices that never
  timed out.

**The fix:** a seek only when the step ends exactly at the held end (both may be "no end"), and
starts before it. Everything else reloads. That leaves the seek for restarting a step inside its
own load: a loop's restart, "Watch again" on the same step.
- `seekFits` was rewritten. It has 5 tests: 4 properties and the two real-YouTube failures as
  examples.
- A new e2e test, "a step resumed from an aside stops at its own end". It failed against the
  first version (the time reached 49.7 where it should have stopped at 20) and passes now.

**Gates:** lint 0, `tsc -b` 0, 164 unit tests (5 new), 78 e2e (1 new).

## The full walk on real YouTube, with the final version
| Step | Seen |
|---|---|
| `#intro` → `#chapter-1` | from 30.0s |
| `chapter-1` choices | at 50.0s, "Deep dive: an aside / Continue" |
| Deep dive → `#aside-optional` | from 90.4s; "← Back to where I was" shown |
| Aside end (110) → `#chapter-1` | resumes at 56.2s; **stops at 60.0s** with the choices up, no countdown (the existing design for a step resumed past its cue) |
| Continue → `#chapter-2` | from 61.0s |
| `chapter-2` end (90) → `#aside-default` | from 110.0s; Skip button shown |
| Skip → `#outro` | from 130.9s |
| `outro` end (160) | "That's a wrap." end screen |
| Watch from the beginning → `#intro` | from 0.9s |

Each cut that reloads shows a brief black flash, and a reading of 0 or so during the load.

## Open questions, left for Ryan
Each lists the options. Nothing is decided, and none of them blocks merging this PR.

### Q1. Is the reload flash at a cut acceptable?
Every cut to a different step in the same video now reloads, with a brief black frame.
- **A. Keep it.** It's the simplest, and every step starts and stops where it should. Before this
  fix, those cuts didn't work at all.
- **B. Seamless cuts: never pass `endSeconds`.** Load the video once with no end, so every step
  change is a seek, and have the player find each end itself.
  - The player has to pause the video at each end. Today YouTube does that.
  - Ends would be up to one poll (250 ms) late, unless polling gets faster near an end.
  - A countdown counts only while the video is playing or ended (`startCountdown`), so pausing at
    an end would freeze it. It would have to count while paused-at-end too.
  - That needs ADR-0040 superseded, and the fake needs no change.
- **C. Hide the flash.** Fade a cover over the player for the moment of a reload. It's cosmetic:
  the reload still happens, and the cover just hides the black frame. Small and self-contained.

### Q2. Should a resumed step's choices count down at its end?
Returning from an aside to a step after its `showChoicesAt` cue means the cue is spent. At the
step's end the choices come up, and a mid-segment node's countdown is `end − now`, which is 0. So
they wait for a click, over YouTube's own ended screen (the poster frame and a replay icon).
- **A. Keep it.** The viewer chose to branch away, so asking again isn't wrong.
- **B. Fall back to `choiceDisplaySeconds`** (8s in Big Buck Bunny) whenever the countdown would
  be 0 and there's a default. It's a few lines in `showChoices`, plus a property or an e2e test.
- **C. Show the choices again on return.** Treat the cue as not spent when resuming before the
  end, so the choices show at once with the countdown to `end`. That changes `navigate` in the
  reducer and the existing e2e test "Resuming past the cue must not re-show the mid-segment
  choices".

### Q3. The backstop's overrun (a latent weakness)
`pollTick`'s backstop exists for a missed ENDED. If it fires on a mid-segment node, the choices
come up with no countdown, and the video plays on. ADR-0040 means it shouldn't fire in normal
play, but a missed ENDED would still do this.
- **A. Leave it.** Nothing in normal play reaches it.
- **B. Pause the video when the backstop fires.** That freezes the countdown (see Q1-B), so it
  goes with Q2-B.
- **C. Do Q1-B,** where the player finds every end itself, so this path becomes the only path
  and is built properly.

## Next
1. Merge #78 (C1) and this PR. Both add a PROGRESS entry at the top, so the second one to merge
   needs those lines merged by hand.
2. Ryan answers Q1–Q3 above. They don't block the merge.
3. C2, in cycle-in.
