# Branching Video Player

> **⚠️ Early development — breaking changes can happen at any time.** Config formats, storage,
> URLs and behaviour may change without notice or migration while this is being built. Not yet
> handed out to anyone. **If you're excited to use this, let me know** (open an issue) and
> development will switch to a mode that doesn't introduce breaking changes.

A lightweight, self-hosted interactive video player that supports non-linear storytelling — deep dives, asides, and viewer-controlled paths — built on YouTube's free infrastructure.

No monthly platform fees. No vendor lock-in. Just a JSON config, a handful of static pages, and free static hosting.

---

## How it works

Each video segment is a **node**. Nodes connect to other nodes via **choices** (buttons the viewer clicks) or **defaults** (automatic progression). The structure lives in `config.json`. The player reads it, embeds the right YouTube video, shows choices at the right moment, and routes accordingly.

Deep links work out of the box — every node has its own URL (`/player.html#node-id`), so a YouTube card, TikTok description, or any external link can drop a viewer directly into any point in the story.

---

## The two aside patterns

This player is built around two specific branching patterns:

**Pattern A — Optional aside (viewer chooses to dive in)**
```
Main line: [...topic A...] → choice appears
  • "Tell me more about X"  → aside node → auto-returns to main line resume point
  • "Keep going" (default)  → next main line node (auto-advances if viewer ignores choice)
```

**Pattern B — Default aside (everyone sees it, but can skip)**
```
Main line: [...topic A...] → aside plays automatically
  • "Skip this / back to main" button visible throughout aside
  → aside ends → continues to next main line node
```

Both patterns are declared in `config.json`. The player handles the routing.

---

## Repository structure

```
/
├── index.html, player.html, studio.html, editor.html, create.html
│                           # The pages (markup + CSS); each loads its script from src/pages/
├── public/                 # Served as-is at the site root
│   ├── config.json         # Default config the player loads when no ?config= is given
│   ├── config.example.json # Reference config — copy and edit
│   └── live/               # Your show configs; the landing page + the editor's Configs menu list them
├── src/
│   ├── core/               # Pure logic, property-tested: config model, validation, serialization
│   ├── shell/              # Browser IO: YouTube API, localStorage drafts, files, show discovery
│   ├── ui/                 # DOM helpers
│   └── pages/              # One entry script per page
├── tools/validate-config.ts # `pnpm validate <file>` — catches broken graphs
├── vite.config.ts          # Multi-page build; generates live/manifest.json from public/live/
└── docs/                   # PROGRESS, ADRs (why it's built this way), journal
```

---

## Setup

### 1. Prepare your videos

Upload each segment to YouTube as **Unlisted**. Copy the video ID from the URL — it's the part after `v=`, e.g. `https://youtube.com/watch?v=`**`dQw4w9WgXcQ`**.

Unlisted means the videos won't appear in search or your channel, but anyone with the link (or your embedded player) can watch them.

### 2. Edit config.json

Two ways:

- **Visual editor (recommended)** — run the dev server and open `editor.html`. It loads the existing `config.json`, gives you a form for every field, dropdowns for `target`/`returnTo` (no typos), and live validation as you type.
  - **New…** starts a fresh config — paste a YouTube URL (or video ID) and it scaffolds `masterVideoId`, a starter `intro` node, and auto-fills the show title from YouTube; leave it blank for an empty config.
  - **Open…** loads any config file from your machine; **Save As…** asks for a file name and saves it. On Chromium desktop it writes straight to a folder you pick; in other browsers it saves to your Downloads folder (enable "ask where to save each file" in your browser settings if you want to choose the location each time).
  - **Configs** lists every show in `public/live/` and opens the selected one in the player (`player.html?config=live/…`). The list (`live/manifest.json`) is generated from that folder by the dev server and the build, so new shows appear without an extra step.
- **By hand** — see `config.example.json` for the full schema with comments. Minimum viable node:

```json
{
  "id": "intro",
  "videoId": "dQw4w9WgXcQ",
  "choices": [
    { "label": "Continue", "target": "chapter-1", "default": true }
  ]
}
```

### 3. Deploy

The site is built by CI and published from the build artifact, **not** from the branch root —
see [ADR-0006](docs/adr/0006-pages-deploy-from-ci-build-artifact.md). Two one-time settings on
your fork:

1. **Settings → Pages → Build and deployment → Source → "GitHub Actions"** (not "Deploy from a branch").
2. **Settings → Secrets and variables → Actions → Variables → New repository variable** → name
   `DEPLOY_PAGES`, value `true`.

After that, every push to `main` runs `pnpm build` in CI and deploys `dist/` to Pages. The build
uses a relative base ([ADR-0020](docs/adr/0020-vite-multi-page-build-with-relative-base.md)), so
it works under `/<repo>/` on any fork with no extra configuration.

Your player URL will be `https://<user>.github.io/<repo>/player.html#intro`.

(Netlify also works if you want a custom domain with less DNS hassle — point it at the repo with
build command `pnpm build` and publish directory `dist`.)

### 4. Link from YouTube

In YouTube Studio, add a **Card** to your main video at the moment you want to offer the branch. Set the link to the specific node URL, e.g.:

```
https://your-project.netlify.app/player.html#deep-dive-surveillance
```

When the viewer clicks it, they land exactly at that node. When the aside ends, they're routed back to wherever you've set `returnTo`.

---

## config.json schema

Two ways to attach video to nodes:

- **One master video, sliced by time** — set top-level `masterVideoId` and give each node `start`/`end` seconds. One upload, many segments. This is the recommended workflow when you've recorded a single long video.
- **Separate uploads per segment** — set `videoId` per node (overrides `masterVideoId`). Use this for deep-dive asides that live as their own uploads.

You can mix the two freely: main-line nodes pull from the master video; deep dives point at separate uploads.

> ⚠️ **Finish the video with your last node.** Playback stops at the last node's `end` — whatever
> is left in the source video after that is never shown. If your master video runs 19:50 and your
> last node ends at 13:26, those final 6½ minutes are unreachable and viewers get the "That's a
> wrap" screen instead.
>
> So make the last node run to the end of the video. Either **leave its `end` unset** (the
> segment plays until the video itself ends — the simplest option), or set `end` to the video's
> full duration. If you *want* to stop before the video ends, that's fine — give the last node an
> `endScreen` so viewers get a deliberate ending rather than a generic replay prompt.
>
> Watch for this after marking chapters in Studio: Studio writes an `end` on every node it marks,
> including the last one, so a show you stopped chaptering partway through will stop playing
> there too.

```json
{
  "title": "Your show title",
  "startNode": "intro",
  "choiceDisplaySeconds": 8,
  "masterVideoId": "MASTER_VIDEO_ID",
  "nodes": [
    {
      "id": "intro",
      "title": "Introduction",
      "start": 0,
      "end": 45,
      "choices": [
        { "label": "Continue", "target": "chapter-1", "default": true }
      ]
    },
    {
      "id": "chapter-1",
      "title": "Chapter 1",
      "start": 45,
      "end": 180,
      "showChoicesAt": 165,
      "choices": [
        { "label": "Deep dive on X", "target": "aside-x", "style": "secondary" },
        { "label": "Continue", "target": "chapter-2", "default": true, "style": "primary" }
      ]
    },
    {
      "id": "aside-x",
      "title": "Deep Dive: X",
      "videoId": "SEPARATE_DEEP_DIVE_UPLOAD",
      "isAside": true,
      "returnTo": "chapter-2",
      "choices": []
    }
  ]
}
```

### Top-level fields

| Field | Required | Description |
|---|---|---|
| `title` | ✅ | Shown in browser tab |
| `startNode` | ✅ | Node id loaded when no `#hash` is present |
| `nodes` | ✅ | Array of node objects |
| `choiceDisplaySeconds` | — | Countdown for end-of-segment choices (default 8). Ignored when `showChoicesAt` + `end` are set; that countdown runs until `end`. |
| `masterVideoId` | — | Default YouTube videoId used by any node that doesn't set its own |

### Node fields

| Field | Required | Description |
|---|---|---|
| `id` | ✅ | Unique identifier, used in URLs (`#id`) |
| `title` | ✅ | Human-readable label (browser tab, analytics) |
| `videoId` | — | YouTube video ID. Required unless `masterVideoId` is set. |
| `start` | — | Seconds into the source video to begin this segment |
| `end` | — | Seconds into the source video to end this segment. YouTube stops here and fires the choice flow. Leave it unset to play until the source video ends — **do this on your last node**, or the rest of the video is unreachable (see the warning under [config.json schema](#configjson-schema)). |
| `showChoicesAt` | — | Seconds into the source video at which to reveal choices *mid-segment*. Video keeps playing; countdown runs until `end`. |
| `choices` | ✅ | Array of choice objects. If empty, the segment plays on into the **next node in the list** when it ends — unless it's an aside with `returnTo`, or has an `endScreen`. The last node with no choices shows a generic "That's a wrap / Watch again" screen at its `end`, so give that node an unset `end` (play to the video's end) or an `endScreen`. |
| `isAside` | — | Marks this node as an aside (affects badge/styling) |
| `returnTo` | — | Node to auto-route to when this segment ends (no choice needed) |
| `defaultAside` | — | If `true`, shows a persistent "Skip → back to main" button (requires `returnTo`) |
| `returnAtCurrentTime` | — | If `true`, shows a "← Back to where I was" button throughout this node and auto-resumes the branching node at the exact moment the viewer branched away. `returnTo` is used as the fallback when there is no captured branch point (e.g. someone deep-linked directly here). |
| `endScreen` | — | Object with `heading`, `body`, `links` — shown for terminal nodes |

### Choice fields

| Field | Required | Description |
|---|---|---|
| `label` | ✅ | Button text shown to viewer |
| `target` | ✅ | `id` of the node to navigate to |
| `default` | — | If `true`, player auto-navigates here when the countdown expires |
| `style` | — | `"primary"` or `"secondary"` — affects button appearance |

Any field whose name starts with `_` is ignored by the player and validator — use it for inline notes (`"_note": "this is a midpoint cliffhanger"`).

### Validating your config

Before deploying, run:

```bash
pnpm validate public/live/your-show.json
```

It checks: JSON parses, all `target`s and `returnTo`s resolve, exactly one default per choice set, `start < end`, `showChoicesAt` falls inside the segment, no duplicate ids, no unreachable nodes. Exits non-zero on errors so you can wire it into CI.

---

## Deep linking from external platforms

Every node is directly linkable. The URL hash is the node ID.

| Platform | How to link |
|---|---|
| **YouTube** | Card → external link → `https://yoursite.com/player.html#node-id` |
| **TikTok** | Link in bio or video overlay (business account) → same URL |
| **Nebula / anywhere** | Description link → same URL |
| **Your own site** | `<a href="/player.html#node-id">` |

The player reads the hash on load and starts at that node. If no hash is present, it starts at `startNode`.

---

## Adding new content

For a slice of the master video:

1. Find the `start`/`end` timestamps in the existing upload (YouTube's scrubber shows seconds)
2. Add a new node to your show's config with those `start`/`end` values
3. Wire it into the existing graph via another node's `choices`
   — and if the new node is now the **last** one, leave its `end` unset so it plays to the end of
   the video, or the remainder is cut off
4. `pnpm validate public/live/your-show.json` to catch typos
5. Push to GitHub → CI builds the site and redeploys Pages automatically

For a brand-new deep dive (separate upload):

1. Upload it to YouTube as Unlisted
2. Add a node with its own `videoId` (no `start`/`end` needed — plays in full)
3. Set `isAside: true` and `returnTo` so it auto-routes back to the main line
4. Wire it as a `target` in the main-line node where you want the off-ramp

No platform dashboard to navigate — adding a show is a JSON file and a push, and CI runs the
build and the redeploy for you.

---

## Analytics

The player fires `history.pushState` events on every node navigation, so standard analytics tools (Plausible, Fathom, Google Analytics) track the path each viewer took. Add your analytics snippet to `player.html` and every node visit shows up as a pageview at `/#node-id`.

For richer data, node transitions can be instrumented with custom events — see the analytics hook comments inside the `<script>` block in `player.html`.

---

## Hosting cost comparison

| Option | Monthly cost | Video hosting | Deep links |
|---|---|---|---|
| Stornaway (Hosting plan) | ~$83 | Included | ✅ Per island |
| **This setup** | **$0** | YouTube (free) | ✅ Per node |
| Cinema8 (branching) | Contact sales | Included | Unclear |

---

## Local development

```bash
pnpm install
pnpm dev          # Vite dev server on 0.0.0.0:8080
pnpm validate     # validate public/config.json (or pass a file)
pnpm lint         # ESLint, strict type-checked, zero warnings
pnpm test         # Vitest + fast-check property tests on src/core
pnpm build        # type-check and build the site into dist/
```

Requires Node 22.18+ and pnpm 11. The site entry point is `index.html` (the landing page); `studio.html` and `editor.html` are the authoring tools. Shows live in `public/live/`.

Then visit `http://localhost:8080/player.html#intro`.

To browse on another device on your LAN or tailnet, use the machine's hostname/IP instead of `localhost`. On Tailscale with MagicDNS, that's `http://<machine>.<tailnet>.ts.net:8080/player.html`.

> **Note:** YouTube's IFrame API requires HTTP/HTTPS, not `file://`. Always go through the dev server.

---

## Extending

This is intentionally minimal. Some natural next steps:

- **Password protection** — Netlify supports basic auth on the whole site, or use a simple query-param token check in `player.js`
- **Progress memory** — `localStorage` can remember which nodes a viewer has seen across sessions
- **Chapter menu** — a sidebar nav built from `config.json` titles
- **Viewer-path analytics** — log node sequences to a free [Supabase](https://supabase.com) table
- **Loop part of any video, no show needed** — `player.html?v=<videoId>&start=1:30&end=1:45&loop=1` loops that part of a YouTube video. Times are seconds or `m:ss`; leave out `end` for the video's own end, and `loop=1` to play it once. `&title=` names it. See [ADR-0042](docs/adr/0042-a-loop-link-carries-its-video-and-range.md).
- **Multiple shows** — drop config files in `public/live/` and the player loads any of them via `player.html?config=live/show2.json`; the landing page (`index.html`) and the editor's **Configs** menu both list that folder

---

## License

Dual-licensed under **MIT OR Apache-2.0** ([LICENSE-MIT](LICENSE-MIT), [LICENSE-APACHE](LICENSE-APACHE)) — use it, fork it, build on it.
