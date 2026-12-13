# ADR-0042: A loop link can carry its own video and range, with no show file
- Status: Accepted
- Date: 2026-12-13
- Deciders: Ryan (story O3b in cycle-in's `docs/stories.md`, accepted 2026-12-12; "build O3b first")

## Context
cycle-in's QuickStart (its Epic O) takes a newcomer from "I have a video of the song I'm working
on" to a looping practice task. Until now, the only link that plays a section on a loop is C1's
`player.html?config=…&loop=1#<nodeId>`, and `config` has to be a same-origin file: a show
committed to `public/live/` and deployed, or a `transfer` handoff that lives only in one browser.
A newcomer with a YouTube link and a phone has neither. Ryan, on the options: *"Loop now is a great
option to have - might be able to do without the full show"*.

## Decision
The player also takes **`?v=<videoId>&start=<t>&end=<t>`**, with optional `&loop=1` and `&title=`.
- `core/quickloop.ts` (pure) turns those parameters into a **one-step show** (step id `part`) and
  hands it to the same `normalizeConfig`, `playback.ts` reducer and loop mode as any show. Nothing
  about playback is special-cased. With `loop=1` the one step loops without a hash, since there's
  no other step it could mean.
- A time is seconds (`75.5`) or `m:ss` (`1:15.5`). No `start` means 0. No `end` means the video's
  own end.
- **`v` must be a bare 11-character id.** It is never a URL, so `?config=`'s same-origin rule
  stands: the player still fetches only its own files, and the only thing a link can name is a
  YouTube video, which the page embeds anyway.
- A bad id, a time that isn't one, or an end at or before the start shows a message in the status
  line and builds no player, as a missing config does.
- `v` takes precedence: a link with both `v` and `config` plays the `v` part.

## Alternatives considered
- **A YouTube embed URL with `start`, `end`, `loop` and `playlist`.** YouTube's own loop restarts at
  0, ignoring `start`, so it doesn't loop a part.
- **cycle-in plays the video itself.** That would duplicate the player's loop and end handling
  (ADR-0039, ADR-0041) in a second app.
- **A full show for every practice video** (story O5). Parked: the link that plays anywhere needs
  a repo commit, which is too much for a first run.

## Consequences
- cycle-in can make a looping task from a YouTube link and two times, on a phone, with nothing
  published (its O3).
- A `?v=` link isn't a show, so it has no chapters, choices or asides. Looping a part of a full
  show is still C1's link with `config`, which cycle-in's C2 uses.
- The fake IFrame API in `e2e/` has no video length, so the whole-video loop (no `end`) relies on
  real YouTube's ENDED. That case is covered by the unit tests only.
