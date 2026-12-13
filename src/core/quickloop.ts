/**
 * Story O3b (cycle-in's stories.md, ADR-0042): `player.html?v=<videoId>&start=<s>&end=<e>` plays
 * one part of a YouTube video with no show file. Adding `&loop=1` loops it. The player builds a
 * one-step show in memory from the link, and that show goes through the same reducer and loop
 * mode as any other (C1, ADR-0039).
 *
 * `v` is a bare 11-character id and never a URL, so the player still fetches only its own files.
 * A time is seconds (`75`, `75.5`) or minutes and seconds (`1:15`, `1:15.5`).
 */
import type { ShowConfig } from "./config.ts";

/** The one step's id, which a loop link names in its hash. */
export const QUICK_STEP_ID = "part";

const BARE_ID = /^[A-Za-z0-9_-]{11}$/;
const SECONDS = /^\d+(\.\d+)?$/;
const MIN_SEC = /^(\d+):([0-5]?\d(\.\d+)?)$/;

/** A time written as seconds or m:ss, in seconds. `undefined` when it isn't one. */
export function parseTime(text: string): number | undefined {
  const s = text.trim();
  if (SECONDS.test(s)) return Number(s);
  const m = MIN_SEC.exec(s);
  if (m) return Number(m[1]) * 60 + Number(m[2]);
  return undefined;
}

export type QuickLoop =
  | { ok: true; show: ShowConfig; loop: boolean }
  | { ok: false; error: string };

/**
 * The show a `?v=` link describes, or `null` when the link has no `v` (it's an ordinary
 * `?config=` link). A bad id or range is an error the player shows, as it does for a missing
 * config.
 */
export function quickLoop(params: URLSearchParams): QuickLoop | null {
  const v = params.get("v");
  if (v === null) return null;
  if (!BARE_ID.test(v)) return { ok: false, error: `"${v}" isn't a YouTube video id.` };

  const startText = params.get("start");
  const endText = params.get("end");
  const start = startText === null || startText === "" ? 0 : parseTime(startText);
  const end = endText === null || endText === "" ? undefined : parseTime(endText);
  if (start === undefined) return { ok: false, error: `The start time "${startText ?? ""}" isn't a time.` };
  if (endText !== null && endText !== "" && end === undefined) {
    return { ok: false, error: `The end time "${endText}" isn't a time.` };
  }
  if (end !== undefined && end <= start) {
    return { ok: false, error: "The end time has to come after the start time." };
  }

  const title = params.get("title")?.trim() || "Practice";
  return {
    ok: true,
    loop: params.get("loop") === "1",
    show: {
      title,
      startNode: QUICK_STEP_ID,
      nodes: [
        {
          id: QUICK_STEP_ID,
          title,
          videoId: v,
          start,
          end,
          choices: [],
        },
      ],
    },
  };
}
