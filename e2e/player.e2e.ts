// Playback routing against the fake IFrame API: segment ends, choices, countdown, asides, end
// screens, the chapter menu and history navigation.
import type { Page } from "@playwright/test";
import { expect, test, ytCalls, ytJump, ytPause, ytPlay, ytRate, ytReady, ytState, ytTime } from "./support/app.ts";

const PLAYING = 1;
const PAUSED = 2;

async function play(page: Page, show: string, hash = ""): Promise<void> {
  await page.goto(`player.html?config=e2e-fixtures/${show}${hash}`);
  await ytReady(page);
}

const nodeTitle = (page: Page) => page.locator("#node-title");
const choices = (page: Page) => page.locator("#choices .choice-btn");

test("a show of no-choice nodes plays straight through every node to a wrap (ADR-0022)", async ({
  app: { page },
}) => {
  test.slow();
  await page.addInitScript(() => {
    const visited: string[] = [];
    (window as unknown as { __visited: string[] }).__visited = visited;
    const push = history.pushState.bind(history);
    history.pushState = (data: unknown, unused: string, url?: string | URL | null) => {
      visited.push(String(url));
      push(data, unused, url);
    };
  });
  await play(page, "ukulele.json");
  await expect(nodeTitle(page)).toHaveText("intro");
  await ytRate(page, 200);

  await expect(page.locator("#end-heading")).toHaveText("That's a wrap.", { timeout: 30_000 });
  const visited = await page.evaluate(() => (window as unknown as { __visited: string[] }).__visited);
  expect(visited).toEqual([
    "#intro",
    "#string-names",
    "#string-names-2",
    "#notes-bc-ef",
    "#g-string-notes",
    "#strumming-count",
    "#strumming-count-concise",
    "#major-scale",
    "#major-scale-concise",
    "#chords-of-a-key",
    "#chords-of-a-key-concise",
  ]);
});

test("choices appear when a segment ends, and the default fires after the countdown", async ({ app: { page } }) => {
  await play(page, "branching.json");
  await expect(nodeTitle(page)).toHaveText("Intro");
  await ytJump(page, 9.9);
  await expect(choices(page)).toHaveText(["Left", "Right"]);
  await expect(page.locator("#countdown-wrap")).toBeVisible();
  await expect(nodeTitle(page)).toHaveText("Left path", { timeout: 5000 });
  await expect(choices(page)).toHaveCount(0);
});

test("a lone default choice cuts straight to its target, with no button or countdown (ADR-0031)", async ({
  app: { page },
}) => {
  // Record every choice button ever rendered, so a button that flashes up and vanishes fails too.
  await page.addInitScript(() => {
    const seen: string[] = [];
    (window as unknown as { __buttons: string[] }).__buttons = seen;
    new MutationObserver((records) => {
      for (const r of records)
        for (const n of r.addedNodes)
          if (n instanceof HTMLElement && n.classList.contains("choice-btn")) seen.push(n.textContent);
    }).observe(document, { childList: true, subtree: true });
  });
  await play(page, "single-choice.json");
  await expect(nodeTitle(page)).toHaveText("Intro");
  await ytJump(page, 9.9);
  // Its target, not the next node in order, and well inside the 8 s countdown it used to wait out.
  await expect(nodeTitle(page)).toHaveText("The target", { timeout: 2000 });
  expect(await ytTime(page)).toBeGreaterThanOrEqual(20);
  await expect(page.locator("#choices")).not.toHaveClass(/visible/);
  expect(await page.evaluate(() => (window as unknown as { __buttons: string[] }).__buttons)).toEqual([]);

  // A single choice that isn't the default still waits for the viewer.
  await ytJump(page, 29.9);
  await expect(choices(page)).toHaveText(["Finish"]);
});

test("clicking a choice goes to its target", async ({ app: { page } }) => {
  await play(page, "branching.json");
  await ytJump(page, 9.9);
  await page.locator("#choices .choice-btn", { hasText: "Right" }).click();
  await expect(nodeTitle(page)).toHaveText("Right path");
  expect(await ytTime(page)).toBeGreaterThanOrEqual(20);
});

test("pausing freezes a mid-segment choice countdown", async ({ app: { page } }) => {
  await play(page, "seamless.json", "#chapter-1");
  await ytJump(page, 50.5);
  await expect(choices(page)).toHaveCount(2);
  await ytPause(page);
  const bar = page.locator("#countdown-bar");
  const frozen = await bar.getAttribute("style");
  await page.waitForTimeout(1000);
  expect(await bar.getAttribute("style")).toBe(frozen);
  await expect(nodeTitle(page)).toHaveText(/Chapter 1/);
});

// ADR-0041: YouTube is never given an endSeconds, so the player holds the video at a step's end
// while it waits on the viewer, and the countdown runs while it's held.
test("a step's end holds the video under its choices, and the countdown still runs", async ({ app: { page } }) => {
  await play(page, "branching.json");
  await ytJump(page, 9.9);
  await expect(choices(page)).toHaveText(["Left", "Right"]);
  await expect.poll(() => ytState(page)).toBe(PAUSED);
  expect(await ytTime(page)).toBeLessThan(10.2);
  // YouTube's own play button doesn't run the video on under the choices.
  await ytPlay(page);
  await expect.poll(() => ytState(page)).toBe(PAUSED);
  await expect(nodeTitle(page)).toHaveText("Left path", { timeout: 5000 });
  await expect.poll(() => ytState(page)).toBe(PLAYING);
});

test("mid-segment choices appear at showChoicesAt, with no countdown when there's no default", async ({
  app: { page },
}) => {
  await play(page, "branching.json", "#left");
  await expect(nodeTitle(page)).toHaveText("Left path");
  await expect(choices(page)).toHaveCount(0);
  await ytJump(page, 12.5);
  await expect(choices(page)).toHaveText(["Deep dive"]);
  await expect(page.locator("#countdown-wrap")).toBeHidden();
});

test("an aside with returnAtCurrentTime offers a way back to the branch point", async ({ app: { page } }) => {
  await play(page, "branching.json", "#left");
  await ytJump(page, 12.5);
  await page.locator("#choices .choice-btn", { hasText: "Deep dive" }).click();
  await expect(nodeTitle(page)).toHaveText("The dive");
  await expect(page.locator("#aside-badge")).toHaveText("Deep dive");
  await expect(page.locator("#aside-badge")).toBeVisible();

  await page.locator("#back-btn").click();
  await expect(nodeTitle(page)).toHaveText("Left path");
  expect(Math.abs((await ytTime(page)) - 12.5)).toBeLessThan(1.5);
  // Resuming past the cue must not re-show the mid-segment choices.
  await page.waitForTimeout(600);
  await expect(choices(page)).toHaveCount(0);
});

test("an aside that reaches its end resumes at the branch point on its own", async ({ app: { page } }) => {
  await play(page, "branching.json", "#left");
  await ytJump(page, 13);
  await page.locator("#choices .choice-btn", { hasText: "Deep dive" }).click();
  await expect(nodeTitle(page)).toHaveText("The dive");
  await ytJump(page, 60.5);
  await expect(nodeTitle(page)).toHaveText("Left path");
  expect(Math.abs((await ytTime(page)) - 13)).toBeLessThan(1.5);
});

test("a step resumed from an aside stops at its own end, not the aside's (ADR-0040, ADR-0041)", async ({
  app: { page },
}) => {
  await play(page, "branching.json", "#left");
  await ytJump(page, 13);
  await page.locator("#choices .choice-btn", { hasText: "Deep dive" }).click();
  await expect(nodeTitle(page)).toHaveText("The dive");
  await ytJump(page, 60.5);
  await expect(nodeTitle(page)).toHaveText("Left path");
  // "Left path" ends at 20, and its one choice has no default. Played on, it must stop there with
  // its choice up, not run on toward the aside at 50 (it did on real YouTube, journal 2026-12-04-4).
  await ytRate(page, 20);
  await expect(choices(page)).toHaveText(["Deep dive"]);
  await page.waitForTimeout(1000);
  // The fake steps 1 s per 50 ms tick at 20×, so the player can stop up to one tick past 20.
  expect(await ytTime(page)).toBeLessThanOrEqual(21);
});

test("a default aside shows Skip → back to main, which returns to the main line", async ({ app: { page } }) => {
  await play(page, "branching.json", "#extra");
  await expect(nodeTitle(page)).toHaveText("Extra");
  await expect(page.locator("#aside-badge")).toHaveText("Aside");
  const skip = page.locator("#skip-btn");
  await expect(skip).toHaveText("Skip → back to main");
  await skip.click();
  await expect(nodeTitle(page)).toHaveText("Right path");
  await expect(skip).toBeHidden();
});

test("an end screen shows its heading, body and links, and an internal link navigates", async ({
  app: { page },
}) => {
  await play(page, "branching.json", "#finale");
  await expect(nodeTitle(page)).toHaveText("Finale");
  await ytJump(page, 49.95);
  const end = page.locator("#end-screen");
  await expect(end).toBeVisible();
  await expect(page.locator("#end-heading")).toHaveText("All done");
  await expect(page.locator("#end-body")).toHaveText("Thanks for watching");
  const site = end.locator("a", { hasText: "Site" });
  await expect(site).toHaveAttribute("href", "https://example.com/");
  await expect(site).toHaveAttribute("target", "_blank");
  await expect(site).toHaveAttribute("rel", "noopener noreferrer");

  await end.locator("a", { hasText: "Again" }).click();
  await expect(nodeTitle(page)).toHaveText("Intro");
  await expect(end).toBeHidden();
});

test("the chapter menu groups main chapters and deep dives, marks asides, and navigates", async ({
  app: { page },
}) => {
  await play(page, "branching.json");
  await expect(nodeTitle(page)).toHaveText("Intro");
  await page.locator("#menu-toggle").click();
  const menu = page.locator("#menu");
  await expect(menu).toHaveAttribute("aria-hidden", "false");
  const items = page.locator("#menu-list .menu-item");
  await expect(page.locator("#menu-list .menu-section")).toHaveText(["Main chapters", "Deep dives"]);
  // Config order within each group; the two asides move under their own heading.
  await expect(items.locator(".menu-item-title")).toHaveText([
    "Intro",
    "Left path",
    "Right path",
    "Finale",
    "The dive",
    "Extra",
  ]);
  await expect(items.filter({ hasText: "The dive" }).locator(".menu-item-badge")).toHaveText("Deep dive");
  await expect(items.filter({ hasText: "Extra" }).locator(".menu-item-badge")).toHaveText("Aside");
  await expect(items.filter({ hasText: "Intro" })).toHaveClass(/current/);

  await items.filter({ hasText: "Finale" }).click();
  await expect(nodeTitle(page)).toHaveText("Finale");
  await expect(menu).toHaveAttribute("aria-hidden", "true");

  await page.locator("#menu-toggle").click();
  await page.keyboard.press("Escape");
  await expect(menu).toHaveAttribute("aria-hidden", "true");
});

test("a show with no asides keeps a flat chapter menu", async ({ app: { page } }) => {
  await play(page, "ukulele.json");
  await page.locator("#menu-toggle").click();
  await expect(page.locator("#menu-list .menu-item")).toHaveCount(11);
  await expect(page.locator("#menu-list .menu-section")).toHaveCount(0);
});

test("browser back returns to the previous node", async ({ app: { page } }) => {
  await play(page, "branching.json");
  await ytJump(page, 9.9);
  await page.locator("#choices .choice-btn", { hasText: "Right" }).click();
  await expect(nodeTitle(page)).toHaveText("Right path");
  await page.goBack();
  await expect(nodeTitle(page)).toHaveText("Intro");
});

test("a deep link starts at that node", async ({ app: { page } }) => {
  await play(page, "branching.json", "#right");
  await expect(nodeTitle(page)).toHaveText("Right path");
});

test("a missing config says so instead of failing silently", async ({ app }) => {
  app.allow.push(/404/);
  await app.page.goto("player.html?config=e2e-fixtures/nope.json");
  await expect(app.page.locator("#status")).toContainText("Could not load e2e-fixtures/nope.json (404)");
});

// Story C1 (ADR-0039): `&loop=1#<nodeId>` replays one step until the viewer turns the loop off.
test("loop mode replays one step at its end, with no choices, until it's turned off", async ({ app: { page } }) => {
  await play(page, "branching.json", "&loop=1#intro");
  await expect(nodeTitle(page)).toHaveText("Intro");
  const loopBtn = page.locator("#loop-btn");
  await expect(loopBtn).toBeVisible();

  // Twice through the end: back to the start each time, never on to the choices.
  for (let i = 0; i < 2; i++) {
    await ytJump(page, 9.9);
    await expect.poll(() => ytTime(page)).toBeLessThan(5);
    await expect(nodeTitle(page)).toHaveText("Intro");
    await expect(choices(page)).toHaveCount(0);
    expect(page.url()).toContain("#intro");
  }

  // Off: the indicator goes, the address drops loop=1, and the next end routes as usual.
  await loopBtn.click();
  await expect(loopBtn).toBeHidden();
  expect(page.url()).not.toContain("loop=1");
  await ytJump(page, 9.9);
  await expect(choices(page)).toHaveText(["Left", "Right"]);
});

test("loop mode holds a step past its mid-segment choice cue", async ({ app: { page } }) => {
  await play(page, "branching.json", "&loop=1#left");
  await expect(nodeTitle(page)).toHaveText("Left path");
  await ytJump(page, 12.5); // past showChoicesAt: 12
  await expect.poll(() => ytTime(page)).toBeGreaterThan(12.6);
  await expect(choices(page)).toHaveCount(0);
  await ytJump(page, 19.9);
  await expect.poll(() => ytTime(page)).toBeLessThan(15);
  await expect(nodeTitle(page)).toHaveText("Left path");
});

test("loop=1 without a step plays normally from the start node", async ({ app: { page } }) => {
  await play(page, "branching.json", "&loop=1");
  await expect(nodeTitle(page)).toHaveText("Intro");
  await expect(page.locator("#loop-btn")).toBeHidden();
  await ytJump(page, 9.9);
  await expect(choices(page)).toHaveText(["Left", "Right"]);
});

// Story O3b (ADR-0042): `?v=<id>&start=…&end=…` is a one-step show built from the link, no file.
test.describe("a part of a video straight from its link (ADR-0042)", () => {
  const VIDEO = "BBBBBBBBBBB";
  const videoOf = (page: Page) =>
    page.evaluate(() => (window as unknown as { __ytPlayer: { videoId: string | null } }).__ytPlayer.videoId);

  test("loop=1 replays the part, with no choices and no hash needed", async ({ app: { page } }) => {
    await page.goto(`player.html?v=${VIDEO}&start=1:30&end=100&loop=1&title=Bars%209%E2%80%9316`);
    await ytReady(page);
    await expect(page.locator("#show-title")).toHaveText("Bars 9–16");
    await expect(page.locator("#loop-btn")).toBeVisible();
    expect(await videoOf(page)).toBe(VIDEO);
    await expect.poll(() => ytTime(page)).toBeGreaterThanOrEqual(90);

    for (let i = 0; i < 2; i++) {
      await ytJump(page, 99.9);
      await expect.poll(() => ytTime(page)).toBeLessThan(95);
      await expect.poll(() => ytTime(page)).toBeGreaterThanOrEqual(90);
      await expect(choices(page)).toHaveCount(0);
    }
  });

  test("without loop=1 the part plays once, to a wrap", async ({ app: { page } }) => {
    await page.goto(`player.html?v=${VIDEO}&start=30&end=40`);
    await ytReady(page);
    await expect(page.locator("#loop-btn")).toBeHidden();
    await ytJump(page, 39.9);
    await expect(page.locator("#end-heading")).toHaveText("That's a wrap.");
  });

  test("a v that isn't a video id says so and plays nothing", async ({ app: { page } }) => {
    await page.goto(`player.html?v=${encodeURIComponent("https://example.com/x")}&loop=1`);
    await expect(page.locator("#status")).toContainText("isn't a YouTube video id");
    expect(await page.evaluate(() => "__ytPlayer" in window)).toBe(false);
  });

  test("an end before the start says so", async ({ app: { page } }) => {
    await page.goto(`player.html?v=${VIDEO}&start=50&end=20`);
    await expect(page.locator("#status")).toContainText("The end time has to come after the start time.");
  });
});

// ADR-0041: one load per video. Steps of the same video play on or seek; nothing reloads.
test.describe("seamless cuts (ADR-0041)", () => {
  test("Continue takes the choices down and the step plays on into the next, with no seek or reload", async ({
    app: { page },
  }) => {
    await play(page, "seamless.json", "#chapter-1");
    await ytJump(page, 50.5);
    await expect(choices(page)).toHaveCount(2);
    const before = (await ytCalls(page)).length;
    await page.locator("#choices .choice-btn", { hasText: "Continue" }).click();
    await expect(choices(page)).toHaveCount(0);
    // Still chapter 1, still playing: Continue doesn't jump to 60.
    await expect(nodeTitle(page)).toHaveText(/Chapter 1/);
    expect(await ytTime(page)).toBeLessThan(55);
    expect(await ytState(page)).toBe(PLAYING);
    await ytJump(page, 59.9);
    await expect(nodeTitle(page)).toHaveText(/Chapter 2/);
    expect(await ytState(page)).toBe(PLAYING);
    expect((await ytCalls(page)).slice(before)).toEqual([]);
  });

  test("the countdown's default plays on the same way", async ({ app: { page } }) => {
    await play(page, "seamless.json", "#chapter-1");
    await ytJump(page, 50.5);
    await expect(choices(page)).toHaveCount(2);
    const before = (await ytCalls(page)).length;
    await ytRate(page, 10);
    await expect(nodeTitle(page)).toHaveText(/Chapter 2/, { timeout: 5000 });
    expect((await ytCalls(page)).slice(before)).toEqual([]);
  });

  test("a deep dive and the way back are seeks, and back past the cue it plays on into the default", async ({
    app: { page },
  }) => {
    await play(page, "seamless.json", "#chapter-1");
    expect(await ytCalls(page)).toEqual(["load 30"]);
    await ytJump(page, 52);
    await page.locator("#choices .choice-btn", { hasText: "Deep dive" }).click();
    await expect(nodeTitle(page)).toHaveText(/Aside/);
    await ytJump(page, 109.9);
    await expect(nodeTitle(page)).toHaveText(/Chapter 1/);
    expect(Math.abs((await ytTime(page)) - 52)).toBeLessThan(1);
    // The choices were answered by taking the aside: none come up again, and at 60 it plays on.
    await ytJump(page, 59.9);
    await expect(nodeTitle(page)).toHaveText(/Chapter 2/);
    await expect(choices(page)).toHaveCount(0);
    expect(await ytState(page)).toBe(PLAYING);
    const calls = await ytCalls(page);
    expect(calls.filter((c) => c.startsWith("load"))).toEqual(["load 30"]);
    expect(calls).toHaveLength(3);
    expect(calls[1]).toBe("seek 90");
    expect(calls[2]).toMatch(/^seek 52(\.\d+)?$/);
  });

  test("a default aside plays straight on into the step it returns to", async ({ app: { page } }) => {
    await play(page, "seamless.json", "#aside-default");
    await ytJump(page, 129.9);
    await expect(nodeTitle(page)).toHaveText(/Outro/);
    expect(await ytCalls(page)).toEqual(["load 110"]);
  });
});
