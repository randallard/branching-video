import { describe, expect, it } from "vitest";
import fc from "fast-check";
import type { ShowConfig, ShowNode } from "./config.ts";
import { arbitraryConfig } from "./arbitraries.test-util.ts";
import {
  continuesInto,
  cueDue,
  endIsReal,
  initialPlayback,
  playsOnFrom,
  reachedEnd,
  reducePlayback,
  staleRead,
} from "./playback.ts";
import type { Playback, PlaybackAction } from "./playback.ts";

// Ids overlap arbitraryConfig's, plus one no show has, so some navigations miss.
const action: fc.Arbitrary<PlaybackAction> = fc.oneof(
  fc.record(
    {
      type: fc.constant("navigate" as const),
      nodeId: fc.constantFrom("intro", "a", "b", "c", "aside", "end", "missing"),
      at: fc.option(fc.double({ min: 0, max: 5000, noNaN: true, noDefaultInfinity: true })),
      loop: fc.boolean(),
    },
    { requiredKeys: ["type", "nodeId", "at"] }
  ),
  fc.record({ type: fc.constant("commit" as const), nodeId: fc.constantFrom("intro", "a", "b", "c", "aside", "end") }),
  fc.constantFrom<PlaybackAction>(
    { type: "hold" },
    { type: "resume" },
    { type: "playing" },
    { type: "show-choices" },
    { type: "loop-restart" },
    { type: "loop-off" }
  )
);

// isAside and returnAtCurrentTime are always true in arbitraryConfig; mix in main-line nodes.
const show: fc.Arbitrary<ShowConfig> = fc
  .tuple(arbitraryConfig, fc.array(fc.boolean(), { minLength: 6, maxLength: 6 }))
  .map(([config, main]) => ({
    ...config,
    nodes: config.nodes.map((n, i) => (main[i] ? { ...n, isAside: undefined, defaultAside: undefined } : n)),
  }));

function lastNode(config: ShowConfig, id: string | null): ShowNode | undefined {
  return config.nodes.filter((n) => n.id === id).at(-1);
}

/** Every state from the initial one through each action, with the action that made it. */
function trace(config: ShowConfig, actions: PlaybackAction[]): { before: Playback; action: PlaybackAction; after: Playback }[] {
  let p = initialPlayback;
  return actions.map((a) => {
    const before = p;
    p = reducePlayback(config, p, a);
    return { before, action: a, after: p };
  });
}

const sequences = fc.tuple(show, fc.array(action, { maxLength: 40 }));

describe("reducePlayback", () => {
  it("keeps a branch point only while an aside plays, and it always names a main-line node", () => {
    fc.assert(
      fc.property(sequences, ([config, actions]) => {
        for (const { after } of trace(config, actions)) {
          if (after.branch === null) continue;
          expect(lastNode(config, after.nodeId)?.isAside).toBe(true);
          expect(lastNode(config, after.branch.nodeId)?.isAside).not.toBe(true);
        }
      })
    );
  });

  it("shows choices at most once per segment, and showing them spends the cue", () => {
    fc.assert(
      fc.property(sequences, ([config, actions]) => {
        let shownThisSegment = 0;
        for (const { before, action: a, after } of trace(config, actions)) {
          if (after.choicesVisible) expect(after.cueSpent).toBe(true);
          if (a.type === "navigate" || (a.type === "resume" && after !== before)) shownThisSegment = 0;
          if (!before.choicesVisible && after.choicesVisible) shownThisSegment++;
          expect(shownThisSegment).toBeLessThanOrEqual(1);
        }
      })
    );
  });

  it("starts every segment unready, and only `playing` makes it ready", () => {
    fc.assert(
      fc.property(sequences, ([config, actions]) => {
        for (const { before, action: a, after } of trace(config, actions)) {
          if (a.type === "navigate" || (a.type === "resume" && after !== before)) {
            expect(after.ready).toBe(false);
            expect(after.choicesVisible).toBe(false);
          }
          if (!before.ready && after.ready) expect(a.type).toBe("playing");
        }
      })
    );
  });

  it("only ever plays a node of the show", () => {
    fc.assert(
      fc.property(sequences, ([config, actions]) => {
        for (const { after } of trace(config, actions)) {
          if (after.nodeId !== null) expect(lastNode(config, after.nodeId)).toBeDefined();
        }
      })
    );
  });

  it("resumes at exactly the captured node and time, and consumes the branch point", () => {
    fc.assert(
      fc.property(sequences, ([config, actions]) => {
        for (const { before, action: a, after } of trace(config, actions)) {
          if (a.type !== "resume") continue;
          if (before.branch === null) {
            expect(after).toBe(before);
            continue;
          }
          expect(after.nodeId).toBe(before.branch.nodeId);
          expect(after.startAt).toBe(before.branch.time);
          expect(after.branch).toBeNull();
        }
      })
    );
  });

  it("spends the cue on entry exactly when the segment starts at or past it", () => {
    fc.assert(
      fc.property(sequences, ([config, actions]) => {
        for (const { before, action: a, after } of trace(config, actions)) {
          const entered = a.type === "navigate" ? lastNode(config, a.nodeId) : undefined;
          if (!entered && !(a.type === "resume" && after !== before)) continue;
          const node = lastNode(config, after.nodeId);
          if (!node) throw new Error("entered a node that isn't in the show");
          expect(after.cueSpent).toBe(typeof node.showChoicesAt === "number" && after.startAt >= node.showChoicesAt);
          if (a.type === "navigate") expect(after.startAt).toBe(node.start ?? 0);
        }
      })
    );
  });
});

// Story C1 (ADR-0039): loop one step. While loop mode is on, the step only changes by the viewer
// navigating, resuming, or turning the loop off first.
describe("loop mode", () => {
  it("never changes the step on a segment end, the cue, or YouTube's events", () => {
    fc.assert(
      fc.property(sequences, ([config, actions]) => {
        for (const { before, action: a, after } of trace(config, actions)) {
          if (!before.loop) continue;
          if (a.type === "loop-restart" || a.type === "playing" || a.type === "show-choices" || a.type === "loop-off") {
            expect(after.nodeId).toBe(before.nodeId);
          }
        }
      })
    );
  });

  it("restarts at the step's own start, unready, keeping the loop and the branch point", () => {
    fc.assert(
      fc.property(sequences, ([config, actions]) => {
        for (const { before, action: a, after } of trace(config, actions)) {
          if (a.type !== "loop-restart") continue;
          if (!before.loop) {
            expect(after).toBe(before);
            continue;
          }
          const node = lastNode(config, before.nodeId);
          if (!node) throw new Error("looping a node that isn't in the show");
          expect(after.startAt).toBe(node.start ?? 0);
          expect(after.ready).toBe(false);
          expect(after.choicesVisible).toBe(false);
          expect(after.loop).toBe(true);
          expect(after.branch).toEqual(before.branch);
        }
      })
    );
  });

  it("ignores YouTube's ENDED after a restart until the segment plays again (endIsReal)", () => {
    fc.assert(
      fc.property(
        sequences,
        fc.option(fc.double({ min: 0, max: 5000, noNaN: true, noDefaultInfinity: true }), { nil: null }),
        ([config, actions], t) => {
          for (const { action: a, after } of trace(config, actions)) {
            if (a.type !== "loop-restart" || !after.loop) continue;
            expect(endIsReal(after, lastNode(config, after.nodeId), t)).toBe(false);
          }
        }
      )
    );
  });

  it("puts up no choices and fires no cue while it's on", () => {
    fc.assert(
      fc.property(
        sequences,
        fc.double({ min: 0, max: 5000, noNaN: true, noDefaultInfinity: true }),
        ([config, actions], t) => {
          for (const { after } of trace(config, actions)) {
            if (!after.loop) continue;
            expect(after.choicesVisible).toBe(false);
            const node = lastNode(config, after.nodeId);
            if (node) expect(cueDue(after, node, t)).toBe(false);
          }
        }
      )
    );
  });

  it("starts only with a navigation that asks for it, and every other way into a step ends it", () => {
    fc.assert(
      fc.property(sequences, ([config, actions]) => {
        for (const { before, action: a, after } of trace(config, actions)) {
          if (!before.loop && after.loop) expect(a).toMatchObject({ type: "navigate", loop: true });
          if (a.type === "navigate" && a.loop !== true) expect(after.loop).toBe(false);
          if (a.type === "resume" && after !== before) expect(after.loop).toBe(false);
          if (a.type === "loop-off") expect(after.loop).toBe(false);
        }
      })
    );
  });
});

describe("branch points", () => {
  const main: ShowNode = { id: "main", title: "", choices: [] };
  const aside: ShowNode = { id: "aside", title: "", choices: [], isAside: true, returnAtCurrentTime: true };
  const nested: ShowNode = { id: "nested", title: "", choices: [], isAside: true, returnAtCurrentTime: true };
  const config: ShowConfig = { title: "", startNode: "main", nodes: [main, aside, nested] };
  const run = (...actions: PlaybackAction[]): Playback =>
    actions.reduce((p, a) => reducePlayback(config, p, a), initialPlayback);

  it("is taken leaving the main line, kept through a nested aside, and resumed", () => {
    const p = run(
      { type: "navigate", nodeId: "main", at: null },
      { type: "navigate", nodeId: "aside", at: 42 },
      { type: "navigate", nodeId: "nested", at: 7 }
    );
    expect(p.branch).toEqual({ nodeId: "main", time: 42 });
    const back = reducePlayback(config, p, { type: "resume" });
    expect(back).toMatchObject({ nodeId: "main", startAt: 42, branch: null });
  });

  it("is dropped when the main line is reached another way (ADR-0036)", () => {
    const p = run(
      { type: "navigate", nodeId: "main", at: null },
      { type: "navigate", nodeId: "aside", at: 42 },
      { type: "navigate", nodeId: "main", at: 3 }
    );
    expect(p.branch).toBeNull();
  });
});

describe("the page's questions", () => {
  const node: ShowNode = { id: "n", title: "", choices: [], showChoicesAt: 10, end: 20 };
  const ready: Playback = { ...initialPlayback, nodeId: "n", ready: true };

  it("fires the cue once it's reached and not spent", () => {
    expect(cueDue(ready, node, 9.9)).toBe(false);
    expect(cueDue(ready, node, 10)).toBe(true);
    expect(cueDue({ ...ready, cueSpent: true }, node, 15)).toBe(false);
  });

  it("treats ENDED as real only once ready, and near `end` when there is one", () => {
    expect(endIsReal(initialPlayback, node, 20)).toBe(false);
    expect(endIsReal(ready, node, 20)).toBe(true);
    expect(endIsReal(ready, node, 2)).toBe(false);
    expect(endIsReal(ready, node, null)).toBe(true);
    expect(endIsReal(ready, { id: "x", title: "", choices: [] }, 999)).toBe(true);
  });

  it("ends a step exactly at `end`, and never one without an end (ADR-0041)", () => {
    expect(reachedEnd(node, 19.99)).toBe(false);
    expect(reachedEnd(node, 20)).toBe(true);
    expect(reachedEnd({ id: "x", title: "", choices: [] }, 1e6)).toBe(false);
  });
});

// ADR-0041: the video is loaded once with no end, the player ends every step itself, and a choice
// that starts where the step ends is answered by playing on.
describe("play on, hold, commit (ADR-0041)", () => {
  it("has nothing chosen and nothing held on entering a step, except a resume past the cue", () => {
    fc.assert(
      fc.property(sequences, ([config, actions]) => {
        for (const { before, action: a, after } of trace(config, actions)) {
          if (a.type === "navigate" || (a.type === "loop-restart" && after !== before)) {
            expect(after.next).toBeNull();
            expect(after.held).toBe(false);
          }
          if (a.type === "resume" && after !== before) {
            expect(after.held).toBe(false);
            const node = lastNode(config, after.nodeId);
            if (!node) throw new Error("resumed a node that isn't in the show");
            const pastCue = typeof node.showChoicesAt === "number" && after.startAt >= node.showChoicesAt;
            const def = node.choices.find((c) => c.default === true)?.target ?? null;
            expect(after.next).toBe(pastCue ? def : null);
          }
        }
      })
    );
  });

  it("commits only while choices are up, and committing takes them down", () => {
    fc.assert(
      fc.property(sequences, ([config, actions]) => {
        for (const { before, action: a, after } of trace(config, actions)) {
          // Every entry sets `next` afresh; within a step, only a commit changes it.
          const entry = a.type === "navigate" || a.type === "resume" || a.type === "loop-restart";
          if (after.next !== before.next && !entry) expect(a.type).toBe("commit");
          if (a.type !== "commit") continue;
          if (!before.choicesVisible) expect(after).toBe(before);
          else expect(after).toMatchObject({ choicesVisible: false, next: a.nodeId, nodeId: before.nodeId });
        }
      })
    );
  });

  it("holds only by `hold`, never in loop mode, and never changes the step", () => {
    fc.assert(
      fc.property(sequences, ([config, actions]) => {
        for (const { before, action: a, after } of trace(config, actions)) {
          if (!before.held && after.held) expect(a.type).toBe("hold");
          if (after.loop) expect(after.held).toBe(false);
          if (a.type === "hold") expect(after.nodeId).toBe(before.nodeId);
        }
      })
    );
  });

  it("plays on from the clock only when it's at the step's start", () => {
    fc.assert(
      fc.property(
        fc.option(fc.double({ min: 0, max: 5000, noNaN: true }), { nil: null }),
        fc.double({ min: 0, max: 5000, noNaN: true }),
        (t, start) => {
          expect(playsOnFrom(t, start)).toBe(t !== null && Math.abs(t - start) <= 0.5);
        }
      )
    );
  });

  it("continues into a step only in the same video, from where the first one ends", () => {
    const at = (id: string, start: number, end: number, videoId?: string): ShowNode => ({
      id,
      title: "",
      choices: [],
      start,
      end,
      ...(videoId ? { videoId } : {}),
    });
    const bbb: ShowConfig = { title: "", startNode: "c1", masterVideoId: "M", nodes: [] };
    const chapter1 = at("c1", 30, 60);
    expect(continuesInto(bbb, chapter1, at("c2", 60, 90))).toBe(true);
    expect(continuesInto(bbb, chapter1, at("aside", 90, 110))).toBe(false);
    expect(continuesInto(bbb, chapter1, at("other", 60, 90, "X"))).toBe(false);
    expect(continuesInto(bbb, { ...chapter1, end: undefined }, at("c2", 60, 90))).toBe(false);
    // The default aside (110–130) returning to the outro (130–160) plays straight on.
    expect(continuesInto(bbb, at("aside-default", 110, 130), at("outro", 130, 160))).toBe(true);
  });

  it("treats a reading equal to the pre-seek clock as stale, and nothing else", () => {
    expect(staleRead(34.53, 34.53)).toBe(true);
    expect(staleRead(34.53, 100)).toBe(false);
    expect(staleRead(null, 34.53)).toBe(false);
  });
});
