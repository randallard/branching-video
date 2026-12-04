# ADR-0039: Loop mode is part of the player's position, and only a navigation starts it
- Status: Accepted
- Date: 2026-12-04
- Deciders: Ryan (story C1, accepted 2026-11-22 in cycle-in's `docs/stories.md`)

## Context
Story C1 (the cello epic): opening `player.html?config=…&loop=1#<nodeId>` plays that step, and when
its segment ends, playback goes back to the step's start instead of routing on. The player shows
the mode is on and has a control to turn it off, after which routing from the current step is
normal. A segment end must never change the step in loop mode, including YouTube's spurious ENDED
events, and without `loop=1` nothing about playback changes.

The player's position already lives in one pure reducer
([ADR-0036](0036-the-players-position-is-one-pure-reducer.md)). A segment's end is decided by the
page (`onSegmentEnded`, `segmentEndAction`). And a mid-segment choice cue (`showChoicesAt`) puts up
choices whose countdown navigates away. That second path would leave the step without any segment
end.

## Decision
Loop mode is a field of `Playback` (`loop`). It starts only with a `navigate` that asks for it,
which the page sends once, on load, when `loop=1` is set and the hash names a step. A `loop-off`
action turns it off. Every other navigation ends it, including a resume, a choice, the menu, Back,
and a navigation to a step that doesn't exist. While it's on:
- a segment end dispatches `loop-restart`, which re-enters the same step at its `start`, unready,
  with the loop and any branch point kept;
- `show-choices` is a no-op and `cueDue` is false, so no choices go up and no countdown runs;
- the restart doesn't push a history entry, so Back still leaves the step.

The indicator is a header button, "⟲ Looping · turn off". Turning it off also drops `loop=1` from
the address, so a reload plays normally.

## Alternatives considered
- **Handle loop mode in the page only.** This is smaller, but it's the kind of position state
  ADR-0036 moved out of module variables, and C1 asks for a property test over the reducer.
- **Let the mid-segment cue show choices in loop mode.** That breaks "loop one section without
  interruption", because the countdown's default navigates away.
- **A general `set-loop` on/off action.** Nothing turns loop mode on mid-play, and "on" with
  choices already up is a state with no meaning. Only `loop-off` exists.

## Consequences
- Five properties cover it in `src/core/playback.test.ts`. In loop mode:
  - a segment end, the cue, `playing` and `loop-off` never change the step;
  - a restart lands at the step's start, unready, with the loop and branch kept;
  - `endIsReal` is false after a restart until PLAYING, so YouTube's ENDED from the seek is ignored;
  - no choices and no cue;
  - only a navigation that asks for loop mode starts it, and every other way into a step ends it.
- The restart seeks within the loaded video, so the player's `pastEnd` backstop owns the end of
  each lap. That's the same path as any same-video navigation today.
- cycle-in's story C2 builds on this, opening this link from a time-option.
