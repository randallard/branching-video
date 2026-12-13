# 2026-12-13 (1): loop part of a video straight from its link (O3b)

Branch `loop-from-link`, off `main` at `9e94e7c` (#82, seamless cuts, merged 2026-12-12). The
decision is [ADR-0042](../adr/0042-a-loop-link-carries-its-video-and-range.md). The work is commit
`ee225d6`.

## Why
On 2026-12-12 Ryan opened cycle-in on his phone for the first time and asked for a QuickStart. The
stories are cycle-in's Epic O. Its video path needs a looping practice task made from nothing but a
YouTube link, and today's loop link needs a published show. Of the options (a video plus a range;
a plain YouTube link with no loop; a full show inside the walkthrough), Ryan kept the first:
*"Loop now is a great option to have"*, and said to build it first.

## Done, test first
- `src/core/quickloop.ts`: `parseTime` (seconds or `m:ss`) and `quickLoop(params)`, which returns
  `null` with no `v`, an error for a bad id or range, or a one-step show (`part`) plus the loop flag.
- `src/core/quickloop.test.ts`: 11 tests, 4 of them properties.
  - Any id and range give a one-step show that `normalizeConfig` returns unchanged, so the player
    sees exactly what a file would give it.
  - Every end at or before its start is refused.
  - `m:ss` and seconds agree.
- `src/pages/player.ts`: a `?v=` link builds its show from the link and fetches nothing. With
  `loop=1` it loops the one step without a hash.
- `e2e/player.e2e.ts`: a new describe with 4 tests.
  - It loops twice with no choices, on the link's video and title.
  - Without `loop=1` it plays once to the wrap.
  - A URL in `v`, and an end before the start, each give a message and no player.

181 unit (from 170). 90 e2e (from 86), and the player file was clean on 3 repeat runs. tsc, eslint
and the cast registry pass.

## Watched
Ryan opened `player.html?v=aqz-KE-bpKQ&start=1:30&end=1:45&loop=1` from the dev server on his phone
over Tailscale (2026-12-13): *"OK that looks good - looping works"*.

## Not yet
- The whole-video loop (no `end`) relies on YouTube's own ENDED, which the fake can't produce. It
  hasn't been watched.
- cycle-in's O3 makes these links from the walkthrough. That's the next step, after this merges.
