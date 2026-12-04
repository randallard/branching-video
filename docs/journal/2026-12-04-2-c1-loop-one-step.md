# 2026-12-04 (2): C1, loop one step of a show

Ryan: "Do c4 and c1." C1 is the branching-video half of cycle-in's cello epic (story text in
cycle-in's `docs/stories.md`). [ADR-0039](../adr/0039-loop-mode-is-part-of-the-players-position.md)
records the design.

**Before this:** the advisories PR #75 merged as `ceb074c` and went home. The PROGRESS line that
still said "merge this PR" is updated here.

**What was found:**
- A segment's end is decided in the page (`onSegmentEnded`), and the position lives in the
  `playback.ts` reducer (ADR-0036).
- There's a second way off a step: a mid-segment choice cue. Its countdown navigates, so loop mode
  has to suppress the cue as well as the end's routing.

**Built:**
- `core/playback.ts`:
  - `Playback.loop`, set only by a `navigate` with `loop: true`.
  - A `loop-restart` action, which re-enters the step at its start, unready, keeping the loop and
    the branch point.
  - A `loop-off` action.
  - `show-choices` and `cueDue` are inert in loop mode.
  - Any other navigation ends the loop, even one to a missing step. A property found that case.
- `core/playback.test.ts`: the action arbitrary gains the new actions, and five properties cover
  loop mode (listed in the ADR's consequences). The existing six properties hold unchanged.
- `pages/player.ts`:
  - `loop=1` is honoured only when the hash names a real step.
  - In loop mode, a segment end restarts the step without pushing history, so Back still leaves.
  - The header button "⟲ Looping · turn off" ends the loop and drops `loop=1` from the address.
- `e2e/player.e2e.ts`, three tests:
  - two laps of a step with no choices, then off and normal choices;
  - holding past a mid-segment cue;
  - `loop=1` without a step plays normally.

**Gates:** lint 0, `tsc -b` 0, 164 unit tests (5 new), 80 e2e (3 new; the 77 existing pass
unchanged), casts.

## Next
1. Merge the C1 PR.
2. Ryan plays a looping step on real YouTube: the e2e fake models the seek, not YouTube's own
   `endSeconds` behaviour after one.
3. cycle-in's C2 opens this link from a time-option.
4. Still open from 2026-11-21: Renovate's lockfile PR #53, the stray
   `changes-for-playthrough-unverified` branch, the user guide and glossary, and Ryan's real-YouTube
   aside check with the five manual checks.
