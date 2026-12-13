import { describe, expect, it } from "vitest";
import fc from "fast-check";
import { normalizeConfig } from "./config.ts";
import { QUICK_STEP_ID, parseTime, quickLoop } from "./quickloop.ts";

const ID = "dQw4w9WgXcQ";
const link = (q: string) => quickLoop(new URLSearchParams(q));

const videoId = fc.stringMatching(/^[A-Za-z0-9_-]{11}$/);
// Times as a link carries them: whole or tenths of a second, under ten hours.
const time = fc.integer({ min: 0, max: 360_000 }).map((n) => n / 10);

describe("parseTime", () => {
  it("reads seconds and m:ss", () => {
    expect(parseTime("75")).toBe(75);
    expect(parseTime("75.5")).toBe(75.5);
    expect(parseTime("1:15")).toBe(75);
    expect(parseTime("1:15.5")).toBe(75.5);
    expect(parseTime(" 0:05 ")).toBe(5);
  });

  it("refuses anything else", () => {
    for (const bad of ["", "-3", "1:75", "abc", "1:2:3", "1e3", "Infinity"]) {
      expect(parseTime(bad)).toBeUndefined();
    }
  });

  it("m:ss and seconds agree for every time", () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 600 }), fc.integer({ min: 0, max: 59 }), (m, s) => {
        expect(parseTime(`${String(m)}:${String(s).padStart(2, "0")}`)).toBe(parseTime(String(m * 60 + s)));
      })
    );
  });
});

describe("quickLoop (story O3b, ADR-0042)", () => {
  it("is null for a link with no v, so ?config= links are untouched", () => {
    expect(link("")).toBeNull();
    expect(link("config=live/show.json&loop=1")).toBeNull();
  });

  it("any id and range make a one-step show the player's own normalizer keeps as it is", () => {
    fc.assert(
      fc.property(videoId, time, time, fc.boolean(), (v, a, b, loop) => {
        fc.pre(a !== b);
        const [start, end] = a < b ? [a, b] : [b, a];
        const r = link(`v=${v}&start=${String(start)}&end=${String(end)}${loop ? "&loop=1" : ""}`);
        expect(r?.ok).toBe(true);
        if (!r?.ok) return;
        expect(r.loop).toBe(loop);
        expect(r.show.startNode).toBe(QUICK_STEP_ID);
        expect(r.show.nodes).toHaveLength(1);
        expect(r.show.nodes[0]).toMatchObject({ id: QUICK_STEP_ID, videoId: v, start, end, choices: [] });
        expect(normalizeConfig(r.show)).toEqual(r.show);
      })
    );
  });

  it("with no range, the whole video plays from 0 to its own end", () => {
    const r = link(`v=${ID}&loop=1`);
    expect(r?.ok && r.show.nodes[0]).toMatchObject({ start: 0, end: undefined });
  });

  it("a start alone plays from there to the video's end", () => {
    const r = link(`v=${ID}&start=1:30`);
    expect(r?.ok && r.show.nodes[0]).toMatchObject({ start: 90, end: undefined });
  });

  it("an end at or before the start is an error, for every pair", () => {
    fc.assert(
      fc.property(time, time, (a, b) => {
        const [start, end] = a >= b ? [a, b] : [b, a];
        expect(link(`v=${ID}&start=${String(start)}&end=${String(end)}`)).toMatchObject({ ok: false });
      })
    );
  });

  it("a v that isn't a bare id is an error, so a URL is never fetched or embedded", () => {
    for (const bad of ["https://youtu.be/dQw4w9WgXcQ", "short", "dQw4w9WgXcQx", "../config.json"]) {
      expect(link(`v=${encodeURIComponent(bad)}`)).toMatchObject({ ok: false });
    }
  });

  it("a time that isn't one is an error naming it", () => {
    expect(link(`v=${ID}&start=soon`)).toEqual({ ok: false, error: 'The start time "soon" isn\'t a time.' });
    expect(link(`v=${ID}&end=1:99`)).toEqual({ ok: false, error: 'The end time "1:99" isn\'t a time.' });
  });

  it("the title comes from the link, or is Practice", () => {
    const named = link(`v=${ID}&title=${encodeURIComponent("Bach, bars 9–16")}`);
    expect(named?.ok && named.show.title).toBe("Bach, bars 9–16");
    const plain = link(`v=${ID}`);
    expect(plain?.ok && plain.show.title).toBe("Practice");
  });
});
