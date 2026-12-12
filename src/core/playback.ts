/**
 * The player's position (ADR-0036, ADR-1017): which node is playing, where it started, the branch
 * point an aside returns to, and how far the segment's choices have got. One pure reducer with
 * named actions; the page owns the YouTube player, the timers and the DOM, and reads the clock in
 * at the moments an action needs it.
 */
import type { ShowConfig, ShowNode } from "./config.ts";

/** Where a `returnAtCurrentTime` aside was entered from, on the main line. */
export interface BranchPoint {
  nodeId: string;
  time: number;
}

export interface Playback {
  /** The node playing, or null before the first navigation. */
  nodeId: string | null;
  /** Where this segment started, in seconds: the node's `start`, or the branch point on resume. */
  startAt: number;
  /** Set only while an aside plays; always names a main-line node. */
  branch: BranchPoint | null;
  /** The segment has reached PLAYING. Until then YouTube's ENDED events are spurious. */
  ready: boolean;
  /** The mid-segment choice cue has fired, or the segment started past it. */
  cueSpent: boolean;
  /** Choices are on screen, so the countdown owns the next step. */
  choicesVisible: boolean;
  /** Loop mode (story C1, ADR-0039): a segment end replays this step instead of routing on, and
   * the mid-segment choice cue never fires. Any navigation ends it. */
  loop: boolean;
  /** The step this one plays on into at its end, already chosen (ADR-0041): by a choice whose target
   * starts where this step ends, or, on a resume past the cue, the step's default choice. */
  next: string | null;
  /** The player has paused the video at this step's end, to wait on its choices or end screen
   * (ADR-0041). YouTube no longer stops it there. */
  held: boolean;
}

export type PlaybackAction =
  /** `at` is the clock as the current segment is left; it becomes the branch point if one is taken.
   * `loop` starts loop mode on the target (`player.html?…&loop=1#<nodeId>`); without it, a
   * navigation ends loop mode. */
  | { type: "navigate"; nodeId: string; at: number | null; loop?: boolean }
  | { type: "resume" }
  | { type: "playing" }
  /** Choices go only by leaving the segment: every way off them (a click, the countdown) navigates. */
  | { type: "show-choices" }
  /** The segment ended in loop mode: back to this step's start. A no-op outside loop mode. */
  | { type: "loop-restart" }
  /** The player's control turns loop mode off: routing from this step goes back to normal. Loop
   * mode only starts with a navigation, so there's no "on". */
  | { type: "loop-off" }
  /** A choice on screen is answered by playing on: its target starts where this step ends, so the
   * choices go and the video keeps playing into it (ADR-0041). */
  | { type: "commit"; nodeId: string }
  /** The step reached its end with something to wait on (choices, an end screen): the player has
   * paused the video there. */
  | { type: "hold" };

export const initialPlayback: Playback = {
  nodeId: null,
  startAt: 0,
  branch: null,
  ready: false,
  cueSpent: false,
  choicesVisible: false,
  loop: false,
  next: null,
  held: false,
};

/** How close, in seconds, the clock must be to a step's start for the step to begin without a
 * seek, and how close one step's start must be to another's end to play on into it (ADR-0041). */
export const PLAY_ON_SLACK = 0.5;

/** The last node with this id, as the page's id map resolves a (validator-rejected) duplicate. */
function findNode(show: ShowConfig, id: string | null): ShowNode | undefined {
  let found: ShowNode | undefined;
  for (const n of show.nodes) if (n.id === id) found = n;
  return found;
}

function enter(
  node: ShowNode,
  startAt: number,
  branch: BranchPoint | null,
  loop = false,
  next: string | null = null
): Playback {
  return {
    nodeId: node.id,
    startAt,
    branch,
    ready: false,
    // Resuming past the cue doesn't re-fire it; the segment's end still shows the choices.
    cueSpent: typeof node.showChoicesAt === "number" && startAt >= node.showChoicesAt,
    choicesVisible: false,
    loop,
    next,
    held: false,
  };
}

/** The target of a node's default choice, if it has one. */
function defaultTarget(node: ShowNode): string | null {
  return node.choices.find((c) => c.default === true)?.target ?? null;
}

export function reducePlayback(show: ShowConfig, p: Playback, action: PlaybackAction): Playback {
  switch (action.type) {
    case "navigate": {
      const node = findNode(show, action.nodeId);
      // A miss still ends loop mode: the viewer asked to leave the step.
      if (!node) return { ...p, ready: false, choicesVisible: false, loop: false, next: null, held: false };
      const from = findNode(show, p.nodeId);
      let branch: BranchPoint | null = null;
      if (node.isAside) {
        // Taken only when leaving the main line, so a nested aside keeps the original anchor.
        branch =
          node.returnAtCurrentTime && from && !from.isAside && action.at !== null
            ? { nodeId: from.id, time: action.at }
            : p.branch;
      }
      return enter(node, typeof node.start === "number" ? node.start : 0, branch, action.loop === true);
    }
    case "resume": {
      const anchor = p.branch && findNode(show, p.branch.nodeId);
      if (!p.branch || !anchor) return p;
      // Back past the cue, the step's choices were answered by taking the aside: it plays on into
      // its default at its end instead of asking again (ADR-0041).
      const pastCue = typeof anchor.showChoicesAt === "number" && p.branch.time >= anchor.showChoicesAt;
      return enter(anchor, p.branch.time, null, false, pastCue ? defaultTarget(anchor) : null);
    }
    case "playing":
      return p.ready ? p : { ...p, ready: true };
    case "show-choices":
      // In loop mode no choices go up: every way off them navigates, and the loop holds the step.
      // Nor once the step's next is chosen: the question is answered (ADR-0041).
      if (p.loop || p.next !== null) return p;
      return p.choicesVisible ? p : { ...p, choicesVisible: true, cueSpent: true };
    case "loop-restart": {
      const node = p.loop ? findNode(show, p.nodeId) : undefined;
      if (!node) return p;
      return enter(node, typeof node.start === "number" ? node.start : 0, p.branch, true);
    }
    case "loop-off":
      return p.loop ? { ...p, loop: false } : p;
    case "commit":
      return p.choicesVisible ? { ...p, choicesVisible: false, next: action.nodeId } : p;
    case "hold":
      // A loop restarts at its end; it never waits there.
      return p.loop || p.held || p.nodeId === null ? p : { ...p, held: true };
  }
}

/** The mid-segment choice cue should fire now. */
export function cueDue(p: Playback, node: ShowNode, t: number): boolean {
  return !p.loop && !p.cueSpent && typeof node.showChoicesAt === "number" && t >= node.showChoicesAt;
}

/** An ENDED event from YouTube is the segment's real end: the segment has started, and when it
 * has an `end`, the clock is near it (seekTo from ENDED can re-fire ENDED at the old time). */
export function endIsReal(p: Playback, node: ShowNode | undefined, t: number | null): boolean {
  if (!p.ready) return false;
  return !(node && typeof node.end === "number" && t !== null && Math.abs(t - node.end) > 5);
}

/** The clock has reached the step's `end`. The player ends every step itself (ADR-0041): YouTube
 * is never given an `endSeconds`, so it stops only at the end of the whole video. */
export function reachedEnd(node: ShowNode, t: number): boolean {
  return typeof node.end === "number" && t >= node.end;
}

/** A step starting at `start` can begin from the clock where it is, with no seek: the video is
 * already there, as when one step plays on into the next (ADR-0041). */
export function playsOnFrom(t: number | null, start: number): boolean {
  return t !== null && Math.abs(t - start) <= PLAY_ON_SLACK;
}

/** `to` starts where `from` ends, in the same video, so reaching `from`'s end is reaching `to`. A
 * choice of `to` while `from` plays is answered by playing on (ADR-0041). */
export function continuesInto(show: ShowConfig, from: ShowNode, to: ShowNode): boolean {
  const video = (n: ShowNode): string | undefined => n.videoId || show.masterVideoId;
  if (typeof from.end !== "number" || video(from) !== video(to)) return false;
  return Math.abs((to.start ?? 0) - from.end) <= PLAY_ON_SLACK;
}

/** The first reading after a seek on real YouTube is still the clock from before it (measured
 * 2026-12-06, journal): a reading exactly equal to the pre-seek clock is that stale value. */
export function staleRead(seekedFrom: number | null, t: number): boolean {
  return seekedFrom !== null && t === seekedFrom;
}
