# ADR-0040: A step seeks only when YouTube's held `endSeconds` is its own end; otherwise it reloads
- Status: Superseded by [ADR-0041](0041-one-load-per-video-and-the-player-ends-each-step.md)
- Date: 2026-12-04
- Deciders: Ryan

(The number 0039 belongs to loop mode, on the C1 branch, PR #78.)

## Context
Many shows cut one master video into steps. When the next step is in the video already loaded,
the player has always just called `seekTo(start)` instead of `loadVideoById`, to avoid the reload
flash. That code assumed a seek drops the `endSeconds` the video was loaded with, and that
`pollTick`'s backstop would take over the end. The e2e fake player
([ADR-0027](0027-playwright-browser-tests-against-the-built-site.md)) used the same assumption.

On 2026-12-04 a check on real YouTube showed the assumption is wrong (journal 2026-12-04-3):
- YouTube keeps the held end across seeks. On Big Buck Bunny, `chapter-1` loads with
  `endSeconds: 60`. When the player moves to `chapter-2`, which starts at 60, the seek lands on
  that end.
- YouTube ends the video, and it plays from 0 or stops on a black frame at 0:00.

Every forward cut between neighbouring steps of one video does this, because each step starts
where the last one ended. So does a step that starts past the held end, such as an aside later
in the video. A step that runs past the held end would be cut short there.

A walk through the whole show on real YouTube turned up the opposite case too. A step that ends
*before* the held end isn't stopped by YouTube at all. After the optional aside (held end 110),
the player returned to `chapter-1` at 52 by seeking. Then:
- `chapter-1` played on past 60.
- `pollTick`'s backstop found the overrun and showed the choices. A mid-segment node's countdown
  is `end − now`, which was 0, so there was no countdown.
- The video kept playing toward the aside at 90, under choices nobody could time out.

## Decision
- The player keeps `heldEnd`, a mirror of the `endSeconds` YouTube holds, and sets it on every
  `loadVideoById`.
- A step in the same video **seeks only when YouTube will stop it at its own end**: the step
  ends exactly where the held end is (or both have no end), and it starts before that end. The
  pure rule is `seekFits` in `src/core/playback.ts`. Every other step **reloads** with
  `loadVideoById` and its own start and end, so YouTube stops each step where it should.
- The fake player now keeps its end across seeks, and a seek to or past that end ends the video
  and falls back to 0, as YouTube did. Under that model, four existing e2e tests failed before
  this fix and pass with it. A new e2e test checks that a step resumed from an aside stops at its
  own end.

## Alternatives considered
- **Never pass `endSeconds`, and let the 250 ms backstop find every end.** Every seek would
  then be safe, and forward cuts would stay seamless. But YouTube would no longer stop the video
  at the end on its own. Choices shown at a step's end would sit over video playing on into the
  next scene, unless the player paused it itself, and every end would overrun by up to a poll
  interval. That is more change to timing that only real YouTube can check. It is the way to go
  if the reload flash proves too jarring.
- **Seek whenever the step lies before the held end.** This was the first version of this fix.
  It flashes less, but it leaves steps that end before the held end with nothing to stop them,
  which is the overrun above.
- **Always reload on a step change.** Simpler, but a loop's restart (ADR-0039) and a replay of
  the same step would flash too, and they don't need to.

## Consequences
- Forward cuts within one video now reload, with a brief flash, instead of breaking. Before this
  they never worked on real YouTube. ADR-0031's "seamless cuts" are about there being no choice
  UI, which this doesn't change.
- Only restarting a step inside its own load still seeks without a flash: a loop's restart, and
  "Watch again" on the same step. A return from an aside to its branch point now reloads.
- `pollTick`'s backstop is back to being only a safety net. If it ever fires on a mid-segment
  node, the choices still come up with no countdown. That's a separate weakness, not fixed here.
- The fake player is a model, and here it was wrong about YouTube. Real playback stays on the
  manual list (e2e/README.md). This fix was checked there on 2026-12-04 (journal 2026-12-04-4).
- **Revisit:** if the reload flash is unacceptable, journal 2026-12-04-4 lists the options under
  Q1. Option B, seamless cuts, would supersede this ADR.
