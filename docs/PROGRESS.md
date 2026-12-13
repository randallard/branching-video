# Progress & Status

_Last updated: 2026-12-13_

## Status / next

**Standards:** last compliance review 2026-11-01: compliant on the #40/#41/#44 stack tip apart from currency, 3 gaps (ADR-1019 and its skill text not inherited; no `.env.example`; Renovate #43 proposes TypeScript 7 against ADR-1010), all 3 fixed on `compliance-2026-11-01` ([note](compliance/2026-11-01.md))

**🔴 TOP PRIORITY (Ryan, 2026-12-13): take the template's security-fix practice (ADR-1025) as soon as it lands, ahead of the dev steps below.** The template session (on Ryan's other machine) is drafting ADR-1025.
- The practice:
  - A fix at least a day old is a normal update.
  - A fix less than a day old waits by default. It goes early only when the repo is exposed and it's urgent (on CISA's KEV list, or automatable to full control).
  - Going early means the lowest fixed version, with its provenance and diff checked, and an exact-version exemption. Ryan merges it, and the exemption comes off the next day.
- **Plan here, once the template commit is on `data` and GitHub:**
  1. Copy ADR-1025 into `docs/adr/` (as ADRs 1018–1024 were) and add its row to the ADR index.
  2. In `renovate.json`, make security PRs keep the 1-day wait. Renovate's vulnerability PRs skip `minimumReleaseAge` by default. Use the template's exact setting.
  3. Add the template's warning to `pnpm-workspace.yaml`: `pnpm audit --fix` can add `minimumReleaseAgeExclude` entries by itself. There are none today.
  4. Take the template's new supply-chain text into `.claude/skills/project-conventions/SKILL.md`.
  5. Write a journal entry and update PROGRESS. Then a PR with auto-merge.
- **Checked 2026-12-13:** `pnpm audit` is clean. There are no audit ignores, no `minimumReleaseAgeExclude`, and both age gates are at 1 day. So no lockfile fix is needed here, unlike the-lot and square-one.

**2026-12-13 (1): loop part of a video from its link (cycle-in's story O3b)** ([journal](journal/2026-12-13-1-loop-part-of-a-video-from-its-link.md), [ADR-0042](adr/0042-a-loop-link-carries-its-video-and-range.md)). `player.html?v=<id>&start=<t>&end=<t>&loop=1` loops that part of a YouTube video with no show file. The link becomes a one-step show in memory and goes through the same reducer and loop mode as C1. 181 unit, 90 e2e. Ryan watched it loop on his phone: *"looping works"*. **On branch `loop-from-link` (`ee225d6`), PR open.** **Next:** merge; then cycle-in's O1–O3 QuickStart, which makes these links. #82 (seamless cuts) merged 2026-12-12 as `9e94e7c`, so the "on branch" in the line below is out of date.

**2026-12-06 (1): seamless cuts, one load per video** ([journal](journal/2026-12-06-1-seamless-cuts.md), [ADR-0041](adr/0041-one-load-per-video-and-the-player-ends-each-step.md), supersedes ADR-0040). Ryan picked Q1 option B. Each video now loads once with no `endSeconds`, and the player ends every step itself, polling at 50 ms. Neighbouring steps play on with no seek, and other cuts are seeks, which keep the last frame on screen with no black. Continue takes the buttons down and plays on (`commit`). The way back from a deep dive resumes at the click point and plays on into the default (this answers Q2). A step's end with choices or an end screen pauses the video (`hold`). The backstop is gone (Q3). The studio's arrow-key seeks no longer read YouTube's stale post-seek clock. 170 unit, 86 e2e (3 clean runs). Walked on real YouTube: ends land 10–40 ms late, with no black frame. **On branch `seamless-cuts` (`147f17c`).** **Next:** PR and merge (by hand, or turn on auto-merge for it); then C2 (cycle-in).

**2026-12-04 (5): C1 and the cut fix merged.** C1 is #78 (`faa4890`) and the cut fix is #80 (`eeb058d`). #80 was brought up to date with main after #78, keeping both sides of the PROGRESS and ADR-index conflict; together they give 169 unit and 81 e2e tests. **Open:** Q1–Q3 in [journal 2026-12-04-4](journal/2026-12-04-4-a-step-seeks-only-when-the-held-end-is-its-own.md): the reload flash at a cut, a resumed step's choices waiting with no countdown, and the backstop's overrun. The repo's "Allow auto-merge" setting is now on (Ryan, 2026-12-04; the option ADR-1023 leaves to the repo), so Renovate's routine PRs merge as soon as their required checks pass, and `gh pr merge --auto` queues a merge. **Next:** Ryan answers Q1–Q3; cycle-in's C2 builds on C1; the open Renovate PRs (#53, #67, #74, #77, #79).

**2026-12-04 (4): a step in the same video seeks only when YouTube's held end is its own; otherwise it reloads** ([journal](journal/2026-12-04-4-a-step-seeks-only-when-the-held-end-is-its-own.md), [ADR-0040](adr/0040-a-step-seeks-only-when-the-held-end-is-its-own.md)). Real YouTube keeps the `endSeconds` a video was loaded with across seeks. So `chapter-1` → `chapter-2` played from 0 or stalled, and a step resumed from an aside played on past its own end. Now the player seeks only to restart a step inside its own load (`seekFits`, 4 properties), and reloads for every other step. The e2e fake models the held end, which made 4 existing tests fail until the fix, and there's 1 new test. 164 unit, 78 e2e. Walked end to end on real YouTube: every step starts and stops where it should. **Open, with the options written out in the journal:** Q1, the reload flash at a cut; Q2, a resumed step's choices waiting with no countdown; Q3, the backstop's overrun. **Next:** merge #78 and this PR; Ryan answers Q1–Q3; then C2 (cycle-in).

**2026-12-04 (3): C1 checked on real YouTube, and a bug from before C1 found** ([journal](journal/2026-12-04-3-c1-on-real-youtube-and-a-stale-end.md)). Loop mode passes on Big Buck Bunny `#chapter-1`: it looped twice from 60s back to 30s, with no choice cue and no history entries, and **Turn off** brought back the choices and the move to `#chapter-2`. Separately, a later step in the same video starts from 0 or stalls on a black frame, because `seekTo` keeps the earlier step's `endSeconds`. This happens with or without loop mode, and the e2e fake doesn't model it. **Next:** merge #78; fix that stale end as its own change; then C2.

**2026-12-04 (2): C1 built, loop one step of a show** ([journal](journal/2026-12-04-2-c1-loop-one-step.md), [ADR-0039](adr/0039-loop-mode-is-part-of-the-players-position.md)). `player.html?config=…&loop=1#<nodeId>` replays that step at its end and suppresses its choice cue, until the header's "⟲ Looping · turn off". Loop mode is a field of the `playback.ts` reducer, with 5 new properties (a segment end never changes the step, and spurious ENDEDs are ignored). Without `loop=1` nothing changes: the 77 existing e2e pass as they were. 164 unit, 80 e2e. **Next:** merge the C1 PR; Ryan loops a step on real YouTube; cycle-in's C2 builds on it; then the open items in the 2026-11-21 line.

**2026-12-04 (1): advisories cleared** ([journal](journal/2026-12-04-1-advisories-cross-spawn-minimatch-tar.md)): cross-spawn (critical), minimatch, glob and tar, all in dev tooling. tar moves to 8.x, a third bounded cross-major override. These turned `main` red on `ts supply chain` and OSV. Merged as #75 (`ceb074c`).

**2026-11-22 (2): story C1, loop one step of a show,** is proposed in cycle-in's `docs/stories.md` (the cello epic): `player.html?config=…&loop=1#<nodeId>` replays that step's segment until it's turned off, with a property test that loop mode never changes the current step. Accepted 2026-11-22; cycle-in's C3 comes first, and C1 can run in parallel.

**2026-11-22 (1): ADR-1024 from the template** ([journal](journal/2026-11-22-1-adr-1024-explicit-deny-toml.md)): an explicit `deny.toml` with `unmaintained = "all"`. The ADR is copied. No `deny.toml` here, because there's no Rust and no cargo-deny job. **Next:** as in the line below.

**2026-11-21 (2): ADR-1023 from the template, routine Renovate updates merge themselves** ([journal](journal/2026-11-21-2-adr-1023-renovate-automerge.md)). Minor and patch updates of 1.0+ packages, plus digest, pin and lockfile updates, merge once CI passes. Majors and 0.x minors stay manual. The precondition holds (7 required checks); watch whether the up-to-date queue clears itself. **Next:** confirm the first automerge (the lockfile PR, after its age gate clears); the remaining items are in the line below.

**2026-11-21 — Renovate backlog cleared** ([journal](journal/2026-11-21-1-renovate-backlog-cleared.md)). 9 PRs merged; `main` green. #58's red CI was a withdrawn picomatch advisory. **Next:** merge #53 (lockfile) once the age gate clears; decide the stray `changes-for-playthrough-unverified` branch; user guide + glossary; the cello epic (loop a chosen section) once Ryan confirms the stories; Ryan's real-YouTube aside check and five manual checks; stance review 2026-11-30.

**2026-11-01 (6): ADR-1022 from the template, Node 26 as the floor** ([journal](journal/2026-11-01-6-adr-1022-node-26-floor.md)). `engines` `>=26.0.0`, `@types/node` 26.6.6. Local gates pass. Merged as #51 (`992face`), CI green on `main` with e2e passing.

**2026-11-01 (5) — Renovate stops pinning CI's `node-version`** on `renovate-node-version-range`: #2 (pin 26 → 26.13.0) closed; a rule gives the `github-actions` `node` dependency `rangeStrategy: "replace"`, so patches flow through `setup-node` and only a new major opens a PR. #49 (ADR-1020) is merged (`686122f`), and Renovate closed #36/#38/#39/#42/#45 itself. **Next:** merge; check no node pin reappears; Ryan's real-YouTube aside check and the five manual checks; stance review 2026-11-30. See [journal](journal/2026-11-01-5-renovate-stops-pinning-node-version.md).

**2026-11-01 (4) — ADR-1020 from the template** on `adr-1020-node-26`: template ADR-1020 (Node 26 in CI, floor 24) supersedes ADR-1013 and this repo's [ADR-0037](adr/0037-ci-runs-node-26-lts-ahead-of-the-template.md); no code change. **Next:** merge; then the Renovate closures and Ryan's manual checks as in (3). See [journal](journal/2026-11-01-4-adr-1020-from-the-template.md).

**2026-11-01 (3) — Renovate triage** on `renovate-triage`: #47 merged and #43 (TypeScript 7) closed itself under the new rule. Taken here: checkout v7.0.1 (#39; #38 is the same SHA), setup-node v7.1.0 (#36), vitest 5.0.5 (#45). [ADR-0037](adr/0037-ci-runs-node-26-lts-ahead-of-the-template.md): CI moves to Node 26 LTS ahead of the template (ADR-1013's promotion condition is met: 24 entered maintenance 2026-10-20, 26 is LTS since 10-28); `engines` and `@types/node` stay 24 (Renovate rule), so local Node 24 builds still install; replaces #42. #45's red CI was not vitest: `diff.test.ts`'s round-trip property fails on the all-blank config on vitest 4 too (seed 1023170033). [ADR-0038](adr/0038-a-blank-show-is-not-saved.md): a blank show isn't saved, `isBlankShow` defines it, `create()` refuses one. 159 unit (five clean runs), 77 e2e. **Next:** merge this PR, then check Renovate closes #36, #38, #39, #42 and #45 (and close #2 if it isn't recreated as a Node 26 pin); the template should supersede ADR-1013 with Node 26 (then inherit it and supersede 0037); Ryan's real-YouTube aside check and the five manual checks; stance review 2026-11-30. See [journal](journal/2026-11-01-3-renovate-triage.md).

**2026-11-01 (2) — the three compliance gaps, fixed** on `compliance-2026-11-01`: `.env.example` (`56a88ce`); ADR-1019 and the template's current `project-conventions`/`stance-review` copied in byte-identical (`8097e9b`); `renovate.json` holds `typescript` at 6.0.x per ADR-1010, so Renovate closes #43 itself once this is on `main` (`eb692c0`; typescript-eslint 8.72.1 still declares `typescript <6.1.0`). **Next:** merge this PR and check #43 closes; then Renovate triage (#42 Node 26 is an ADR-1013 question; #45 vitest 5, #36 setup-node v7, #38/#39 checkout; close #2, superseded by Node 24); then Ryan's real-YouTube aside check and the five manual checks; stance review 2026-11-30. See [journal](journal/2026-11-01-2-compliance-gaps-fixed.md).

**2026-11-01 — #40, #41, #44 merged** into `main`, in order (`cc49128`, `ddb659c`, `6da811e`); `main` CI green (run 41316237993). The stack's upper PRs had no CI until retargeted to `main` and closed/reopened (CI triggers on PRs into `main` only, and a base change isn't a trigger). OSV on #41 read 309 packages (ADR-1018). Also the first [compliance review](compliance/2026-11-01.md). **Next:** (1) the three compliance gaps, Ryan's call; (2) triage the open Renovate PRs: #43 TypeScript 7 (close, ADR-1010), #42 Node 26 (an ADR-1013 question), #45 vitest 5, #36 setup-node v7, #38/#39 checkout, #2 (superseded by Node 24; close); (3) Ryan plays an aside show on real YouTube, and the five manual checks (item 3 below); next stance review 2026-11-30. See [journal](journal/2026-11-01-1-stack-merged-and-first-compliance-review.md).

**2026-10-31 (7) — the player reducer** on branch `player-reducer` (stacked on #41): [ADR-0036](adr/0036-the-players-position-is-one-pure-reducer.md); `src/core/playback.ts` with property tests; 156 unit, 77 e2e. **Next:** merge #40 → #41 → this PR; then Ryan plays an aside show on real YouTube (e2e fakes it); stance review's proposals then all done, next look 2026-11-30. See [journal](journal/2026-10-31-7-player-reducer.md).

**2026-10-31 (6) — pnpm 12** on branch `pnpm-12` (stacked on #40): [ADR-0035](adr/0035-move-to-pnpm-12.md) and the move to pnpm 12.17.0; lockfile gains only pnpm's own entries; every gate green locally (OSV v2.7.0 reads 309 packages). **Next:** merge #40 then this PR (#41). See [journal](journal/2026-10-31-6-pnpm-12.md).

**2026-10-31 (5) — the working copy, recorded** on branch `adr-working-copy` (PR #40): [ADR-0034](adr/0034-editor-and-studio-edit-a-working-copy-diffed-into-events.md) records that the Editor and Studio edit a `WorkingShow` diffed into per-field events, the project's deviation from ADR-1017. **Next:** commit and PR it; then pnpm 12 (ADR first; mind ADR-1018); then the player reducer (ADR, then change). See [journal](journal/2026-10-31-5-working-copy-adr.md).

**2026-10-31 (1012/1017/review) — Ryan's three follow-ups** on `adopt-1012-extras`: (1) both ADR-1012 extras adopted: the cast registry (ADR-0032; 39 casts → 25, all justified, `pnpm casts` in CI) and axe on every page (ADR-0033; fixed button/hint/link contrast, unlabelled Editor and Studio fields, an unfocusable node list); (2) an ADR-1017 look, which found the player's position state is the case 1017 targets and the Editor/Studio working copy is an unrecorded exception; (3) the first [stance review](reviews/2026-10-31-stance-review.md). **Next, Ryan's call:** a player reducer (ADR + change); an ADR recording the Editor/Studio working copy; pnpm 12 (trialled, viable). T3 is answered. See [journal](journal/2026-10-31-4-1012-extras-1017-look-stance-review.md).

**2026-10-31 (standards) — inherited ADRs 1000–1018, and conformance** on `inherit-standards-1000-1018`: the template's standards ADRs and current `project-conventions`/`stance-review` skills, byte-identical (`2264d9b`); then CI brought into line (`47e7d92`): timeouts on every job (1005), Node 24 (1013, was T4), the template's gitleaks secret scan (99 commits, no leaks), the Rust jobs deleted (1004; ADR-0004 is the opt-out), `strictDepBuilds` stated (1016). Already conformed: 1010, 1011, lint, the pnpm gates, OSV v2.7.0 (1018). **Open, for Ryan:** ADR-1012's two extras (T3 below); an ADR-1017 look at whether the Editor/Studio pages want screen reducers; a first stance review. Renovate #2 (pin CI Node to 22.23.4) is superseded by the Node 24 move. See [journal](journal/2026-10-31-3-inherited-standards.md).

**2026-10-31 (later) — the unscheduled backlog, built** on branch `backlog-unscheduled`: a favicon (`8b652b4`), a lone default choice advances without choice UI ([ADR-0031](adr/0031-a-lone-default-choice-advances-without-choice-ui.md), `fe60967`), overlapping node times warned in the validator and Studio (`a52e2ff`), and the chapter menu grouped into main chapters and deep dives (`c19df34`). Mermaid chapter maps dropped (Ryan). 145 unit, 72 e2e. **Next:** merge that PR, check Big Buck Bunny's now-seamless `intro`/`chapter-2` cuts and the grouped menu live, then the five manual checks. See [journal](journal/2026-10-31-2-unscheduled-backlog.md).

**2026-10-31 — the PR backlog is cleared.** #20 (advisories, ADR-0030) and #21 (ADR-0029 handoffs by show id) are merged, in that order, plus Renovate #8–#11, #15, #23. #20 needed 11 more advisories cleared first; glob and minimatch are overridden across a major (the one deliberate exception, explained in `pnpm-workspace.yaml`). This PR adds `rolldownOptions` (unblocks #16) and stops Renovate pinning override and engine ranges (#2). **Still open:** #16 (merge once rebased), #2 (re-check that it shrinks to the `node-version` pin), #6/#7 (one-day age gate only). Then the five manual checks (item 3 under **Next**) and the tooling-trial items in the Worklist. See [journal](journal/2026-10-31-backlog-cleared.md).

**2026-10-14 — advisory fix in PR #20 (`8e7d774`).** Open Renovate PRs were red from advisories on `main` itself; overrides added. Also [ADR-0030](adr/0030-one-day-age-gate.md): age gate 14 days → 1 day, so no ignore is needed. See [journal](journal/2026-10-14-2-age-gate-moves-to-one-day.md).

**Status (as of 2026-10-31):** the migration is complete: slices 1–4, the cutover and the
supply-chain audit are all done (Worklist 1–6). The paragraphs below were written during it.

**Status (2026-09):** Mid-migration onto `cr-ci-cd-rust-typescript-template`
([ADR-0003](adr/0003-retrofit-cr-ci-cd-template-onto-existing-repo.md)). **Slices 1 and 2 are on
`main` and live** (2026-09-14): https://randallard.github.io/branching-video/ is now deployed by
CI from the Vite build (ADR-0006 cutover done — `DEPLOY_PAGES=true`, Pages source = GitHub
Actions). First CI run on `main` (`3a51695`, run 34924103244): docs hygiene, TS fast gates, TS
supply chain, SBOM, OSV scan and deploy all green; Rust jobs skipped as designed. The 16-check
headless smoke test passes against the live URL. Drafts are still in `localStorage`.
**2026-09-15:** the deploy instructions in `README.md` and `create.html` were corrected to match
(they still described branch-root Pages), committed as `f0d76df` and pushed to GitHub. CI run
35040523912 green and Pages redeployed; the live `create.html` was re-fetched and confirmed to
serve the new step. The live site is now consistent with how it is actually built.

**Slice 1 of 4 is committed** on `adopt-template` as `981add8` (not pushed): conventions,
CI, licence, ADRs 0003–0019 (0008, 0009, 0011 accepted by Ryan; ADR-0002 superseded).

**Slice 2 of 4 is committed but not yet browser-verified** (Ryan chose to push and test later) — the Vite +
strict-TypeScript build with every page ported behaviour-for-behaviour, still on `localStorage`.
What's verified (2026-09-14): `pnpm lint` (zero warnings), `pnpm test` (25 tests incl. fast-check
properties), `pnpm build`, `pnpm audit` (clean), `pnpm audit signatures` (285 verified), the
licence allowlist, OSV-Scanner container on a clean export (no issues), `pnpm validate`, and a
16-check headless-Chromium smoke test of the built site and the dev server (home page shows +
legacy drafts, Studio resume and ukulele import, Editor load/validation/Configs menu, Player
title/menu/missing-config, Import All merge modal + keep-both) — all passing.
**Partial browser pass done 2026-09-15:** the ukulele show plays through all eleven no-choice
nodes as ADR-0022 intended. It surfaced that the show stops 6:24 short of the master video (last
node ends 806.5, video is 1190) — Ryan kept the wrap behaviour and had the authoring rule
documented instead; ADR-0022 stands unamended and no code changed. See
[journal 2026-09-15-2](journal/2026-09-15-2-browser-pass-last-node-wrap.md).
**Still not verified — needs Ryan in a real browser:** YouTube playback quirks, segment
transitions, choice countdown, asides/back-to-branch, Studio marking against a playing video, the
Editor's mobile drawer and Chromium Save As. See [journal 2026-09-14-2](journal/2026-09-14-2-slice-2-typescript-port.md).

**Also in slice 2, by Ryan's decisions (2026-09-14):** ADR-0020 (relative base) and ADR-0021
(generated manifest) accepted; **ADR-0022** — a node with no choices (and no aside `returnTo` or
`endScreen`) now plays on into the next node in order, so the ukulele and Cardistry shows play
straight through; README carries an "early development — breaking changes at any time" warning
(no one has been handed this yet; switch to non-breaking development if someone asks to use it).

**2026-09-17 — supply-chain audit.** All eight supply-chain ADRs (0012–0018) verified implemented
and green against live config and a real CI run; `pnpm audit` clean, 285/285 signatures verified,
licence allowlist exit 0, all 22 action `uses:` SHA-pinned. Three fixes committed (`40272dd`): the SBOM now
names its subject (`branching-video@0.1.0`, was `{"type":"file","name":"."}`), a floor of 50
components fails the job if a cataloger stops matching, and **`osv-scan` now gates the deploy** — a
red scan used to publish to Pages anyway. The SBOM's empty `licenses` fields turn out to be correct
and are now commented as such: cataloging `node_modules` instead doubles the component count to 548
and picks up stale store trees. The real gap is that nothing in 0012–0018 covers the one script that
reaches a viewer — [ADR-0026](adr/0026-content-security-policy-on-the-player-pages.md) proposes a CSP
(accepted and shipped 2026-09-18, see below). See [journal 2026-09-17](journal/2026-09-17-supply-chain-audit.md).

**2026-09-18 — branch protection set; Renovate still unconfirmed.** `main` now requires a pull
request before merging (0 required approvals — Ryan is the only reviewer, so requiring one would
deadlock every PR) plus the checks that actually run on a PR: `detect languages`, `docs hygiene`,
`ts fast gates`, `ts supply chain`, `SBOM`, `OSV scan / osv-scan` (`deploy to Pages` excluded — it
never runs on a PR). `enforce_admins: false`, so Ryan can still push directly to `main` if needed;
this binds Renovate and any future collaborator, not him. **This changes the workflow**: every
prior commit on this repo was a direct push to `main`, and that path is now closed unless he uses
the admin bypass. Force-push and branch deletion are blocked outright. Renovate's installation
was still unconfirmed via API at the time (the endpoints that would say so directly aren't
reachable with this token), but four days post-adoption there was no Dependency Dashboard issue
(which `config:recommended` turns on unconditionally), no PRs, no bot activity in repo events, and
no webhooks — leaning not installed. Ryan checked <https://github.com/settings/installations> the
same day and confirmed it was missing, then **installed it the same day** — the onboarding flow
defaulted to a paid tier, which he caught and switched to free before confirming. No Dependency
Dashboard issue or PR yet as of this update; that's expected on a first run and is worth checking
again in a day or two. See
[journal 2026-09-18](journal/2026-09-18-branch-protection-and-renovate-check.md). **Update the same
day: Renovate is confirmed working** — it opened PR #3 (`actions/checkout` digest bump), which Ryan
merged manually (automerge is off by Renovate's own default config). That closes the "check in a
day or two" item above.

**2026-09-18 (2) — ADR-0026 accepted and shipped.** Ryan accepted the CSP proposal and asked for it
done directly rather than deciding-then-handing-off. Exactly the small change estimated: one
`<meta http-equiv="Content-Security-Policy">` tag, identical content, on all five Vite entry pages.
`pnpm build` clean; verified with a throwaway headless-Chromium pass (not committed — see the
smoke-test note in [journal 2026-09-14 (2)](journal/2026-09-14-2-slice-2-typescript-port.md))
against a `vite preview` on a spare port, including `player.html` actually loading a real show and
exercising the YouTube IFrame API against `www.youtube.com` — zero CSP violations. ADR-0026 is now
Accepted. See [journal 2026-09-18 (2)](journal/2026-09-18-2-csp-accepted-and-shipped.md).

**2026-09-18 (3) — slice 3b.3: the page wiring, done.** The home page, Studio and the Editor are
all wired onto the event-log `DraftStore` — this is **the feature the whole migration was for**
(see "Why this started" below, now resolved). Foundational pieces first: `DraftStore.importLegacyBackup`
(old `bvp-backup` files → snapshot events, ADR-0011), a unified `serialize()` replacing
`serializeStudio`/`serializeEditor` (always writes `choiceDisplaySeconds`, always normalizes
`endScreen` links), a shared `DraftSession` (showId/nodeKeys bookkeeping + a serialized persist
queue, since parts 1–2 already found a real same-millisecond ordering bug from unserialized
concurrent saves), and a shared `notifyCollisions` (ADR-0024, one `confirm()` per collision).
`core/legacy-backup.ts`'s ADR-0002 merge machinery (`classifyImport`/`Conflict`/`Resolution`/
`importedSlug`/`buildLegacyBackup`) retired outright — a `grep` before deleting found
**`buildLegacyBackup` had zero callers anywhere**, not just the merge-modal path, correcting an
assumption from planning.

Home page: Import All now takes a `FileList` and classifies each file independently — event
bundle, legacy backup, or single-show config (ADR-0011's per-file update-or-add question) — with
one combined summary; Export All now produces an event bundle instead of a `bvp-backup`. The old
mine/theirs/both merge modal is gone entirely. Studio: `adoptConfig` (import + `#transfer` receive)
goes through the same update-or-add path instead of autosaving over a same-titled draft by
title-slug — **the exact bug this migration exists to fix**. Editor: chosen "draft-first, like
Studio" — every edit autosaves into the store via the same `DraftSession`, so an Editor-built show
appears on the home page and is playable with no explicit save, matching what Ryan asked for; a new
"My Drafts ▾" menu opens one by showId; Save/Save As is relabeled Export/Export As — still the same
File System Access/download mechanism, now an explicit file-publishing action rather than the
primary save path. The Editor's known `dirty`-on-load bug (PROGRESS's earlier "found in slice 2"
list) is resolved **by elimination, not patched**: draft-first autosave makes an "unsaved changes"
warning meaningless, so `dirty`/`beforeunload`/`confirmDiscard` were deleted rather than fixed.
Auditing every field handler while wiring persistence in found several (choice label, node
start/end, `choiceDisplaySeconds`, end-screen fields, others) that never triggered *any* save path
before — harmless under the old file-based model (Save always wrote the current in-memory state
regardless), a real gap under draft-first autosave. Fixed all of them.

`pnpm test` 113/113, `pnpm lint` and `pnpm build` clean throughout. Verified with a throwaway CDP
smoke-test script (Node, no added dependency — matches this project's established practice) against
a `vite preview`: all five pages load with zero console errors; a Studio-created show appears on
the home page with no explicit save; declining Studio's update-or-add prompt on a same-titled
import keeps **both** drafts instead of silently overwriting one; visiting the Editor creates no
phantom draft, but a real edit does, and that edit is immediately browsable from the home page;
Export All → Import All of the same bundle is idempotent. See
[journal 2026-09-18 (3)](journal/2026-09-18-3-slice-3b3-page-wiring.md).

**2026-09-19 — ADR-0023 (per-field value history) built — committed `060f897`, in PR, awaiting Ryan's local
check.** This is the last piece of slice 4, so **the migration's planned feature work is complete**
once it's committed. A field that has held other values shows a **⟲ n** badge by its label; it opens
an inline list (value, when, *edited*/*imported*/*set when the node was added*) with a **Use**
button that re-applies the value as an ordinary edit. It covers every Editor field (show settings
and node fields, including choices and end screen) and the fields Studio edits. It's derived from the
reducer's own fold (`reduce(events, recorder)` → `core/history.ts`), so it can't disagree with it.
Building it exposed that **the Editor was writing one event per keystroke**, which violates ADR-0007's
coalescing requirement and would have made every history a list of typed prefixes. It now uses
`DraftSession.persistSoon` (1 s edit-burst debounce, flushed on hide/pagehide and before any
draft switch). A latent race where a queued save could land on a *different* draft after switching
is fixed too. `pnpm test` 113 → 125; lint/tsc/build clean; CDP smoke test 19/20 (the one failure is
the known favicon 404). See [journal 2026-09-19](journal/2026-09-19-adr-0023-per-field-history.md).

**2026-09-19 (2) — ADR-0027: a committed Playwright browser suite, same commit (`060f897`).**
Ryan chose Playwright over writing a manual test doc. `e2e/` now holds 60 Chromium tests against the
built site (`pnpm e2e`). It's hermetic: `www.youtube.com/iframe_api` is answered by a fake
IFrame API with a test-driven clock, and every other off-origin request is blocked. So segment
routing, choices, the countdown, asides and end screens are tested deterministically. Every test
fails on a console error or CSP violation (ADR-0026's standing check, finally somewhere to live).
Two-device merges run as two browser contexts. That covers **almost all of the "not verified in a
browser" list** that had built up since slice 2, including the real ukulele file and the ADR-0023
two-device case. New `e2e` CI job; **the deploy now waits on it**. Ran 3× back to back locally,
180/180, no flakes. **It found three real bugs, all fixed:** the home page's import summary said
"updated" when you'd chosen to add a separate draft; Import/Export All could fire before the draft
store had opened; and the Editor's New… from a video URL never picked up the video's title (a
stale-object guard from the slice-2 port). What stays manual is five items in
[`e2e/README.md`](../e2e/README.md#what-stays-manual). See
[journal 2026-09-19 (2)](journal/2026-09-19-2-playwright-suite.md).

**2026-09-19 (3) — merged, required, and a first flake fixed.** PR #13 merged; `e2e (playwright)`
is now a required status check on `main` (seven checks, `strict` unchanged). Renovate #12
(setup-node) and #14 (eslint) merged too. Renovate #15 (fast-check) went red on
`e2e (playwright)`, but not because of fast-check: one test navigated away while the save it was
checking was still being written to IndexedDB, and on the slower CI disk the write was abandoned.
Three tests had that shape. They now confirm the save in the page (`reopenUntil` in
`e2e/support/app.ts`) before reloading. The same investigation found a real gap: the Editor's 1 s edit burst
meant leaving the page right after typing could drop the last edit. The Editor now also flushes
on `focusout`, with a fake-clock e2e test proving it (it fails with the listener removed). See
[journal 2026-09-19 (3)](journal/2026-09-19-3-first-e2e-flake.md), `a1d7de4`.

**2026-09-19 (4) — ADR-0028: an unload backstop.** Closing the tab right after typing could
still lose the last Editor burst (IndexedDB is async; a closing page doesn't wait). Now, whenever
a page is hidden or unloads, `DraftSession` also writes every edit not yet in IndexedDB to
`localStorage` synchronously (`bvp:unsaved:<session>`), and the next page to open the store
replays them through the ordinary diff **at the time each edit was made**, so a stale parked copy
can never outrank a later edit. Show ids and new node keys are now assigned when the edit is made,
so a replay of a write that did land adds nothing. Both Editor and Studio are covered. Also fixed
on the way: one failed save used to wedge the session's save queue for good. Unit-tested (135)
plus a browser test that makes the closing tab's writes fail; both the key unit test and the
browser test fail with the mechanism removed. See
[journal 2026-09-19 (4)](journal/2026-09-19-4-unload-backstop.md).

**2026-09-26 — backstop checked in Chrome; PR #18 open, all checks green.** With IndexedDB writes
forced to fail, an edit typed just before the tab closed came back with ⟲ 1 and no leftover
`bvp:unsaved:*` key. Adding a node and closing at once left exactly one copy. Ryan's report of
"two same-titled drafts, no badge" was not the backstop. It was the Studio↔Editor `#transfer`
import (ADR-0011's update-or-add prompt), which can also **revert newer edits with a stale
copy**. That happens on `main` too; it's item 1 below. See
[journal 2026-09-26](journal/2026-09-26-backstop-browser-check-and-transfer-revert.md).

**Next:**
0. ~~**Merge PR #18**~~ merged 2026-09-26. (Manual steps 4 and 5 were never recorded as run.)
1. ~~**The `#transfer` handoff can revert edits.**~~ **Merged 2026-10-31 as PR #21**, after
   Ryan's local check. "Open in Studio"/"Open in Editor" import the
   whole config as a snapshot. A stale sending tab plus "OK, update" overwrites newer fields, and
   "Cancel" makes a same-titled duplicate. **Decided in
   [ADR-0029](adr/0029-same-device-handoffs-carry-the-show-id-not-the-config.md) (accepted
   2026-09-26, branch `transfer-handoff-by-show-id`):** every handoff, the home page's Studio link
   included, opens `#show=<id>`, with the sender parking its unsaved edits through the ADR-0028
   backstop first; `bvp:resume` goes. **Built, not yet committed** (waiting on Ryan's local
   check): 138 unit, 69 e2e, checked in Chrome with a stale Studio tab. Also fixed a
   take-after-read race in `openDraftStore()`. See
   [journal 2026-09-26 (2)](journal/2026-09-26-2-handoffs-by-show-id.md). Then commit, and open
   a PR stacked on #18 (or rebase onto `main` once #18 merges).
2. ~~**Re-run #15**~~ merged 2026-10-31. Was: re-run #15 once this fix is on `main`. `main` requires branches to be up to date, so
   Renovate will rebase #15 itself (or tick its rebase box), and CI re-runs then.
3. **The five manual checks** in [`e2e/README.md`](../e2e/README.md#what-stays-manual): real
   YouTube playback feel, Studio against a real video, a real phone, the native Save As dialog,
   and reading `create.html` as a newcomer. That list replaces the long "click through the
   unverified list" item that used to be here; everything else on it is now a test.
4. ~~Slice 3b part 3~~ done 2026-09-18. ~~ADR-0026 (CSP)~~ done 2026-09-18. ~~Branch
   protection, Renovate~~ done 2026-09-18 (a direct `git push` to `main` is rejected without
   the admin bypass).
5. ~~Slice 4~~: ADR-0024 UI delivered in 3b.3, ADR-0023 merged 2026-09-19 (PR #13).
   The Editor's 1 s edit burst left a window where leaving the page right after typing relied on
   a best-effort `pagehide` flush. It now also flushes on `focusout`, which runs before a link
   click navigates (2026-09-19 (3)), and parks unsaved edits in `localStorage` on hide/unload for
   the next page to replay ([ADR-0028](adr/0028-unload-backstop-in-localstorage-replayed-at-edit-time.md)).
6. After that: **nothing planned is left in the migration.** The "not yet scheduled" lists under
   Worklist are what remains to pick from.

**Why this started:** Ryan wanted to load previously exported single-show configs (e.g.
`most-useful-music-theory-for-ukulele 3.json`). Before slice 3b.3: home-page **Import All** rejected
them outright, and Studio's **Import config JSON…** accepted them but autosaved by title slug,
silently overwriting a same-titled draft. **Fixed 2026-09-18** (see slice 3b.3 above): Import All
now accepts single-show configs directly, asking once per file if the title matches an existing
show; Studio's import goes through the same path instead of overwriting silently.

## Architecture

Target state, decided 2026-09-14. Links rather than restatement:

- Rigor tier: provable-lite, strict TS, pure core + fast-check — [ADR-0004](adr/0004-provable-lite-strict-typescript-and-property-tests.md)
- Build: Vite multi-page, page URLs unchanged, runtime-fetched JSON in `public/` — [ADR-0005](adr/0005-vite-multi-page-build-replaces-no-build-html.md), superseded by [0020](adr/0020-vite-multi-page-build-with-relative-base.md) (relative base); manifest generated — [0021](adr/0021-generate-show-manifest-at-build.md)
- Routing: no-choice nodes continue to the next node — [ADR-0022](adr/0022-no-choice-nodes-continue-to-next-node.md)
- Hosting: Pages from the CI artifact (`DEPLOY_PAGES`) — [ADR-0006](adr/0006-pages-deploy-from-ci-build-artifact.md)
- Storage: IndexedDB append-only event log, event-bundle backups — [ADR-0007](adr/0007-indexeddb-append-only-event-log-storage.md); event model [0008](adr/0008-edit-level-events-per-field-last-writer-wins.md), identity [0009](adr/0009-show-identity-by-generated-id-not-slug.md), legacy import [0011](adr/0011-legacy-drafts-and-backups-import-as-snapshot-events.md)
- Show file format unchanged (player, `live/`, and cycle-in depend on it) — [ADR-0010](adr/0010-config-json-stays-the-publish-and-interchange-format.md)
- Unload backstop: unsaved edits parked in `localStorage`, replayed at edit time — [ADR-0028](adr/0028-unload-backstop-in-localstorage-replayed-at-edit-time.md)
- Browser tests: committed Playwright suite against the built site, hermetic — [ADR-0027](adr/0027-playwright-browser-tests-against-the-built-site.md)
- Supply chain — ADRs [0012](adr/0012-block-install-time-scripts.md)–[0018](adr/0018-pin-actions-to-commit-shas.md); licence [0019](adr/0019-dual-mit-apache-license.md)

Reference implementation for the event log, IndexedDB store and bundle format:
[cycle-in](https://github.com/randallard/cycle-in) (`src/core/events.ts`, `reduce.ts`,
`bundle.ts`, `src/shell/storage.ts`).

## Provability

Property tests (`fast-check`) on `src/core/`, run by `pnpm test`:

- `slugify` always yields `[a-z0-9]+(-[a-z0-9]+)*` and is idempotent; `uniqueId` never returns a
  taken id.
- `extractVideoId` recovers any 11-character id from every supported URL shape.
- `normalizeConfig` and `validate` never throw on arbitrary JSON; any well-formed linear chain of
  1–30 nodes validates with zero errors and warnings; every dangling choice target is reported.
- `serialize` is stable (`serialize ∘ normalize ∘ serialize = serialize`), emits no `_` or
  undefined keys, round-trips the real ukulele export exactly, always writes
  `choiceDisplaySeconds`, and normalizes every `endScreen` link to exactly one of `url`/`target`
  (unified from the two diverging pre-3b.3 serializers — see [journal
  2026-09-18 (3)](journal/2026-09-18-3-slice-3b3-page-wiring.md)).
- Manifest build/parse round-trips.
- Segment-end routing: `continue` only ever targets the immediately following node and never
  fires from the last node; choices show exactly when a node has them; the validator's
  continue rule agrees with the player's.

Added in slice 3a (`order.test.ts`, `canonical.test.ts`, `reduce.test.ts`, `bundle.test.ts`,
`migrate.test.ts`, `shell/event-store.test.ts`):

- **`reduce` is a function of the event set** — `reduce(events) === reduce(reversed)`, unchanged by
  duplicates and by re-importing a subset. This is what makes a two-device merge a plain union.
- Two devices editing *different* fields both survive; the same field resolves to the later write;
  an exact timestamp tie breaks by event id, deterministically.
- Migration is idempotent: the snapshot id is a content hash excluding the clock, so the same
  content imported twice is a no-op, and an old `bvp-backup` lands on the same shows as the drafts
  it came from.
- Bundles round-trip and serialize deterministically; union is commutative across two devices.
- Order keys stay strictly ordered and distinct under 500 repeated insertions at the same spot.
- A config round-trips exactly through a snapshot; snapshot node keys are deterministic.
- Removal beats a later field set; a re-add lifts the removal and edits apply again; a snapshot
  clears the removal record; one show's removals don't touch another's.

Added in slice 3b parts 1–2 (`diff.test.ts`, `shell/draft-store.test.ts`, more in
`reduce.test.ts`):

- Any config round-trips through a diff, and so does an edit applied on top of an existing show;
  an unchanged save emits nothing, which is what makes it safe on every autosave.
- A rename emits one field-set and keeps the node key; a reorder emits exactly one event.
- Two devices editing different fields of the same node keep both — end to end, through export and
  import, not just at the reducer.
- Re-importing the same bundle or the same config file adds nothing.
- An ADR-0024 collision is reported with the node as it stood, and both answers settle it.

Added for ADR-0023 (`history.test.ts`, more in `shell/draft-session.test.ts`):

- Every field's history ends on the value `reduce` holds, over arbitrary event sets. The history
  observes the reducer's own fold, and this checks that it agrees.
- Histories are a function of the event set: unchanged by reordering or duplicating events.
- Prior values never include the current value, an empty value, or the same value twice.
- The losing side of a two-device edit is recoverable; recovering it via `diffShow` emits exactly
  one `show-field-set`, and the displaced value joins the history; an edit discarded by a node
  removal (ADR-0024) never appears.
- A burst of `persistSoon` calls writes one event; a pending edit lands on the show it was made on
  even if another draft is opened first.

Not yet: nothing outstanding in the core.

**Browser tier (ADR-0027, 2026-09-19):** the page-level wiring, which used to rest on throwaway
CDP scripts, is covered by the committed Playwright suite in `e2e/` (60 tests; table of what each
file covers in [`e2e/README.md`](../e2e/README.md)). Unlike the tiers above these are examples,
not properties, and they run against a fake YouTube player, so they prove the routing logic
against a model of the API, not YouTube itself.

## Worklist

1. **Slice 1 — conventions, CI, ADRs.** Done, committed on the branch.
2. **Slice 2 — build + typed pages.** Committed and live; browser pass still owed. Layout: `src/core` (config model, text helpers, validate,
   serializers, manifest, legacy backup), `src/shell` (youtube, drafts, files, shows), `src/ui/dom.ts`,
   `src/pages/*.ts`; `tools/validate-config.ts` runs under Node type stripping.
3. **Slice 3 — event-log core.** Split in two.
   - **3a — the pure core and the store. Done, committed (`4b7f39c`), pushed.** `core/order.ts`
     (fractional order keys), `core/canonical.ts` (canonical JSON + content hash),
     `core/events.ts` (envelope + ADR-0008 kinds), `core/reduce.ts` (fold the event set),
     `core/bundle.ts` (event bundle), `core/migrate.ts` (legacy drafts/backups/config files as
     snapshots), `shell/event-store.ts` (IndexedDB, idempotent by event id, in-memory fallback).
     Additive: nothing imports it, built page hashes unchanged, app behaviour identical.
     Tests 30 → 71. See [journal 2026-09-15-3](journal/2026-09-15-3-slice-3a-event-log-core.md).
   - **3b — the wiring. Split in three; all three parts done.**
     `editor.ts` is 984 lines, Studio 654, the home page 294, so rewiring all of it in one commit
     would not have been reviewable.
     - **3b.1 — collision detection + diff emitter. Done.** `reduce` returns the ADR-0024
       collisions it noticed; `core/diff.ts` emits one event per changed field, against a
       `WorkingShow` (config + aligned key list) so a rename stays a rename. Order assignment
       keeps the longest ascending run and rewrites only the rest.
     - **3b.2 — the draft store. Done.** `shell/draft-store.ts`: list/open/save/create/remove,
       export/import, collisions, and the first-load migration. The seam the pages move onto.
       Found and fixed two ordering bugs — see the journal.
     - **3b.3 — the page wiring. Done 2026-09-18.** Home page (event-bundle Export/Import All +
       ADR-0011 update-or-add for single-show config files — the feature this migration was for);
       Studio (resume list, autosave, "Import config JSON…" through the same path); Editor
       (draft-first autosave through the store, a new My Drafts menu, Export/Export As replacing
       Save/Save As); the ADR-0024 notice with its two answers; the Studio and Editor serializers
       unified into one `serialize()`. `setResume` moved from slug to `showId` (ADR-0009);
       `classifyImport`/`Conflict`/`Resolution`/`importedSlug`/`buildLegacyBackup` retired
       entirely — all five, not just the merge-modal path (a planning assumption corrected during
       implementation: `buildLegacyBackup` turned out to have zero remaining callers anywhere). See
       [journal 2026-09-18 (3)](journal/2026-09-18-3-slice-3b3-page-wiring.md).
   - **Both decisions 3a had to make are now ADRs (2026-09-15), so 3b starts with them settled.**
     - [ADR-0025](adr/0025-snapshot-node-keys-derived-from-node-id.md) — snapshot node keys come
       from the node's `id`, falling back to a content hash (not position) for duplicate or blank
       ids. Already implemented and property-tested. 3b's diff emitter must produce keys that
       agree with this.
     - [ADR-0024](adr/0024-node-removal-collisions-ask-rather-than-resolve.md) — delete-versus-edit
       collisions are reported rather than silently resolved. **This adds work to 3b:** `reduce`
       must return the collisions it noticed alongside the shows, and import must be wired as
       something the UI observes rather than a silent background fold.
4. **Slice 4 — the feature.** ~~Single-show config import through Import All (multi-file) and
   Studio, per ADR-0011.~~ Delivered ahead of schedule as part of 3b.3 (2026-09-18) rather than a
   separate slice — see Status/Worklist item 3 above. Retest with the real ukulele file is still
   owed (Ryan; the CDP smoke test used synthetic fixtures, not it). ~~Delete-versus-edit
   notification (ADR-0024) — the UI half.~~ Also delivered in 3b.3: `ui/collisions.ts`'s
   `notifyCollisions`, wired into all three pages.
   - ~~**Per-field value history** ([ADR-0023](adr/0023-per-field-value-history.md))~~ — built
     2026-09-19 (`060f897`, in PR): `core/history.ts`, `ui/history.ts`,
     `DraftStore.priorValues`, wired into every Editor field and Studio's sidebar. See
     [journal 2026-09-19](journal/2026-09-19-adr-0023-per-field-history.md).
5. **Cutover** — done 2026-09-14 (see Status); its documentation debt cleared and shipped
   2026-09-15 (`f0d76df`).
   `README.md`'s "Deploy" section and `create.html` step 2 now say Pages source = GitHub Actions
   plus a `DEPLOY_PAGES=true` repository variable, and the "no build step" copy in both files was
   reworded — see [journal 2026-09-15](journal/2026-09-15-deploy-instructions-catch-up.md).

6. **Supply-chain audit** — done 2026-09-17. ADRs 0012–0018 all implemented; SBOM subject naming,
   the non-empty assertion and the `osv-scan` deploy gate fixed in `ci.yml` (`40272dd`). All four
   items it left open are now closed (2026-09-18): ADR-0026 (CSP) accepted and shipped; branch
   protection set on `main`; Renovate confirmed installed and working (PR #3 merged). See Status
   above.
   ADR-0012's body names a pnpm field that doesn't exist (`allowBuilds`; the real one is
   `onlyBuiltDependencies`) — the ADR is immutable, so the correction lives in the journal.

Found in slice 2, not yet scheduled:
- **No validator warning for a show that stops short of its video.** Raised 2026-09-15 and not
  chosen; it would need the source video's duration, which the validator has no way to get
  without a network call. The README and `create.html` carry the rule instead.
- ~~Editor marks a freshly loaded file as unsaved~~ — resolved 2026-09-18 by elimination, not a
  patch: slice 3b.3's draft-first autosave means an edit is persisted moments after it's made
  (matching Studio, which never had this guard), so `dirty`/`beforeunload`/`confirmDiscard` were
  deleted rather than fixed.
- ~~No favicon (404 on every page).~~ Done 2026-10-31 (`8b652b4`); the e2e exception is gone.

Carried over, not yet scheduled (from `notes.txt`):
- ~~Single-choice default nodes should auto-advance with no choice UI or 8s countdown.~~ Done
  2026-10-31 as [ADR-0031](adr/0031-a-lone-default-choice-advances-without-choice-ui.md)
  (`fe60967`). (The ukulele show it was first raised for was already covered by ADR-0022.)
- ~~Chapter menu split into "Main chapters" / "Deep dives".~~ Done 2026-10-31 (`c19df34`).
- ~~Mermaid chapter maps (maybe).~~ Dropped 2026-10-31 (Ryan): a large dependency that would
  have to be bundled under the CSP, for a feature with no spec.
- ~~Studio doesn't catch overlapping node times.~~ Done 2026-10-31 (`a52e2ff`): validator
  warning plus a ⚠ on the start time in Studio.

Tooling trial, not yet scheduled (from `work/typescript-review`, proposal T2, 2026-10-20):
- **Trial oxlint + tsgolint v7 as the type-aware lint gate.** typescript-eslint caps
  `typescript <6.1` until it ships against TS 7.1's new API (7.1 beta 2026-10-20, final ~Dec),
  so this repo stays on TS 6.0.3 for now (the template is getting an ADR for that pin, T1).
  tsgolint is built on the TS 7 compiler and covers 59 of typescript-eslint's 61 type-aware
  rules. The trial: run `oxlint --type-aware` (with `oxlint-tsgolint@7`) beside the current
  `pnpm lint`; check that the two missing rules aren't ones we rely on (our gate needs
  `strictTypeChecked` plus `no-non-null-assertion`, `switch-exhaustiveness-check` and
  `no-floating-promises` as errors); compare the findings. Change nothing in CI yet. Record the
  result here and in `work/typescript-review`. A pass is one of T1's two exit triggers.
- ~~**Discuss: adopt Engineering-Strategy's opt-in TS extras here?** (T3, 2026-10-20).~~ **Answered 2026-10-31: yes to both** (ADR-0032, ADR-0033). This repo
  already meets the template's lifted bar. The open question is the two opt-ins every new project
  will now be offered: an **`any` registry** (each `any`/`as` justified inline and listed in
  `docs/any-registry.md`) and **jsx-a11y**-style accessibility lint (a vanilla-DOM app, so it
  would be axe/Playwright checks rather than a JSX plugin). Record the answer as an ADR either
  way. **Now an inherited obligation** (ADR-1012, copied in 2026-10-31). For reference, cycle-in
  answered yes to both on 2026-10-31 (its ADR-0018 cast registry with a CI check; ADR-0019 axe in
  light and dark, which found a contrast failure in both themes). This repo already has the
  Playwright suite axe would run in.
- ~~**Node 22 → 24** (T4, accepted).~~ Done 2026-10-31 (`47e7d92`): `node-version: 24` in CI, `engines`
  floor `>=24.0.0` (ADR-1013).

## Open questions

_None outstanding._ The three that slice 3a raised were all settled 2026-09-15; see below.

## Answered 2026-09-15, now ADRs

- Same-field edits lose a value silently → **build a per-field "what else has this been" history**,
  [ADR-0023](adr/0023-per-field-value-history.md). Derived from the events, no new event kind;
  recovering an old value is an ordinary edit. Can't start before 3b.
- A node deleted on one device and edited on another → **tell the person at the time and let them
  decide**, [ADR-0024](adr/0024-node-removal-collisions-ask-rather-than-resolve.md). The reducer
  still resolves deterministically so nothing blocks; the collision is reported and the answer is
  appended as an ordinary event.
- Where snapshot node keys come from → **the node's own `id`, with a content-hash fallback for
  duplicate or blank ids**, [ADR-0025](adr/0025-snapshot-node-keys-derived-from-node-id.md).
  Implemented in `snapshotNodeKeys`: the positional fallback is gone, because reordering a config
  used to repoint keys at the wrong nodes silently.

## Closed, kept for the record

- The `-imported` copy accumulation and `JSON.stringify` conflict detection were
  [ADR-0002](adr/0002-import-conflict-resolution-per-draft-choice.md)'s problems. ADR-0002 is
  superseded by [0008](adr/0008-edit-level-events-per-field-last-writer-wins.md), so neither
  applies any more — kept here so a reader who remembers them knows where they went, not as
  anything outstanding.

---

_History accretes below, oldest first. See [`journal/`](journal/README.md) for the narrative
and [`reviews/`](reviews/README.md) for stance reviews._

- **2026-07-08** — Investigated storage (all `localStorage`, no bulk export existed); added
  Export All / Import All to `index.html` ([e97075d](https://github.com/randallard/branching-video/commit/e97075d));
  recorded as [ADR-0001](adr/0001-bulk-backup-single-json-bundle-merge-by-slug.md); stood up
  `docs/adr/` + `docs/journal/`.
- **2026-07-08 (2)** — Replaced the blind overwrite-by-slug import with per-conflict resolution
  (keep mine / keep backup / keep both); [ADR-0002](adr/0002-import-conflict-resolution-per-draft-choice.md).
  Committed as [3bb7fd8](https://github.com/randallard/branching-video/commit/3bb7fd8) (this
  file said "not yet committed" until 2026-09-14). The two-profile browser test of a divergent
  same-slug merge is not recorded as done.
- **2026-07-10** — "fix studio load" ([a058284](https://github.com/randallard/branching-video/commit/a058284)):
  Editor gained "Open in Studio" (transfer via `bvp:transfer`), Studio consumes it. Not
  journaled at the time.
- **2026-09-14** — Audited against the template; Ryan chose full migration, IndexedDB event log,
  Actions deploy, branch-in-slices. Slice 1 written. See
  [journal 2026-09-14-1](journal/2026-09-14-1-adopt-the-template.md).
- **2026-09-14 (2)** — Slice 1 committed (`981add8`). Slice 2 written: Vite + strict TS port of all
  pages, core property tests, supply-chain config and gates verified locally, headless smoke test.
  The pnpm trust gate refused `@types/node@22` (a provenance downgrade in `undici-types@6.21.0`),
  and `vitest@4.1.8` carried a moderate advisory (moved to 4.1.11). See
  [journal 2026-09-14-2](journal/2026-09-14-2-slice-2-typescript-port.md).
- **2026-09-14 (3)** — Ryan accepted ADR-0020/0021, decided no-choice nodes continue (ADR-0022,
  implemented in `src/core/routing.ts`), asked for the breaking-changes README warning, and chose
  to commit and push slice 2 before the browser pass.
- **2026-09-14 (4)** — Cutover: `main` fast-forwarded to `adopt-template` (`3a51695`), Ryan set
  `DEPLOY_PAGES` and the Pages source (the settings change was blocked for the agent as a
  production deploy), pushed to GitHub with `gr push --remote origin`, CI + deploy green, live
  smoke test 16/16.
- **2026-09-15** — Deploy-instruction catch-up: `README.md` §3 and `create.html` step 2 rewritten
  for the Actions build, three falsified "no build step" claims reworded, committed and pushed
  (`f0d76df`), CI green, corrected copy confirmed live. See
  [journal 2026-09-15](journal/2026-09-15-deploy-instructions-catch-up.md).
- **2026-09-15 (2)** — Partial browser pass: ADR-0022 play-through confirmed on the ukulele show.
  The last node wraps at 806.5s of an 1190s video; Ryan chose to keep the behaviour and document
  the authoring rule (finish with a node that reaches the end of the video, or give it an
  `endScreen`). README + `create.html` updated, no code change. See
  [journal 2026-09-15-2](journal/2026-09-15-2-browser-pass-last-node-wrap.md).
- **2026-09-15 (3)** — Slice 3a: the event-log core and store, additive and green (`4b7f39c`),
  tests 30 → 71. Slice 3b (the page wiring) is next. See
  [journal 2026-09-15-3](journal/2026-09-15-3-slice-3a-event-log-core.md).
- **2026-09-15 (4)** — Ryan answered both outstanding design questions:
  [ADR-0023](adr/0023-per-field-value-history.md) (per-field "what else has this been" history) and
  [ADR-0024](adr/0024-node-removal-collisions-ask-rather-than-resolve.md) (delete-versus-edit
  collisions are reported, not silently resolved). 0024 widens slice 3b: `reduce` must report
  collisions and import must be observable. Snapshot node keys remain the one open question.
- **2026-09-15 (5)** — Deliberated the last open question and settled it as
  [ADR-0025](adr/0025-snapshot-node-keys-derived-from-node-id.md): snapshot node keys derive from
  the node's `id`, with a content-hash fallback replacing the positional one. The deciding
  constraint was ADR-0011's event id, which covers the config but not the keys — so carrying keys
  in the event would give two devices the same event id with different payloads. `snapshotNodeKeys`
  hardened accordingly; the two new tests fail against the old positional rule. No open questions
  outstanding.
- **2026-09-15 (6)** — Slice 3b parts 1–2: collision detection, the diff emitter and the draft
  store, all green and still additive (page hashes unchanged). Tests 71 → 103. Two ordering bugs
  found by the tests: `toConfig` aliased the reduced state so in-place edits diffed to nothing, and
  event order was decided by a random tiebreak because a whole save landed in one millisecond. See
  [journal 2026-09-15-4](journal/2026-09-15-4-slice-3b-core-and-store.md). Part 3, the page
  wiring, is next.
- **2026-09-17** — Audited the supply-chain posture at Ryan's request. All eight ADRs hold. The SBOM
  is complete (285 npm components matching the lockfile exactly) but didn't name its subject and
  nothing asserted it was non-empty; both fixed. Its missing licence data is correct — cataloging
  `node_modules` yields 548 components for 285 packages and surfaces stale `vitest@4.1.8` trees — and
  the reasoning is now a comment in `ci.yml`. `osv-scan` added to the deploy's `needs`. Found that
  nothing in 0012–0018 covers `https://www.youtube.com/iframe_api`, the only third-party code that
  reaches a viewer; [ADR-0026](adr/0026-content-security-policy-on-the-player-pages.md) proposes a
  CSP and is Proposed, not Accepted. See
  [journal 2026-09-17](journal/2026-09-17-supply-chain-audit.md).
- **2026-09-18** — Branch protection set on `main` via `gh api` at Ryan's request: PR required to
  merge (0 approvals — Ryan's the only reviewer), the checks that run on a PR required (not
  `deploy to Pages`, which doesn't), `enforce_admins: false` so Ryan can still bypass, force-push
  and deletion blocked. Every prior commit was a direct push, so this closes that path going
  forward unless bypassed. Renovate's installation couldn't be confirmed via API (token isn't
  authorized for either installation endpoint), but circumstantial signals (no Dependency
  Dashboard issue, no PRs, no bot events, no webhooks, four days on) leaned not installed — Ryan
  checked <https://github.com/settings/installations>, confirmed it was missing, and installed it
  the same day (catching an accidental paid-tier default and switching to free before confirming).
  No dashboard issue or PR yet as of install; a follow-up check is on the list. See
  [journal 2026-09-18](journal/2026-09-18-branch-protection-and-renovate-check.md).
- **2026-09-18 (2)** — Confirmed Renovate is alive: it opened PR #3 (`actions/checkout` digest
  bump), Ryan merged it manually. Then he accepted ADR-0026 and asked for it implemented directly:
  the CSP meta tag landed on all five pages, `pnpm build` stayed clean, and a throwaway
  headless-Chromium pass — including an actual `player.html` load exercising the real YouTube
  IFrame API — showed zero CSP violations. ADR-0026 flipped to Accepted. See
  [journal 2026-09-18 (2)](journal/2026-09-18-2-csp-accepted-and-shipped.md).
- **2026-09-18 (3)** — Slice 3b.3, the page wiring, done — the feature the whole migration was
  for. Home page, Studio and the Editor all moved onto the event-log `DraftStore`; Studio's
  silent-overwrite-on-import bug and Import All's rejection of single-show configs are both fixed
  by construction, not patched. Editor became draft-first (Ryan's choice), gaining a My Drafts menu
  and an Export/Export As relabeling of Save/Save As; its `dirty`-on-load bug retired by
  elimination along with `beforeunload`/`confirmDiscard`. `classifyImport`/`Conflict`/`Resolution`/
  `importedSlug`/`buildLegacyBackup` deleted outright — a grep before deleting found
  `buildLegacyBackup` had no callers left at all, correcting a planning assumption. `pnpm test`
  113/113, verified end to end with a throwaway CDP smoke script (Studio→Home autosave, the
  update-or-add prompt actually keeping both drafts, Editor draft-first with no phantom draft on a
  bare page load, idempotent bundle round-trip). See
  [journal 2026-09-18 (3)](journal/2026-09-18-3-slice-3b3-page-wiring.md).
