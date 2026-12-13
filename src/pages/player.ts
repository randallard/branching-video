// ─────────────────────────────────────────────
// Branching Video Player
// Reads a show config, manages node routing, embeds YouTube via the IFrame API.
// ─────────────────────────────────────────────
import { normalizeConfig } from "../core/config.ts";
import type { EndScreen, ShowConfig, ShowNode } from "../core/config.ts";
import { menuSections } from "../core/menu.ts";
import { quickLoop } from "../core/quickloop.ts";
import {
  continuesInto,
  cueDue,
  endIsReal,
  initialPlayback,
  playsOnFrom,
  reachedEnd,
  reducePlayback,
  staleRead,
} from "../core/playback.ts";
import type { PlaybackAction } from "../core/playback.ts";
import { segmentEndAction } from "../core/routing.ts";
import { escapeHtml } from "../core/text.ts";
import { getTransfer } from "../shell/drafts.ts";
import { errorMessage } from "../shell/files.ts";
import { YT_STATE, loadYouTubeApi } from "../shell/youtube.ts";
import type { YTPlayer } from "../shell/youtube.ts";
import { byId } from "../ui/dom.ts";

// Config source: `?config=relative/path.json` (same-origin relative paths only),
// `?config=transfer` (handed over from Studio/home in localStorage), otherwise config.json.
const cfgParam = new URLSearchParams(location.search).get("config");
const CONFIG_URL =
  cfgParam && !/^[a-z]+:/i.test(cfgParam) && !cfgParam.startsWith("//") ? cfgParam : "config.json";
// Story C1 (ADR-0039): `&loop=1#<nodeId>` replays that one step until the viewer turns it off.
const LOOP_REQUESTED = new URLSearchParams(location.search).get("loop") === "1";
// Story O3b (ADR-0042): `?v=<id>&start=…&end=…` is a one-step show built from the link itself.
const QUICK = quickLoop(new URLSearchParams(location.search));
// The player ends every step itself (ADR-0041), so this sets how late an end can be. YouTube's
// getCurrentTime moves every 10 ms or so (measured 2026-12-06).
const POLL_INTERVAL_MS = 50;
const COUNTDOWN_TICK_MS = 50;

let config: ShowConfig | null = null;
const nodeMap = new Map<string, ShowNode>();
let ytPlayer: YTPlayer | null = null;
// The clock just before the last seek or load. Real YouTube's first reading after one is still this
// value (staleRead), so the poll skips readings equal to it until the clock moves. A mirror of
// YouTube's state, not the viewer's position.
let seekedFrom: number | null = null;
// Where the viewer is (ADR-0036): changed only through dispatch. The timers below are effects.
let playback = initialPlayback;
let choiceTimer: ReturnType<typeof setInterval> | null = null; // countdown (advances only while playing/ended)
let pollHandle: ReturnType<typeof setInterval> | null = null; // mid-segment time cues

// ── DOM refs ──────────────────────────────────
const $showTitle = byId("show-title");
const $nodeTitle = byId("node-title");
const $asideBadge = byId("aside-badge");
const $loopBtn = byId("loop-btn", HTMLButtonElement);
const $skipBtn = byId("skip-btn", HTMLButtonElement);
const $backBtn = byId("back-btn", HTMLButtonElement);
const $choices = byId("choices");
const $cdBar = byId("countdown-bar");
const $cdWrap = byId("countdown-wrap");
const $endScreen = byId("end-screen");
const $endHeading = byId("end-heading");
const $endBody = byId("end-body");
const $endLinks = byId("end-links");
const $status = byId("status");
const $menu = byId("menu");
const $menuToggle = byId("menu-toggle");
const $menuClose = byId("menu-close");
const $menuList = byId("menu-list");
const $menuIndexLink = byId("menu-index-link");

function dispatch(action: PlaybackAction): void {
  if (config) playback = reducePlayback(config, playback, action);
}

function currentNode(): ShowNode | undefined {
  return playback.nodeId === null ? undefined : nodeMap.get(playback.nodeId);
}

function currentTime(): number | null {
  return ytPlayer?.getCurrentTime ? ytPlayer.getCurrentTime() : null;
}

function playerState(): number | null {
  return ytPlayer?.getPlayerState ? ytPlayer.getPlayerState() : null;
}

// ── Bootstrap ────────────────────────────────

async function init(): Promise<void> {
  showStatus("Loading…");
  if (QUICK !== null && !QUICK.ok) {
    showStatus(`⚠️ ${escapeHtml(QUICK.error)}`);
    return;
  }
  let raw: unknown;
  try {
    if (QUICK !== null) {
      raw = QUICK.show;
    } else if (cfgParam === "transfer") {
      raw = getTransfer();
      if (raw === null) throw new Error("No transfer config found in browser storage.");
    } else {
      const res = await fetch(CONFIG_URL);
      if (!res.ok) throw new Error(`Could not load ${CONFIG_URL} (${String(res.status)})`);
      raw = await res.json();
    }
  } catch (e) {
    showStatus(
      `⚠️ ${escapeHtml(errorMessage(e))}<br><small>Make sure config.json is in the same directory as player.html</small>`
    );
    return;
  }

  // Normalizing also strips `_` comment fields.
  config = normalizeConfig(raw);
  if (!config) {
    showStatus(`⚠️ ${escapeHtml(CONFIG_URL)} is not a show config (no "nodes" array).`);
    return;
  }
  for (const node of config.nodes) nodeMap.set(node.id, node);

  $showTitle.textContent = config.title || "Interactive Video";
  document.title = config.title || "Interactive Video";

  loadYouTubeApi(onYTReady);
}

// ── YouTube IFrame API ────────────────────────

function onYTReady(yt: NonNullable<Window["YT"]>): void {
  ytPlayer = new yt.Player("yt-player", {
    width: "100%",
    height: "100%",
    playerVars: {
      autoplay: 1,
      controls: 1,
      rel: 0,
      modestbranding: 1,
      iv_load_policy: 3, // hide annotations
      enablejsapi: 1,
    },
    events: {
      onReady: onPlayerReady,
      onStateChange: onPlayerStateChange,
      onError: onPlayerError,
    },
  });
}

function onPlayerReady(): void {
  if (!config) return;
  hideStatus();
  // Navigate to node from URL hash, or startNode
  const hash = location.hash.replace("#", "").trim();
  const target = hash && nodeMap.has(hash) ? hash : config.startNode;
  // A quick-loop link has one step, so `loop=1` needs no hash to name it.
  const loop = LOOP_REQUESTED && (target === hash || QUICK !== null);
  // Loop mode needs a step named in the URL; without one, play normally.
  enter({ type: "navigate", nodeId: target, at: currentTime(), loop });
}

function onPlayerStateChange(e: { data: number }): void {
  if (e.data === YT_STATE.PLAYING) {
    // Held at a step's end (choices, an end screen): YouTube's own play button would run the
    // video on into whatever follows, so it stays paused until the viewer answers.
    if (playback.held) {
      ytPlayer?.pauseVideo?.();
      return;
    }
    dispatch({ type: "playing" });
    startPolling();
  } else if (e.data === YT_STATE.ENDED) {
    stopPolling();
    // The end of the whole video (no step is given an endSeconds, ADR-0041). YouTube fires
    // spurious ENDEDs during loadVideoById, and seekTo() from ENDED can re-fire one at the old time;
    // wait for the real end.
    if (!endIsReal(playback, currentNode(), currentTime())) return;
    onSegmentEnded();
  }
  // Other states (PAUSED, BUFFERING, CUED): leave polling alone; pollTick is a no-op when paused.
}

function startPolling(): void {
  if (pollHandle !== null) return;
  pollHandle = setInterval(pollTick, POLL_INTERVAL_MS);
}

function stopPolling(): void {
  if (pollHandle !== null) clearInterval(pollHandle);
  pollHandle = null;
}

function pollTick(): void {
  const t = currentTime();
  const node = currentNode();
  if (!node || t === null) return;
  // Right after a seek or load, real YouTube still reports the old clock for a reading or so.
  if (staleRead(seekedFrom, t)) return;
  seekedFrom = null;

  // Mid-segment choice cue
  if (cueDue(playback, node, t)) showChoices(node);

  // The step's end: YouTube plays on through it, so the player ends the step (ADR-0041).
  if (reachedEnd(node, t)) {
    stopPolling();
    onSegmentEnded();
  }
}

function resolveVideoId(node: ShowNode): string | null {
  return node.videoId || config?.masterVideoId || null;
}

function onPlayerError(e: { data: number }): void {
  showStatus(
    `⚠️ YouTube player error (code ${String(e.data)}).<br><small>Check that the videoId is correct and the video is Public or Unlisted.</small>`
  );
}

// ── Navigation ────────────────────────────────

function navigateTo(nodeId: string): void {
  // The clock as this segment is left: the branch point, if the target is an aside that takes one.
  enter({ type: "navigate", nodeId, at: currentTime() });
}

/** Back to the branch point a `returnAtCurrentTime` aside was entered from. */
function resumeBranch(): void {
  if (playback.branch) enter({ type: "resume" });
}

function enter(action: PlaybackAction): void {
  if (!config || !ytPlayer) return;
  clearChoices();
  hideEndScreen();
  stopPolling();
  dispatch(action);

  const node = action.type === "navigate" ? nodeMap.get(action.nodeId) : currentNode();
  if (!node) {
    if (action.type === "navigate") {
      showStatus(
        `⚠️ Node not found: <code>${escapeHtml(action.nodeId)}</code><br><small>Check your config.json for a matching id.</small>`
      );
    }
    return;
  }

  // Update URL hash (enables back/forward and deep linking). A loop's restart stays on the same
  // entry, so Back still leaves the step instead of replaying it.
  if (action.type !== "loop-restart") history.pushState(null, "", `#${node.id}`);
  renderLoop();

  // Update header
  $nodeTitle.textContent = node.title || "";
  document.title = [node.title, config.title].filter(Boolean).join(" — ");

  // Aside indicator
  if (node.isAside) {
    $asideBadge.classList.add("visible");
    $asideBadge.textContent = node.defaultAside ? "Aside" : "Deep dive";
  } else {
    $asideBadge.classList.remove("visible");
  }

  // Pattern B: persistent skip button for default asides
  const returnTo = node.returnTo;
  if (node.isAside && node.defaultAside && returnTo) {
    $skipBtn.textContent = "Skip → back to main";
    $skipBtn.classList.add("visible");
    $skipBtn.onclick = () => {
      navigateTo(returnTo);
    };
  } else {
    $skipBtn.classList.remove("visible");
    $skipBtn.onclick = null;
  }

  // Back-to-branch-point button: only meaningful when both opted in and an anchor was captured.
  if (node.returnAtCurrentTime && playback.branch) {
    $backBtn.textContent = "← Back to where I was";
    $backBtn.classList.add("visible");
    $backBtn.onclick = resumeBranch;
  } else {
    $backBtn.classList.remove("visible");
    $backBtn.onclick = null;
  }

  const videoId = resolveVideoId(node);
  if (!videoId) {
    showStatus(
      `⚠️ Node "${escapeHtml(node.id)}" has no videoId and no <code>masterVideoId</code> is set in config.`
    );
    return;
  }

  // node.start, or the branch point on resume.
  const startSec = playback.startAt;

  // One load per video, with no endSeconds: the player ends each step itself, so moving between
  // steps of a video is never a reload, and never a black frame (ADR-0041). A step that starts
  // where the clock already is (the next step in the video) doesn't even seek.
  const currentData = ytPlayer.getVideoData ? ytPlayer.getVideoData() : null;
  const sameVideo = currentData?.video_id === videoId;
  const t = currentTime();

  if (sameVideo) {
    // Only pre-arm readiness if the player is already PLAYING — otherwise we'd race
    // against a spurious ENDED that can fire when seekTo() is called from ENDED state.
    const stateBefore = playerState() ?? -1;
    if (!playsOnFrom(t, startSec)) {
      seekedFrom = t;
      ytPlayer.seekTo?.(startSec, true);
    }
    ytPlayer.playVideo?.();
    if (stateBefore === YT_STATE.PLAYING) {
      dispatch({ type: "playing" });
      startPolling();
    }
    // Otherwise: wait for the real PLAYING state event to make it ready + start polling.
  } else {
    seekedFrom = t;
    ytPlayer.loadVideoById?.({ videoId, startSeconds: startSec });
    ytPlayer.playVideo?.();
  }

  // Analytics hook — replace with your own event tracking if needed
  // e.g. gtag('event', 'node_view', { node_id: node.id, node_title: node.title });
}

/** The loop indicator doubles as its off switch. */
function renderLoop(): void {
  $loopBtn.classList.toggle("visible", playback.loop);
}

$loopBtn.addEventListener("click", () => {
  dispatch({ type: "loop-off" });
  renderLoop();
  // Drop `loop=1` from the address, so a reload plays normally from this step.
  const params = new URLSearchParams(location.search);
  params.delete("loop");
  history.replaceState(null, "", `${location.pathname}?${params.toString()}${location.hash}`);
});

function onSegmentEnded(): void {
  const node = currentNode();
  if (!node || !config) return;

  // Loop mode: back to this step's start, never on (ADR-0039).
  if (playback.loop) {
    enter({ type: "loop-restart" });
    return;
  }

  // Already chosen: a choice that plays on, or a resume past the cue. Play on into it (ADR-0041).
  if (playback.next !== null) {
    navigateTo(playback.next);
    return;
  }

  // Mid-segment choices still up at the end: the default, if there is one, is what the countdown
  // was counting to; otherwise wait here for the viewer.
  if (playback.choicesVisible) {
    const def = node.choices.find((c) => c.default);
    if (def) choose(node, def.target);
    else hold();
    return;
  }

  const action = segmentEndAction(config, node, playback.branch !== null);
  switch (action.kind) {
    case "resume-branch": // Resume at the original branch point this aside opted into.
      resumeBranch();
      return;
    case "auto-advance": // One default choice: a clean cut, no button or countdown (ADR-0031)
    case "return-to": // Aside with returnTo: auto-route back to the main line
    case "continue": // No way forward: play on into the next node (ADR-0022)
      navigateTo(action.nodeId);
      return;
    case "end-screen":
      hold();
      showEndScreen(action.endScreen);
      return;
    case "wrap": // Last node without an end screen: a simple replay
      hold();
      showEndScreen({ heading: "That's a wrap.", links: [{ label: "Watch again", target: node.id }] });
      return;
    case "choices":
      hold();
      showChoices(node);
      return;
  }
}

/** Pause at the step's end to wait on the viewer: YouTube would otherwise play on (ADR-0041). */
function hold(): void {
  dispatch({ type: "hold" });
  if (playback.held) ytPlayer?.pauseVideo?.();
}

/** The viewer's (or the countdown's) answer to the step's choices. A target that starts where this
 * step ends is answered by playing on: the choices go, and the step plays out into it (ADR-0041). */
function choose(node: ShowNode, targetId: string): void {
  const target = nodeMap.get(targetId);
  const t = currentTime();
  if (
    config &&
    target &&
    continuesInto(config, node, target) &&
    t !== null &&
    typeof node.end === "number" &&
    t < node.end
  ) {
    dispatch({ type: "commit", nodeId: targetId });
    clearChoices();
    return;
  }
  navigateTo(targetId);
}

// ── Choice UI ─────────────────────────────────

function showChoices(node: ShowNode): void {
  clearChoices();
  dispatch({ type: "show-choices" });
  // Loop mode, or a step whose next is already chosen, puts up no choices.
  if (!playback.choicesVisible) return;

  // Mid-segment: countdown runs until `end` is reached.
  // End-of-segment: fall back to configured choiceDisplaySeconds.
  let displaySeconds: number;
  if (typeof node.showChoicesAt === "number" && typeof node.end === "number") {
    const now = currentTime() ?? node.showChoicesAt;
    displaySeconds = Math.max(0, node.end - now);
  } else {
    displaySeconds = config?.choiceDisplaySeconds ?? 8;
  }

  const defaultChoice = node.choices.find((c) => c.default);

  // Build buttons
  for (const choice of node.choices) {
    const btn = document.createElement("button");
    btn.className = `choice-btn ${choice.style === "secondary" ? "secondary" : "primary"}`;
    btn.textContent = choice.label;
    btn.onclick = () => {
      // Analytics hook:
      // gtag('event', 'choice_click', { from: node.id, to: choice.target, label: choice.label });
      choose(node, choice.target);
    };
    $choices.appendChild(btn);
  }

  // Countdown bar (only if there's a default to auto-fire).
  // Tied to player state so pausing the video pauses the countdown.
  if (defaultChoice && displaySeconds > 0) {
    $cdWrap.style.display = "block";
    startCountdown(displaySeconds, () => {
      choose(node, defaultChoice.target);
    });
  } else {
    $cdWrap.style.display = "none";
  }

  // Trigger CSS transition
  requestAnimationFrame(() => {
    $choices.classList.add("visible");
  });
}

function startCountdown(durationSec: number, onComplete: () => void): void {
  const durationMs = durationSec * 1000;
  let elapsedMs = 0;
  let lastTick = performance.now();

  choiceTimer = setInterval(() => {
    const now = performance.now();
    const dt = now - lastTick;
    lastTick = now;

    // Advance only when the video is playing, ended, or held at the step's end by the player.
    // The viewer pausing, buffering, or cued freezes the countdown.
    const state = playerState() ?? YT_STATE.PLAYING;
    if (playback.held || state === YT_STATE.PLAYING || state === YT_STATE.ENDED) elapsedMs += dt;

    const fraction = Math.min(elapsedMs / durationMs, 1);
    $cdBar.style.transform = `scaleX(${String(1 - fraction)})`;

    if (fraction >= 1) {
      if (choiceTimer !== null) clearInterval(choiceTimer);
      choiceTimer = null;
      onComplete();
    }
  }, COUNTDOWN_TICK_MS);
}

/** The choice UI only; `playback.choicesVisible` clears when the segment is left. */
function clearChoices(): void {
  if (choiceTimer !== null) clearInterval(choiceTimer);
  choiceTimer = null;

  $choices.classList.remove("visible");
  $cdBar.style.transform = "scaleX(1)";

  // Remove all choice buttons (keep countdown-wrap)
  for (const b of Array.from($choices.querySelectorAll(".choice-btn"))) b.remove();
}

// ── End screen ───────────────────────────────

function showEndScreen(endScreen: EndScreen): void {
  $endHeading.textContent = endScreen.heading || "The end.";
  $endBody.textContent = endScreen.body || "";
  $endLinks.innerHTML = "";

  for (const link of endScreen.links) {
    const a = document.createElement("a");
    a.className = "end-link-btn";
    a.textContent = link.label;

    const target = link.target;
    if (target) {
      // Internal node link
      a.href = `#${target}`;
      a.onclick = (e) => {
        e.preventDefault();
        hideEndScreen();
        navigateTo(target);
      };
    } else if (link.url) {
      a.href = link.url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
    }

    $endLinks.appendChild(a);
  }

  $endScreen.classList.add("visible");
}

function hideEndScreen(): void {
  $endScreen.classList.remove("visible");
}

// ── Status / error ────────────────────────────

/** `html` is trusted markup: every interpolated value is escaped at the call site. */
function showStatus(html: string): void {
  $status.innerHTML = html;
  $status.classList.add("visible");
}

function hideStatus(): void {
  $status.classList.remove("visible");
}

// ── Chapter menu ─────────────────────────────

function openMenu(): void {
  buildMenuList();
  $menu.classList.add("visible");
  $menu.setAttribute("aria-hidden", "false");
  $menuToggle.setAttribute("aria-expanded", "true");
}

function closeMenu(): void {
  $menu.classList.remove("visible");
  $menu.setAttribute("aria-hidden", "true");
  $menuToggle.setAttribute("aria-expanded", "false");
}

function buildMenuList(): void {
  if (!config) return;
  $menuList.innerHTML = "";

  // Update index link label from config title if available
  if (config.title) $menuIndexLink.textContent = "← " + config.title + " — All shows";

  for (const section of menuSections(config.nodes)) {
    if (section.heading) {
      const heading = document.createElement("li");
      heading.className = "menu-section";
      heading.textContent = section.heading;
      $menuList.appendChild(heading);
    }
    for (const node of section.nodes) appendMenuItem(node);
  }
}

function appendMenuItem(node: ShowNode): void {
  const item = document.createElement("button");
  item.className = "menu-item" + (playback.nodeId === node.id ? " current" : "");

  const title = document.createElement("span");
  title.className = "menu-item-title";
  title.textContent = node.title || node.id;
  item.appendChild(title);

  if (node.isAside) {
    const badge = document.createElement("span");
    badge.className = "menu-item-badge";
    badge.textContent = node.defaultAside ? "Aside" : "Deep dive";
    item.appendChild(badge);
  }

  item.onclick = () => {
    closeMenu();
    navigateTo(node.id);
  };

  const li = document.createElement("li");
  li.appendChild(item);
  $menuList.appendChild(li);
}

$menuToggle.addEventListener("click", openMenu);
$menuClose.addEventListener("click", closeMenu);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && $menu.classList.contains("visible")) closeMenu();
});

// ── Browser back/forward ─────────────────────

window.addEventListener("popstate", () => {
  const hash = location.hash.replace("#", "").trim();
  if (hash && nodeMap.has(hash) && hash !== playback.nodeId) {
    navigateTo(hash);
  }
});

// ── Go ────────────────────────────────────────
void init();
