# 2026-12-04 (3): C1 on real YouTube passes, and moving to the next step in the same video stalls

This follows item 2 of the C1 entry's Next list (`2026-12-04-2-c1-loop-one-step.md`). Claude ran the
check in the browser on tenx against the dev server (port 8080) and real YouTube. It used Big Buck
Bunny (`live/big-buck-bunny.json`). Times come from the `infoDelivery` messages the YouTube iframe
posts to the page.

## Loop mode: passes
Page: `player.html?config=live/big-buck-bunny.json&loop=1#chapter-1` (30–60s, with choices cued at 50s).

- The header showed "⟲ Looping · turn off".
- It looped twice. Both times it went from 60s back to 30s, 31 seconds apart. The address stayed
  `#chapter-1`, and the history did not grow.
- No choices showed at 50s on either lap.
- **Turn off** hid the button and took `loop` out of the address. On the next pass, the choices
  appeared at 50s and the player went on to `#chapter-2` at 60s.

## Found: the next step in the same video doesn't play at its own start (this was already there before C1)
After `#chapter-1` → `#chapter-2`, the player reported times from 0 instead of from 60. In a second
run without loop mode, I jumped to 55s and let it reach the end. Chapter 2 showed a black frame at
0:00 and stayed there.

The likely cause is in `src/pages/player.ts`. C1 did not change this code.
- `loadSegment` calls `loadVideoById({ startSeconds, endSeconds: node.end })` when it loads the
  first step.
- When a later step uses the **same video**, `loadSegment` only calls `seekTo(start)`. YouTube still
  holds the first step's `endSeconds`. Chapter 2 starts at 60, the same second chapter 1's
  `endSeconds` ends on, so the seek lands on the old end. YouTube treats that as ended, and the
  video falls back to 0 or stalls.

The code's comment expects `pollTick`'s backstop to handle the stale end. That covers the new step's
*end*, but not a start at or after the old end. The e2e fake (`e2e/support/fake-youtube.js`) doesn't
model `endSeconds`, which is why nothing caught this.

Loop mode never reaches this case: a loop goes back to a start *before* the end YouTube still holds.

## Next
1. Merge C1 (#78). The bug above is not C1's.
2. Fix moving to a later step in the same video, as its own change. Two ways:
   - when the step changes, call `loadVideoById` with the new start and end every time, and accept
     a brief reload flash;
   - or have the fake model `endSeconds` first, so the e2e tests catch the bug, and then fix it.
3. The rest of the C1 entry's Next list (C2, the 2026-11-21 items) is unchanged.
