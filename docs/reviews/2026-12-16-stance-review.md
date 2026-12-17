# Stance review — 2026-12-16
- Reviewer: Claude (Opus 5.5), for Ryan, as gap 2 of the [2026-12-16 compliance review](../compliance/2026-12-16.md)
- Previous: [2026-10-31](2026-10-31-stance-review.md)

## Checked

1. **Every live ADR read; promotion conditions.**
   - ADR-0004 (provable-lite): revisit if property tests keep missing event-model invariants (a merge
     bug found by use). Journals since 10-31 report none. **Unchanged.**
   - ADR-0007 (IndexedDB log, compaction deferred): revisit if a bundle passes a few MB. The largest
     JSON in the repo is 4 KB (`public/live/cards-hummingbird-and-flutter.json`). **Unchanged.**
   - ADR-0008, ADR-0024, ADR-0025, ADR-0031 (last-writer-wins, collisions ask, keys from node ids, a
     lone default choice advances): each waits on authoring feedback. None in journals since 10-31.
     **Unchanged.**
   - ADR-0020 (relative base): revisit if a page moves into a subdirectory. Every page is still a
     top-level `<page>.html` (`vite.config.ts:50`). **Unchanged.**
   - ADR-0026 (CSP in a meta tag): revisit on moving off GitHub Pages. It hasn't moved. **Unchanged.**
   - ADR-0030 (one-day gate): revisit if a compromise slips through. None reached us (item 4).
     **Unchanged.**
   - ADR-0032 (every cast registered): `docs/any-registry.md` has 23 table lines. **Unchanged.**
   - ADR-0033 (axe): run both schemes if a light theme is added. No `prefers-color-scheme` or theme
     switch anywhere in `src/`. **Unchanged.**
   - ADR-0034 (Editor and Studio working copy): revisit if the diff emitter must infer intent. Nothing
     reported. **Unchanged.**
   - ADR-0035 (pnpm 12): evaluate 13 first. Only 13.0.0-alpha.0 exists (2026-12-11). **Next look at
     its first stable release.**
   - ADR-0036 (the player's position is one reducer): revisit if the player gains a second screen of
     state (a playlist, a history of choices). It grew within one screen: loop mode (ADR-0039), held
     ends and seamless cuts (ADR-0040, ADR-0041). `src/core/playback.test.ts` now has **30** property
     assertions, up from 6 at the last review, over 8 actions. **Unchanged.**
2. **"Not yet" claims.** TypeScript 7 (ADR-1010): typescript-eslint v8.76.0 (2026-12-14) supports
   `<6.1.0`, with native backends only as experimental, so the first exit trigger isn't met. The
   oxlint + tsgolint trial hasn't been run. Sources as in cycle-in's review of the same day.
3. **Config against pnpm's current baseline** (https://pnpm.io/settings/build, read 2026-12-16).
   **Stale, fixed:** `onlyBuiltDependencies: []` was removed in pnpm 11, is ignored in silence by
   pnpm 12, and fails the install in pnpm 13 alpha. It's now `allowBuilds: {}` (found by
   cycle-in-site's review the same day). A locked install passes with the lockfile unchanged.
   `strictDepBuilds`, `minimumReleaseAge: 1440`, `trustPolicy: no-downgrade` and
   `blockExoticSubdeps` are set explicitly.
4. **Advisories.** `pnpm audit`: none; `audit signatures`: all 297 verified. November's npm campaigns
   name nothing in the lockfile. keyv is 5.6.0; ChainDrop's malicious release was 6.0.0
   (`MAL-2026-11524`). **Not exposed.**
5. **Rigor tier.** The core grew mostly in the player (item 1), which is property-tested through
   arbitrary action sequences. Nothing wants a proof. provable-lite stands. **Unchanged.**
6. **Template drift.** No `template` remote. Inherited ADRs 1000–1025 identical; 1026–1035 copied in
   on this branch, with ADR-1034's language-neutral ladder sentence in `project-conventions`.
7. **Last review's deferrals.** All three proposals landed: the player reducer (ADR-0036), the
   Editor/Studio working copy (ADR-0034), and pnpm 12 (ADR-0035).
8. **Package-manager majors.** As ADR-0035 above.
9. **HTTP API standard.** No `.spectral/api-standards.lock`; the app calls only its own static files.
   n/a.

## Findings

1. **The dead `onlyBuiltDependencies` key** (item 3), fixed on this branch.
2. Nothing else is stale.

## Actions

- **Done on this branch:** `allowBuilds: {}`; ADRs 1026–1035; the ladder sentence.
- **No ADRs proposed.**
- **Next review due:** 2027-01-15.
