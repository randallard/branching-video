// A stand-in for https://www.youtube.com/iframe_api, served by the tests in its place (ADR-0027).
// It implements the slice of the IFrame Player API that src/shell/youtube.ts types, with a clock
// the test drives: time advances only while PLAYING, at `window.__ytRate` seconds per second, and
// a segment loaded with `endSeconds` fires ENDED when it gets there. A seek keeps that end. `window.__ytPlayer.jump(t)`
// moves the clock without a seek event, as if the video had played to `t`. As on real YouTube
// (measured 2026-12-06), the first reading after a seek or load is still the old clock, until the
// next tick. Every seek and load is logged to `window.__ytCalls`, so a test can tell a cut that
// played on from one that sought or reloaded.
(() => {
  const ENDED = 0;
  const PLAYING = 1;
  const PAUSED = 2;
  const BUFFERING = 3;
  const CUED = 5;
  const TICK_MS = 50;

  class FakePlayer {
    constructor(_elementId, options) {
      this.t = 0;
      this.state = -1;
      this.end = null;
      this.stale = null;
      this.videoId = options.videoId ?? null;
      this.events = options.events ?? {};
      window.__ytPlayer = this;
      window.__ytCalls = [];
      setTimeout(() => {
        if (this.videoId) this.setState(CUED);
        this.events.onReady?.();
      }, 0);
      setInterval(() => {
        this.tick();
      }, TICK_MS);
    }

    setState(state) {
      if (state === this.state) return;
      this.state = state;
      this.events.onStateChange?.({ data: state });
    }

    tick() {
      this.stale = null;
      if (this.state !== PLAYING) return;
      this.t += (TICK_MS / 1000) * Number(window.__ytRate ?? 1);
      if (this.end !== null && this.t >= this.end) {
        this.t = this.end;
        this.setState(ENDED);
      }
    }

    getCurrentTime() {
      return this.stale ?? this.t;
    }

    getPlayerState() {
      return this.state;
    }

    getVideoData() {
      return { video_id: this.videoId ?? undefined };
    }

    // A seek keeps the endSeconds the video was loaded with, as real YouTube does: only
    // loadVideoById sets a new one. A seek to or past that end doesn't play from there; real
    // YouTube ends the video and falls back to 0, which this models (journal 2026-12-04-3).
    seekTo(seconds) {
      window.__ytCalls.push(`seek ${String(seconds)}`);
      this.stale = this.t;
      if (this.end !== null && seconds >= this.end) {
        this.t = 0;
        this.setState(ENDED);
        return;
      }
      this.t = seconds;
    }

    playVideo() {
      this.setState(PLAYING);
    }

    pauseVideo() {
      this.setState(PAUSED);
    }

    loadVideoById(args) {
      window.__ytCalls.push(`load ${String(args.startSeconds ?? 0)}${args.endSeconds === undefined ? "" : `-${String(args.endSeconds)}`}`);
      this.stale = this.t;
      this.videoId = args.videoId;
      this.t = args.startSeconds ?? 0;
      this.end = args.endSeconds ?? null;
      this.setState(BUFFERING);
    }

    jump(seconds) {
      this.stale = null;
      this.t = seconds;
    }
  }

  window.YT = { Player: FakePlayer };
  window.onYouTubeIframeAPIReady?.();
})();
